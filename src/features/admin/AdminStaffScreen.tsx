"use client";

import { useState } from "react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  Field,
  SelectInput,
  useConfirm,
} from "@/design-system";
import type { AdminStaff, StaffRole } from "@/shared/api";

import { AdminPageHeader, DataTable, type Column } from "./DataTable";
import { formatDate } from "./format";
import {
  useAddStaff,
  useAdminStaff,
  useSetStaffActive,
  useSetStaffRole,
} from "./hooks";
import {
  STAFF_ROLE_LABEL,
  STAFF_ROLE_SUMMARY,
  STAFF_ROLES,
} from "./staffAccess";
import { tr } from "@/shared/i18n";

const ROLE_OPTIONS = STAFF_ROLES.map((role) => ({
  value: role,
  label: tr(STAFF_ROLE_LABEL[role]),
}));

export function AdminStaffScreen() {
  const query = useAdminStaff();
  const add = useAddStaff();
  const setActive = useSetStaffActive();
  const setRole = useSetStaffRole();
  const confirm = useConfirm();
  const [email, setEmail] = useState("");
  // Least access by default: a super admin is a deliberate choice.
  const [role, setNewRole] = useState<StaffRole>("SUPPORT");

  const toggle = async (staff: AdminStaff) => {
    const deactivating = staff.status === "ACTIVE";
    const confirmed = await confirm({
      title: deactivating ? tr("Remove staff access?") : tr("Restore staff access?"),
      message: deactivating
        ? tr("{email} will be signed out and can no longer sign in to the back office.", { email: staff.email })
        : tr("{email} will be able to sign in to the back office again.", { email: staff.email }),
      confirmLabel: deactivating ? tr("Remove access") : tr("Restore access"),
      tone: deactivating ? "danger" : undefined,
    });
    if (confirmed)
      setActive.mutate({ staffId: staff.id, active: !deactivating });
  };

  const changeRole = async (staff: AdminStaff, next: StaffRole) => {
    if (next === staff.role) return;
    const confirmed = await confirm({
      title: tr("Make {email} {toLowerCase}?", {
        email: staff.email,
        toLowerCase: tr(STAFF_ROLE_LABEL[next]).toLowerCase(),
      }),
      message: tr(
        "{value} They're signed out and see the new access when they sign back in.",
        { value: tr(STAFF_ROLE_SUMMARY[next]) },
      ),
      confirmLabel: tr("Change role"),
    });
    if (confirmed) setRole.mutate({ staffId: staff.id, role: next });
  };

  const columns: Column<AdminStaff>[] = [
    {
      header: tr("Staff member"),
      cell: (staff) => (
        <span className="font-medium">
          {staff.email}{" "}
          {staff.isYou ? (
            <span className="text-text-muted">{tr("(you)")}</span>
          ) : null}
        </span>
      ),
    },
    {
      header: tr("Role"),
      cell: (staff) =>
        // Your own role and removed accounts are shown, not edited.
        staff.isYou || staff.status !== "ACTIVE" ? (
          STAFF_ROLE_LABEL[staff.role]
        ) : (
          <select
            aria-label={tr("Role for {email}", { email: staff.email })}
            value={staff.role}
            disabled={setRole.isPending}
            onChange={(event) =>
              void changeRole(staff, event.target.value as StaffRole)
            }
            className="h-9 cursor-pointer rounded-lg border border-border bg-surface-raised px-2 text-sm text-text hover:bg-surface-hover focus:border-primary focus:outline-none"
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {tr(option.label)}
              </option>
            ))}
          </select>
        ),
    },
    {
      header: tr("Access"),
      cell: (staff) => (
        <Badge tone={staff.status === "ACTIVE" ? "success" : "danger"}>
          {staff.status === "ACTIVE" ? tr("Active") : tr("Removed")}
        </Badge>
      ),
    },
    { header: tr("Added"), cell: (staff) => formatDate(staff.createdAt) },
    {
      header: tr("Last sign-in"),
      cell: (staff) =>
        staff.lastSignInAt ? formatDate(staff.lastSignInAt) : tr("Never"),
    },
    {
      header: "",
      className: "text-end",
      cell: (staff) =>
        staff.isYou ? null : (
          <Button
            size="sm"
            variant={staff.status === "ACTIVE" ? "danger" : "secondary"}
            fullWidth={false}
            loading={
              setActive.isPending && setActive.variables?.staffId === staff.id
            }
            onClick={() => toggle(staff)}
          >
            {staff.status === "ACTIVE"
              ? tr("Remove access")
              : tr("Restore access")}
          </Button>
        ),
    },
  ];

  const actionError = setActive.error ?? setRole.error;

  return (
    <>
      <AdminPageHeader
        title={tr("Staff")}
        subtitle={tr(
          "Who can sign in to the back office, and what each person can open. Only super admins manage staff.",
        )}
      />
      <Card className="mb-5 flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field
              label={tr("Add staff by email")}
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <SelectInput
            label={tr("Role")}
            className="sm:w-48"
            options={ROLE_OPTIONS}
            value={role}
            onChange={setNewRole}
          />
        </div>
        <p className="text-sm text-text">
          <span className="font-medium">{tr(STAFF_ROLE_LABEL[role])}:</span>{" "}
          <span className="text-text-muted">{STAFF_ROLE_SUMMARY[role]}</span>
        </p>
        <p className="text-xs text-text-muted">
          {tr(
            "They sign in at /admin/sign-in with this email and a code sent to it. Staff accounts are separate from creator and brand accounts, so they need no app account.",
          )}
        </p>
        {add.error ? (
          <p className="text-xs text-danger">
            {add.error instanceof Error
              ? add.error.message
              : tr("Could not add this person.")}
          </p>
        ) : null}
        <Button
          size="sm"
          fullWidth={false}
          disabled={!email.includes("@")}
          loading={add.isPending}
          onClick={() =>
            add.mutate(
              { email: email.trim(), role },
              { onSuccess: () => setEmail("") },
            )
          }
        >
          {tr("Give {toLowerCase} access", {
            toLowerCase: tr(STAFF_ROLE_LABEL[role]).toLowerCase(),
          })}
        </Button>
      </Card>
      {actionError ? (
        <p className="mb-3 text-sm text-danger">
          {actionError instanceof Error
            ? actionError.message
            : tr("Could not change access.")}
        </p>
      ) : null}
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(staff) => (
          <DataTable
            columns={columns}
            rows={staff}
            rowKey={(row) => row.id}
            emptyTitle={tr("No staff accounts")}
          />
        )}
      </AsyncContent>
    </>
  );
}
