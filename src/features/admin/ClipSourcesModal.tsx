"use client";

import { useState } from "react";

import { AsyncContent, Button, EmptyState, Field, Modal } from "@/design-system";
import type { AdminCampaign, AdminClipSource } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { SourceCard } from "../clipping/SourceCard";
import { useAdminClipSources, useBlockClipSource, useUnblockClipSource } from "./hooks";

/** A Clipping campaign's videos, for staff to look through and block. */
export function ClipSourcesModal({
  campaign,
  onClose,
}: {
  campaign: AdminCampaign;
  onClose: () => void;
}) {
  const sources = useAdminClipSources(campaign.id);
  return (
    <Modal open wide onClose={onClose} title={tr("Videos for clippers")}>
      <p className="text-sm text-text-muted">
        <bdi>{campaign.title}</bdi>
      </p>
      <AsyncContent isLoading={sources.isLoading} isError={sources.isError} data={sources.data}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState title={tr("There are no videos to cut from.")} />
          ) : (
            <div className="flex flex-col gap-3">
              {list.map((source) => (
                <SourceCard key={source.id} source={source}>
                  <BlockControl campaignId={campaign.id} source={source} />
                </SourceCard>
              ))}
            </div>
          )
        }
      </AsyncContent>
    </Modal>
  );
}

function BlockControl({ campaignId, source }: { campaignId: string; source: AdminClipSource }) {
  const block = useBlockClipSource(campaignId);
  const unblock = useUnblockClipSource(campaignId);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const error = block.error ?? unblock.error;

  return (
    <>
      {source.status === "BLOCKED" ? (
        <Button
          size="sm"
          variant="secondary"
          fullWidth={false}
          loading={unblock.isPending}
          onClick={() => unblock.mutate(source.id)}
        >
          {tr("Unblock")}
        </Button>
      ) : asking ? null : (
        <Button size="sm" variant="danger" fullWidth={false} onClick={() => setAsking(true)}>
          {tr("Block")}
        </Button>
      )}
      {source.status === "BLOCKED" && source.blockedReason ? (
        <p className="basis-full text-sm text-text-muted">
          {tr("Reason: {reason}", { reason: source.blockedReason })}
        </p>
      ) : null}
      {asking && source.status !== "BLOCKED" ? (
        <div className="flex basis-full flex-col gap-3">
          <Field
            label={tr("Why is it blocked? Only staff see this.")}
            maxLength={300}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              fullWidth={false}
              disabled={reason.trim().length < 3}
              loading={block.isPending}
              onClick={() =>
                block.mutate(
                  { sourceId: source.id, reason: reason.trim() },
                  { onSuccess: () => { setAsking(false); setReason(""); } },
                )
              }
            >
              {tr("Block this video")}
            </Button>
            <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setAsking(false)}>
              {tr("Cancel")}
            </Button>
          </div>
        </div>
      ) : null}
      {error ? <p className="basis-full text-xs text-danger">{error.message}</p> : null}
    </>
  );
}
