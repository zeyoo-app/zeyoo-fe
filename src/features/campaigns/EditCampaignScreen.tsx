"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  AsyncContent,
  Button,
  Card,
  Field,
  PageHeader,
  Textarea,
} from "@/design-system";
import type { Campaign } from "@/shared/api";
import { BackButton } from "@/shared/nav/BackButton";

import { useCampaign, useUpdateCampaign } from "./hooks";
import { AudienceFields } from "./AudienceFields";
import {
  clipTermsDraft,
  clipTermsProblems,
  toClipTermsUpdate,
} from "../clipping/clipTerms";
import { AutoApproveField, ClipTermsFields } from "../clipping/ClipTermsFields";
import { dayEnd, pickedDay } from "@/shared/format/pickedDay";
import { tr } from "@/shared/i18n";

/** Splits "#a, #b c" into ["#a", "#b", "#c"], adding the prefix where it is missing. */
function parseTags(value: string, prefix: "#" | "@"): string[] {
  return value
    .split(/[\s,]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith(prefix) ? tag : `${prefix}${tag}`));
}

/**
 * Edits a campaign (contract §1.2). A live campaign keeps the money and reward terms
 * creators applied on, so only its wording, requirements and end date (later only) change.
 */
export function EditCampaignScreen({ campaignId }: { campaignId: string }) {
  const query = useCampaign(campaignId);
  return (
    <>
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title={tr("Edit campaign")} />
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(campaign) => <EditForm campaign={campaign} />}
      </AsyncContent>
    </>
  );
}

function EditForm({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const update = useUpdateCampaign();
  const originalEnd = pickedDay(campaign.endDate);
  const [title, setTitle] = useState(campaign.title);
  const [brief, setBrief] = useState(campaign.brief);
  const [goals, setGoals] = useState(campaign.goals ?? "");
  const [audience, setAudience] = useState(campaign.audience ?? "");
  const [rules, setRules] = useState(
    campaign.requirements.contentRules.join("\n"),
  );
  const [hashtags, setHashtags] = useState(
    campaign.requirements.hashtags.join(" "),
  );
  const [mentions, setMentions] = useState(
    campaign.requirements.mentions.join(" "),
  );
  const [endDate, setEndDate] = useState(originalEnd);

  const [clipTerms, setClipTerms] = useState(() => clipTermsDraft(campaign));

  const live = campaign.status === "live";
  // Clips are checked against the tags, so on a live Clipping campaign they stay put.
  const tagsLocked = live && Boolean(clipTerms);
  const clipProblems =
    clipTerms && !live
      ? clipTermsProblems(clipTerms, {
          budget: campaign.budget,
          maxPerCreator: campaign.perCreatorCap,
          startDate: pickedDay(campaign.startDate),
          endDate,
        })
      : {};
  const endValid = !live || !originalEnd || !endDate || endDate >= originalEnd;
  const valid =
    title.trim().length >= 3 && brief.trim().length > 10 &&
    endValid &&
    Object.keys(clipProblems).length === 0;

  if (campaign.status === "closed") {
    return (
      <Card className="text-sm text-text-muted">
        {tr("This campaign is closed and can no longer be edited.")}
      </Card>
    );
  }

  function save() {
    update.mutate(
      {
        campaignId: campaign.id,
        title,
        brief,
        goals,
        audience,
        contentRules: rules
          .split("\n")
          .map((rule) => rule.trim())
          .filter(Boolean),
        hashtags: tagsLocked ? undefined : parseTags(hashtags, "#"),
        mentions: tagsLocked ? undefined : parseTags(mentions, "@"),
        endDate:
          endDate && endDate !== originalEnd
            ? dayEnd(endDate)
            : undefined,
        clipTerms: clipTerms
          ? live
            ? { autoApprove: clipTerms.autoApprove }
            : toClipTermsUpdate(clipTerms, campaign.budget.currency)
          : undefined,
      },
      { onSuccess: () => router.push(`/brand/campaigns/${campaign.id}`) },
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      {live ? (
        <Card className="text-sm text-text-muted">
          {tr(
            "This campaign is live. Its budget, reward and platforms stay as creators saw them; you can update the wording and requirements, and extend the end date.",
          )}
        </Card>
      ) : null}
      <Field
        label={tr("Campaign Title")}
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        label={tr("Campaign Brief")}
        value={brief}
        onChange={(event) => setBrief(event.target.value)}
      />
      <Textarea
        label={tr("Campaign Goals (Optional)")}
        maxLength={2000}
        value={goals}
        onChange={(event) => setGoals(event.target.value)}
      />
      <AudienceFields value={audience} onChange={setAudience} />
      <Textarea
        label={tr("Content Rules (one per line)")}
        value={rules}
        onChange={(event) => setRules(event.target.value)}
      />
      {tagsLocked ? (
        <p className="text-xs text-text-muted">
          {tr(
            "Hashtags and mentions can't change on a live clipping campaign, because clips are checked against them.",
          )}
        </p>
      ) : (
        <>
          <Field
            label={tr("Required Hashtags")}
            value={hashtags}
            onChange={(event) => setHashtags(event.target.value)}
          />
          <Field
            label={tr("Required Mentions")}
            value={mentions}
            onChange={(event) => setMentions(event.target.value)}
          />
        </>
      )}
      <Field
        label={live ? tr("End Date (can only move later)") : tr("End Date")}
        type="date"
        min={live ? originalEnd : undefined}
        value={endDate}
        onChange={(event) => setEndDate(event.target.value)}
        error={
          endValid
            ? undefined
            : tr("A live campaign can be extended, not shortened.")
        }
      />
      {!clipTerms ? null : live ? (
        <AutoApproveField
          value={clipTerms.autoApprove}
          onChange={(autoApprove) => setClipTerms({ ...clipTerms, autoApprove })}
        />
      ) : (
        <ClipTermsFields
          value={clipTerms}
          onChange={setClipTerms}
          problems={clipProblems}
          endDate={endDate}
        />
      )}
      {update.error ? (
        <p className="text-xs text-danger">
          {update.error instanceof Error
            ? update.error.message
            : tr("Could not save your changes.")}
        </p>
      ) : null}
      <div>
        <Button
          fullWidth={false}
          loading={update.isPending}
          disabled={!valid || update.isPending}
          onClick={save}
        >
          {tr("Save changes")}
        </Button>
      </div>
    </div>
  );
}
