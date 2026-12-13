"use client";

import { useState } from "react";

import { AsyncContent, Badge, Button, Field, Modal, SelectInput } from "@/design-system";
import type { AdminOutreachMessage, OutreachMessageKind } from "@/shared/api";
import { tr, useI18n } from "@/shared/i18n";

import { OfferThread } from "../outreach/OfferThread";
import { dateTimeLabel } from "../outreach/format";
import { useAdminOutreachMessages, useAdminOutreachThread } from "../outreach/hooks";
import { DataTable } from "./DataTable";

const KIND_LABEL: Record<OutreachMessageKind, string> = {
  INVITATION: "Invitation",
  FOLLOW_UP: "Follow-up",
  COUNTER_OFFER: "Creator counter-offer",
  BRAND_COUNTER: "Brand counter-offer",
  OFFER_ACCEPTED: "Offer accepted",
  OFFER_DECLINED: "Offer declined",
  OFFER_EXPIRED: "Offer expired",
  EMAIL_INVITE: "Email invite (not on Zeyoo)",
};
const KINDS = Object.keys(KIND_LABEL) as OutreachMessageKind[];
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Every outreach message and offer, kept for disputes (spec §9). Staff can filter by
 * campaign, brand or creator and open the whole negotiation in both languages.
 */
export function AdminOutreachScreen() {
  const { locale } = useI18n();
  const [kind, setKind] = useState<OutreachMessageKind | "">("");
  const [idFilter, setIdFilter] = useState("");
  const [idField, setIdField] = useState<"campaignId" | "organizationId" | "creatorUserId">("campaignId");
  const [page, setPage] = useState(1);
  const [openThread, setOpenThread] = useState<string | null>(null);
  const filterId = UUID.test(idFilter.trim()) ? idFilter.trim() : undefined;
  const query = useAdminOutreachMessages({ kind: kind || undefined, [idField]: filterId, page });
  const thread = useAdminOutreachThread(openThread);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-text">{tr("Outreach")}</h1>
        <p className="text-sm text-text-muted">
          {tr("Every templated message and offer between brands and creators, kept as sent for disputes.")}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectInput
          label={tr("Message type")}
          value={kind}
          onChange={(value: string) => {
            setKind(value as OutreachMessageKind | "");
            setPage(1);
          }}
          options={[{ value: "", label: tr("All messages") }, ...KINDS.map((value) => ({ value, label: tr(KIND_LABEL[value]) }))]}
        />
        <SelectInput
          label={tr("Filter by")}
          value={idField}
          onChange={(value: string) => setIdField(value as typeof idField)}
          options={[
            { value: "campaignId", label: tr("Campaign ID") },
            { value: "organizationId", label: tr("Organization ID") },
            { value: "creatorUserId", label: tr("Creator user ID") },
          ]}
        />
        <Field
          label={tr("ID")}
          placeholder={tr("Paste an ID")}
          value={idFilter}
          onChange={(event) => {
            setIdFilter(event.target.value);
            setPage(1);
          }}
        />
      </div>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(data) => (
          <>
            <DataTable<AdminOutreachMessage>
              rows={data.items}
              rowKey={(row) => row.id}
              emptyTitle={tr("No outreach messages")}
              columns={[
                { header: tr("Sent"), cell: (row) => dateTimeLabel(row.createdAt, locale) },
                { header: tr("Type"), cell: (row) => <Badge>{tr(KIND_LABEL[row.kind])}</Badge> },
                { header: tr("Brand"), cell: (row) => row.organizationName },
                { header: tr("Campaign"), cell: (row) => row.campaignTitle },
                {
                  header: tr("Message"),
                  className: "max-w-md",
                  cell: (row) => (
                    <span className="line-clamp-2" dir="auto">
                      {locale === "ar" ? row.bodyAr : row.bodyEn}
                    </span>
                  ),
                },
                {
                  header: tr("Push"),
                  cell: (row) =>
                    row.pushHeldReason === "QUIET_HOURS" ? tr("Held (quiet hours)") : row.pushSent ? tr("Sent") : "—",
                },
                {
                  header: "",
                  cell: (row) =>
                    row.invitationId ? (
                      <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setOpenThread(row.invitationId)}>
                        {tr("Open thread")}
                      </Button>
                    ) : (
                      <span className="text-xs text-text-muted">{row.recipientEmail}</span>
                    ),
                },
              ]}
            />
            <div className="flex items-center justify-between text-sm text-text-muted">
              <span>{tr("{total} messages", { total: data.total })}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" fullWidth={false} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {tr("Previous")}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  disabled={page * data.pageSize >= data.total}
                  onClick={() => setPage(page + 1)}
                >
                  {tr("Next")}
                </Button>
              </div>
            </div>
          </>
        )}
      </AsyncContent>
      <Modal open={openThread !== null} onClose={() => setOpenThread(null)} title={tr("Outreach thread")} wide>
        <AsyncContent isLoading={thread.isLoading} isError={thread.isError} data={thread.data}>
          {(data) => (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-text-muted">
                {data.organization.name} → {data.creator.displayName || data.creator.userId} · {data.campaign.title}
              </p>
              <OfferThread thread={data} viewer="STAFF" bilingual />
            </div>
          )}
        </AsyncContent>
      </Modal>
    </div>
  );
}
