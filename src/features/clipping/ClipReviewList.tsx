"use client";

import { useState } from "react";

import { AsyncContent, Button, ChoiceChips, EmptyState } from "@/design-system";
import type { Campaign, SubmittedClip } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { useSubmittedClips } from "./hooks";
import { SubmittedClipCard } from "./SubmittedClipCard";

type Filter = "review" | "approved" | "problems" | "all";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "review", label: "To review" },
  { value: "approved", label: "Approved" },
  { value: "problems", label: "With problems" },
  { value: "all", label: "All" },
];

/** A check that stops the clip from earning. */
function hasFailedCheck({ check }: SubmittedClip): boolean {
  return check?.duplicate === "FAILED" || check?.caption === "FAILED";
}

function matches(clip: SubmittedClip, filter: Filter): boolean {
  if (filter === "review") return clip.status === "PENDING" && !hasFailedCheck(clip);
  if (filter === "approved") return clip.status === "APPROVED";
  if (filter === "problems") return hasFailedCheck(clip) || clip.status === "NEEDS_CHANGES";
  return true;
}

/** Every clip sent in to a Clipping campaign, for the brand to look through and open. */
export function ClipReviewList({ campaign }: { campaign: Campaign }) {
  const clips = useSubmittedClips(campaign.id);
  const [filter, setFilter] = useState<Filter>("review");

  return (
    <AsyncContent isLoading={clips.isLoading} isError={clips.isError} data={clips.data}>
      {(all) => {
        if (all.length === 0) {
          return (
            <EmptyState
              title={tr("No clips yet")}
              description={tr("Clips will show here as clippers send them in.")}
            />
          );
        }
        const shown = all.filter((clip) => matches(clip, filter));
        return (
          <div className="flex flex-col gap-4">
            <ChoiceChips<Filter>
              accessibilityLabel={tr("Show clips")}
              choices={FILTERS.map(({ value, label }) => ({
                value,
                label: `${tr(label)} (${all.filter((clip) => matches(clip, value)).length})`,
              }))}
              value={filter}
              onChange={setFilter}
            />
            {shown.length === 0 ? <EmptyState title={tr("No clips here")} /> : null}
            <div className="grid items-start gap-4 xl:grid-cols-2">
              {shown.map((clip) => (
                <SubmittedClipCard
                  key={clip.submissionId}
                  clip={clip}
                  currency={campaign.budget.currency}
                  minViews={campaign.clipTerms?.minViewsPerClip ?? 0}
                >
                  <Button
                    size="sm"
                    variant={clip.status === "PENDING" ? "primary" : "secondary"}
                    href={`/brand/campaigns/${campaign.id}/submissions/${clip.submissionId}`}
                  >
                    {clip.status === "PENDING" ? tr("Review clip") : tr("See details")}
                  </Button>
                </SubmittedClipCard>
              ))}
            </div>
          </div>
        );
      }}
    </AsyncContent>
  );
}
