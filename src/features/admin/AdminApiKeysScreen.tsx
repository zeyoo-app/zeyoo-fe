"use client";

import { useState } from "react";

import { AsyncContent, Badge, Button, Field, Modal, SegmentedToggle, useConfirm } from "@/design-system";
import type { AdminApiKey } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { useAdminApiKeyRequests, useAdminApiKeys, useRevokeAdminApiKey } from "./apiHooks";
import { AdminPageHeader, DataTable, Pager, type Column } from "./DataTable";
import { dateLocale } from '@/shared/i18n';

type StatusFilter = "all" | "active" | "revoked";

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Every organization's Open API keys: who holds them, what they can do, how much
 * they are used, and each key's request log (kept 90 days). Staff can revoke any key.
 */
export function AdminApiKeysScreen() {
  const [status, setStatus] = useState<StatusFilter>("active");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [logFor, setLogFor] = useState<AdminApiKey | null>(null);
  const query = useAdminApiKeys({ status: status === "all" ? undefined : status, search, page });
  const revoke = useRevokeAdminApiKey();
  const confirm = useConfirm();

  const columns: Column<AdminApiKey>[] = [
    {
      header: tr("Key"),
      cell: (key) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{key.name}</p>
          <p dir="ltr" className="truncate text-start font-mono text-xs text-text-muted">
            {key.prefix}
          </p>
        </div>
      ),
    },
    { header: tr("Organization"), cell: (key) => key.organizationName },
    {
      header: tr("Scopes"),
      cell: (key) => (
        <div className="flex max-w-xs flex-wrap gap-1">
          {key.scopes.map((scope) => (
            <Badge key={scope} dir="ltr">
              {scope}
            </Badge>
          ))}
        </div>
      ),
    },
    { header: tr("Requests (24h)"), cell: (key) => key.requestsLast24h },
    { header: tr("Last used"), cell: (key) => formatDateTime(key.lastUsedAt) },
    {
      header: tr("Status"),
      cell: (key) =>
        key.revokedAt ? (
          <Badge tone="danger">{tr("Revoked")}</Badge>
        ) : (
          <Badge tone="success">{tr("Active")}</Badge>
        ),
    },
    {
      header: "",
      cell: (key) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setLogFor(key)}>
            {tr("Requests")}
          </Button>
          {key.revokedAt ? null : (
            <Button
              size="sm"
              variant="danger"
              fullWidth={false}
              onClick={async () => {
                const ok = await confirm({
                  title: tr("Revoke {name}?", { name: key.name }),
                  message: tr(
                    "{organization}'s integrations using this key stop working straight away. This cannot be undone.",
                    { organization: key.organizationName },
                  ),
                  confirmLabel: tr("Revoke"),
                  tone: "danger",
                });
                if (ok) revoke.mutate(key.id);
              }}
            >
              {tr("Revoke")}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={tr("API keys")}
        subtitle={tr("Open API keys across every organization, with their request logs.")}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-72">
          <SegmentedToggle
            options={[
              { value: "active", label: tr("Active") },
              { value: "revoked", label: tr("Revoked") },
              { value: "all", label: tr("All") },
            ]}
            value={status}
            onChange={(value: StatusFilter) => {
              setStatus(value);
              setPage(1);
            }}
            ariaLabel={tr("Key status")}
          />
        </div>
        <div className="flex-1">
          <Field
            placeholder={tr("Search by key name, prefix or organization")}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            aria-label={tr("Search keys")}
          />
        </div>
      </div>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(result) => (
          <>
            <DataTable
              columns={columns}
              rows={result.items}
              rowKey={(key) => key.id}
              emptyTitle={tr("No API keys")}
            />
            <Pager page={result.page} pageSize={result.pageSize} total={result.total} onPage={setPage} />
          </>
        )}
      </AsyncContent>
      {logFor ? <RequestLogModal apiKey={logFor} onClose={() => setLogFor(null)} /> : null}
    </>
  );
}

function RequestLogModal({ apiKey, onClose }: { apiKey: AdminApiKey; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const log = useAdminApiKeyRequests(apiKey.id, page);
  return (
    <Modal open onClose={onClose} title={tr("Requests by {name}", { name: apiKey.name })} wide>
      <AsyncContent isLoading={log.isLoading} isError={log.isError} data={log.data}>
        {(result) =>
          result.items.length === 0 ? (
            <p className="text-sm text-text-muted">{tr("No requests in the last 90 days.")}</p>
          ) : (
            <>
              <div className="max-h-[60vh] overflow-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="text-text-tertiary">
                      <th className="py-2 text-start font-medium">{tr("Time")}</th>
                      <th className="py-2 text-start font-medium">{tr("Route")}</th>
                      <th className="py-2 text-start font-medium">{tr("Status")}</th>
                      <th className="py-2 text-start font-medium">{tr("Duration")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((row) => (
                      <tr key={row.id} className="border-t border-border">
                        <td className="py-2 pe-3">{formatDateTime(row.createdAt)}</td>
                        <td dir="ltr" className="py-2 pe-3 text-start font-mono">
                          {row.method} {row.route}
                        </td>
                        <td className="py-2 pe-3">
                          <Badge tone={row.status < 400 ? "success" : row.status === 429 ? "warning" : "danger"}>
                            {row.status}
                          </Badge>
                        </td>
                        <td className="py-2">{row.durationMs} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={result.page} pageSize={result.pageSize} total={result.total} onPage={setPage} />
            </>
          )
        }
      </AsyncContent>
    </Modal>
  );
}
