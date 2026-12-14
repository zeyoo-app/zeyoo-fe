"use client";

import { useState } from "react";

import { AsyncContent, Button, Modal, Switch } from "@/design-system";
import type { AdminOrganization } from "@/shared/api";

import { AdminPageHeader, DataTable, Pager, type Column } from "./DataTable";
import { formatDate, formatTotals } from "./format";
import { useOrganizationApiAccess, useSetOrganizationApiAccess } from "./apiHooks";
import { useAdminOrganizations, useSetOrganizationSso } from "./hooks";
import { tr } from "@/shared/i18n";

const BASE_COLUMNS: Column<AdminOrganization>[] = [
  {
    header: "Organization",
    cell: (org) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{org.name}</p>
        <p className="truncate text-xs text-text-muted">
          {org.industry ?? org.website ?? "—"}
        </p>
      </div>
    ),
  },
  { header: "Owner", cell: (org) => org.ownerEmail ?? "—" },
  { header: "Members", cell: (org) => org.memberCount },
  { header: "Campaigns", cell: (org) => org.campaignCount },
  { header: "Funded", cell: (org) => formatTotals(org.funded) },
  { header: "Created", cell: (org) => formatDate(org.createdAt) },
  { header: "SSO", cell: (org) => <SsoSwitch org={org} /> },
];

/** Enterprise single sign-on is a paid feature: staff turn it on per organization. */
function SsoSwitch({ org }: { org: AdminOrganization }) {
  const setSso = useSetOrganizationSso();
  const checked =
    setSso.isPending && setSso.variables
      ? setSso.variables.enabled
      : (org.ssoEnabled ?? false);
  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={checked}
        label={tr("Single sign-on for {name}", { name: org.name })}
        onChange={(enabled) => setSso.mutate({ organizationId: org.id, enabled })}
      />
      {setSso.isError ? (
        <span className="text-xs text-danger">{tr("Failed")}</span>
      ) : null}
    </div>
  );
}

export function AdminOrganizationsScreen() {
  const [page, setPage] = useState(1);
  const query = useAdminOrganizations(page);
  const [apiFor, setApiFor] = useState<AdminOrganization | null>(null);
  const columns: Column<AdminOrganization>[] = [
    ...BASE_COLUMNS,
    {
      header: tr("Open API"),
      cell: (org) => (
        <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setApiFor(org)}>
          {tr("Access")}
        </Button>
      ),
    },
  ];
  return (
    <>
      <AdminPageHeader
        title={tr("Organizations")}
        subtitle={tr(
          "Brands on the platform, who owns them, and how much they have funded.",
        )}
      />
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(result) => (
          <>
            <DataTable
              columns={columns}
              rows={result.items}
              rowKey={(org) => org.id}
              emptyTitle={tr("No organizations yet")}
            />
            <Pager
              page={result.page}
              pageSize={result.pageSize}
              total={result.total}
              onPage={setPage}
            />
          </>
        )}
      </AsyncContent>
      {apiFor ? (
        <ApiAccessModal organization={apiFor} onClose={() => setApiFor(null)} />
      ) : null}
    </>
  );
}

/** The two staff-only Open API switches for one organization. */
function ApiAccessModal({
  organization,
  onClose,
}: {
  organization: AdminOrganization;
  onClose: () => void;
}) {
  const access = useOrganizationApiAccess(organization.id);
  const update = useSetOrganizationApiAccess();
  return (
    <Modal
      open
      onClose={onClose}
      title={tr("Open API for {name}", { name: organization.name })}
    >
      <AsyncContent
        isLoading={access.isLoading}
        isError={access.isError}
        data={access.data}
      >
        {(data) => (
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-text">
                  {tr("API write access")}
                </p>
                <p className="text-xs text-text-muted">
                  {tr(
                    "Lets the organization's keys create and edit draft campaigns and review submissions. Read access is always on.",
                  )}
                </p>
              </div>
              <Switch
                checked={data.writeAccess}
                label={tr("API write access")}
                onChange={(checked) =>
                  update.mutate({
                    organizationId: organization.id,
                    writeAccess: checked,
                  })
                }
              />
            </div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-text">
                  {tr("Enterprise limits")}
                </p>
                <p className="text-xs text-text-muted">
                  {tr("600 requests a minute per key instead of {count}.", {
                    count: 60,
                  })}
                </p>
              </div>
              <Switch
                checked={data.enterpriseLimits}
                label={tr("Enterprise limits")}
                onChange={(checked) =>
                  update.mutate({
                    organizationId: organization.id,
                    enterpriseLimits: checked,
                  })
                }
              />
            </div>
            {update.error ? (
              <p className="text-xs text-danger">{update.error.message}</p>
            ) : null}
          </div>
        )}
      </AsyncContent>
    </Modal>
  );
}
