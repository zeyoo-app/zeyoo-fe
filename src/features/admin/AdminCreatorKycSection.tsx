"use client";

import { useState } from "react";

import {
  AsyncContent,
  Badge,
  Button,
  Card,
  Field,
  SegmentedToggle,
} from "@/design-system";
import type { AdminKycStatus, IdDocumentType } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { formatMoney } from "@/shared/money/money";

import { TIER_LABEL, TIER_TONE, requirementLabel } from "../earnings/KycTierCard";
import {
  useAdminCreatorKyc,
  useClearKycDocumentCheck,
  useRecordKycDocumentCheck,
  useSetKycLimits,
} from "./hooks";
import { dateLocale } from '@/shared/i18n';

const DOCUMENT_LABEL: Record<IdDocumentType, string> = {
  NATIONAL_ID: "National ID (Nafath)",
  PASSPORT: "Passport",
};

/** The creator's withdrawal tier, plus staff controls for the ID check and limit overrides. */
export function AdminCreatorKycSection({ userId }: { userId: string }) {
  const query = useAdminCreatorKyc(userId);
  return (
    <section>
      <h2 className="mb-2 font-display text-lg font-semibold text-text">
        {tr("Withdrawal tier (KYC)")}
      </h2>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(status) => (
          <div className="flex flex-col gap-3">
            <TierSummary status={status} />
            <DocumentCheck userId={userId} status={status} />
            <LimitOverride userId={userId} status={status} />
          </div>
        )}
      </AsyncContent>
    </section>
  );
}

function TierSummary({ status }: { status: AdminKycStatus }) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-text">
          {tr("Tier {tier}: {name}", { tier: status.tier, name: tr(TIER_LABEL[status.tier]) })}
        </p>
        <div className="flex gap-2">
          {status.overridden ? <Badge tone="warning">{tr("Custom limits")}</Badge> : null}
          <Badge tone={TIER_TONE[status.tier]}>{tr(TIER_LABEL[status.tier])}</Badge>
        </div>
      </div>
      <p className="text-sm text-text-muted">
        {status.canWithdraw
          ? tr("{used} of {limit} withdrawn this month", {
              used: formatMoney(status.monthlyUsed),
              limit: formatMoney(status.monthlyLimit),
            })
          : tr("Cannot withdraw yet.")}
        {status.instantAllowed
          ? tr(" · instant {used} of {limit} today", {
              used: formatMoney(status.instantUsedToday),
              limit: formatMoney(status.instantDailyLimit),
            })
          : ""}
      </p>
      <ul className="grid gap-1 text-sm sm:grid-cols-2">
        {status.requirements.map((requirement) => (
          <li key={requirement.key} className="flex items-start gap-2">
            <span aria-hidden className={requirement.met ? "text-green-text" : "text-danger"}>
              {requirement.met ? "✓" : "✕"}
            </span>
            <span className={requirement.met ? "text-text-muted" : "text-text"}>
              {tr("Tier {tier}", { tier: requirement.tier })} ·{" "}
              {requirementLabel(requirement.key, status)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function DocumentCheck({ userId, status }: { userId: string; status: AdminKycStatus }) {
  const record = useRecordKycDocumentCheck();
  const clear = useClearKycDocumentCheck();
  const [documentType, setDocumentType] = useState<IdDocumentType>(
    status.idDocument?.type ?? "NATIONAL_ID",
  );
  const [licence, setLicence] = useState(status.mawthooqLicenceNumber ?? "");
  const error = record.error ?? clear.error;

  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="text-sm font-medium text-text">{tr("ID document check")}</p>
      <p className="text-sm text-text-muted">
        {status.idDocument
          ? tr("{document} checked on {date}", {
              document: tr(DOCUMENT_LABEL[status.idDocument.type]),
              date: new Date(status.idDocument.checkedAt).toLocaleDateString(dateLocale()),
            })
          : tr("Not checked yet. Record it once you have seen the creator's national ID or passport.")}
      </p>
      <SegmentedToggle
        ariaLabel={tr("Document type")}
        value={documentType}
        onChange={setDocumentType}
        options={[
          { value: "NATIONAL_ID", label: tr(DOCUMENT_LABEL.NATIONAL_ID) },
          { value: "PASSPORT", label: tr(DOCUMENT_LABEL.PASSPORT) },
        ]}
      />
      <Field
        label={tr("Mawthooq licence number (optional)")}
        value={licence}
        onChange={(event) => setLicence(event.target.value)}
      />
      {error ? (
        <p className="text-sm text-danger">
          {error instanceof Error ? error.message : tr("Could not save. Please try again.")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          fullWidth={false}
          loading={record.isPending}
          onClick={() =>
            record.mutate({
              userId,
              documentType,
              mawthooqLicenceNumber: licence.trim() || null,
            })
          }
        >
          {status.idDocument ? tr("Update check") : tr("Record check")}
        </Button>
        {status.idDocument ? (
          <Button
            size="sm"
            variant="secondary"
            fullWidth={false}
            loading={clear.isPending}
            onClick={() => clear.mutate(userId)}
          >
            {tr("Remove check")}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

/** Whole SAR from a text field: empty means "tier default" (null). */
function parseSar(value: string): number | null | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

function LimitOverride({ userId, status }: { userId: string; status: AdminKycStatus }) {
  const save = useSetKycLimits();
  const [monthly, setMonthly] = useState(status.override.monthlyLimitSar?.toString() ?? "");
  const [instant, setInstant] = useState(status.override.instantDailyLimitSar?.toString() ?? "");
  const [note, setNote] = useState("");
  const monthlySar = parseSar(monthly);
  const instantSar = parseSar(instant);
  const valid = monthlySar !== undefined && instantSar !== undefined && note.trim().length >= 3;

  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="text-sm font-medium text-text">{tr("Limit override")}</p>
      <p className="text-sm text-text-muted">
        {status.override.at
          ? tr("Last changed on {date}: {note}", {
              date: new Date(status.override.at).toLocaleDateString(dateLocale()),
              note: status.override.note ?? "",
            })
          : tr("Tier defaults apply. Leave a field empty to keep the default. Changes are recorded in the audit log.")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={tr("Monthly limit (SAR)")}
          inputMode="numeric"
          placeholder={tr("Tier default")}
          value={monthly}
          onChange={(event) => setMonthly(event.target.value)}
        />
        <Field
          label={tr("Daily instant limit (SAR)")}
          inputMode="numeric"
          placeholder={tr("Tier default")}
          value={instant}
          onChange={(event) => setInstant(event.target.value)}
        />
      </div>
      <Field
        label={tr("Reason")}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {save.error ? (
        <p className="text-sm text-danger">
          {save.error instanceof Error ? save.error.message : tr("Could not save. Please try again.")}
        </p>
      ) : null}
      <Button
        size="sm"
        fullWidth={false}
        disabled={!valid}
        loading={save.isPending}
        onClick={() =>
          save.mutate(
            {
              userId,
              monthlyLimitSar: monthlySar ?? null,
              instantDailyLimitSar: instantSar ?? null,
              note: note.trim(),
            },
            { onSuccess: () => setNote("") },
          )
        }
      >
        {tr("Save limits")}
      </Button>
    </Card>
  );
}
