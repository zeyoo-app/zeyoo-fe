"use client";

import { useState } from "react";

import { Button, Card, ChoiceChips, EmptyState, Modal } from "@/design-system";
import type { Campaign, Clip, ClipperView, PostPlatform, SubmittedClip } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { formatMoney } from "@/shared/money/money";

import { AppealModal } from "../submissions/AppealModal";
import { useMyClips, useRecheckClip } from "./hooks";
import { SubmitClipForm } from "./SubmitClipForm";
import { SubmittedClipCard } from "./SubmittedClipCard";

/** The clips a clipper sent in: checks, views, earnings, and what each one needs next. */
export function SentClips({ campaign, view }: { campaign: Campaign; view: ClipperView }) {
  const recheck = useRecheckClip(campaign.id);
  const mine = useMyClips(campaign.id, view.licence.agreed);
  const [revising, setRevising] = useState<SubmittedClip | null>(null);
  const [appealing, setAppealing] = useState<string | null>(null);
  const { terms, clips } = view;
  // Together, clips earn at most the cap per clipper.
  const total = Math.min(
    clips.reduce((sum, clip) => sum + clip.earnedMinor, 0),
    terms.maxPerClipperMinor ?? Infinity,
  );

  if (clips.length === 0) {
    return (
      <EmptyState
        title={tr("No clips sent yet")}
        description={tr("Post a clip, then send in its link here to start earning.")}
      />
    );
  }

  return (
    <>
      <Card className="flex flex-col gap-1">
        <p className="text-sm text-text-muted">{tr("Earned by your clips")}</p>
        <p className="font-numeric text-2xl text-text">
          {formatMoney({ minorUnits: total, currency: terms.currencyCode })}
        </p>
        <p className="text-xs text-text-muted">
          {tr("Approved clips are paid about once a day as their views grow.")}
        </p>
      </Card>
      {recheck.error ? <p className="text-xs text-danger">{recheck.error.message}</p> : null}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {clips.map((clip) => (
          <SubmittedClipCard
            key={clip.submissionId}
            clip={clip}
            currency={terms.currencyCode}
            minViews={terms.minViewsPerClip}
          >
            {canRecheck(clip) ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 flex-1 text-xs text-text-muted">
                  {recheck.variables === clip.submissionId && recheck.isSuccess
                    ? tr("Checking again. The result will show here soon.")
                    : clip.check?.caption === "FAILED"
                      ? tr("Fix the caption on your post, then check again.")
                      : tr("Make sure your post is public, then check again.")}
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  loading={recheck.isPending && recheck.variables === clip.submissionId}
                  onClick={() => recheck.mutate(clip.submissionId)}
                >
                  {tr("Check again")}
                </Button>
              </div>
            ) : null}
            {clip.status === "NEEDS_CHANGES" && campaign.status === "live" ? (
              <Button size="sm" onClick={() => setRevising(clip)}>
                {tr("Submit revision")}
              </Button>
            ) : null}
            {clip.status === "REJECTED" ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAppealing(clip.submissionId)}
              >
                {tr("Appeal")}
              </Button>
            ) : null}
          </SubmittedClipCard>
        ))}
      </div>
      {revising ? (
        <Modal open onClose={() => setRevising(null)} title={tr("Submit revision")}>
          <ReviseClip
            campaign={campaign}
            requiredTags={terms.requiredTags}
            submitted={revising}
            clips={mine.data ?? []}
            onSent={() => setRevising(null)}
          />
        </Modal>
      ) : null}
      {appealing ? (
        <AppealModal submissionId={appealing} onClose={() => setAppealing(null)} />
      ) : null}
    </>
  );
}

/** A finished check that didn't find the caption in order can be run again. */
function canRecheck({ status, check }: SubmittedClip): boolean {
  return (
    (status === "PENDING" || status === "APPROVED") &&
    check !== null &&
    check.duplicate !== "PENDING" &&
    check.caption !== "PASSED"
  );
}

/** Any exported clip can answer a change request, or a file made in another app. */
const OWN_FILE = "file";

function ReviseClip({
  campaign,
  requiredTags,
  submitted,
  clips,
  onSent,
}: {
  campaign: Campaign;
  requiredTags: string[];
  submitted: SubmittedClip;
  clips: Clip[];
  onSent: () => void;
}) {
  const current = clips.find((clip) => clip.submissionId === submitted.submissionId);
  const usable = clips.filter(
    (clip) => clip === current || (!clip.submissionId && clip.export.status === "READY"),
  );
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? current?.id ?? OWN_FILE;
  return (
    <>
      {submitted.note ? (
        <p className="text-sm text-text-muted">
          {tr("From the brand: {note}", { note: submitted.note })}
        </p>
      ) : null}
      {usable.length > 0 ? (
        <ChoiceChips
          accessibilityLabel={tr("Which clip did you post?")}
          choices={[
            ...usable.map((clip) => ({
              value: clip.id,
              label: clip === current ? tr("The same clip") : clip.title?.trim() || tr("Clip"),
            })),
            { value: OWN_FILE, label: tr("A file from my computer") },
          ]}
          value={chosen}
          onChange={setPicked}
        />
      ) : null}
      <SubmitClipForm
        campaign={campaign}
        requiredTags={requiredTags}
        clipId={chosen === OWN_FILE ? undefined : chosen}
        revising={{
          submissionId: submitted.submissionId,
          links: Object.fromEntries(
            submitted.posts.map((post) => [post.platform.toLowerCase() as PostPlatform, post.url]),
          ),
        }}
        onSent={onSent}
      />
    </>
  );
}
