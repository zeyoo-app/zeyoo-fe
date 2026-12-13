"use client";

import { useState } from "react";

import { AsyncContent, Switch } from "@/design-system";
import type { AdminOrganization } from "@/shared/api";

import { AdminPageHeader, DataTable, Pager, type Column } from "./DataTable";
import { formatDate, formatTotals } from "./format";
import { useAdminOrganizations, useSetOrganizationSso } from "./hooks";
import { tr } from "@/shared/i18n";

const COLUMNS: Column<AdminOrganization>[] = [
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
              columns={COLUMNS}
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
    </>
  );
}
