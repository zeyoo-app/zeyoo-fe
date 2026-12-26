"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/design-system";
import { queryKeys } from "@/shared/api";
import type { Campaign, SubmissionContent } from "@/shared/api";
import { tr } from "@/shared/i18n";

import {
  campaignPlatforms,
  PostLinkFields,
  readPostLinks,
  VideoUploadField,
  type PostLinks,
} from "../campaigns/ParticipationSection";
import { useResubmit, useSubmitParticipation } from "../submissions/hooks";
import { RequiredTags } from "./ClipTermsCard";
import { refreshSubmittedClips } from "./hooks";

/**
 * Sends a posted clip in: the links to its posts, plus the clip's own file unless it was
 * made in Zeyoo. With `revising`, it answers the brand's request for changes.
 */
export function SubmitClipForm({
  campaign,
  requiredTags,
  clipId,
  revising,
  onSent,
}: {
  campaign: Campaign;
  requiredTags: string[];
  clipId?: string;
  revising?: { submissionId: string; links: PostLinks };
  onSent: () => void;
}) {
  const queryClient = useQueryClient();
  const submit = useSubmitParticipation();
  const resubmit = useResubmit();
  const platforms = campaignPlatforms(campaign);
  const [links, setLinks] = useState<PostLinks>(revising?.links ?? {});
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const { filled, valid } = readPostLinks(platforms, links);
  const error = submit.error ?? resubmit.error;
  const ready = filled.length > 0 && valid && !uploading && Boolean(clipId ?? videoUrl);

  async function send() {
    const content: SubmissionContent = clipId
      ? { kind: "clip", posts: filled, clipId }
      : { kind: "upload", posts: filled, videoUrl: videoUrl ?? "" };
    try {
      if (revising) {
        await resubmit.mutateAsync({ submissionId: revising.submissionId, ...content });
      } else {
        await submit.mutateAsync({ campaignId: campaign.id, acceptedTerms: true, ...content });
      }
    } catch {
      return; // Shown under the fields.
    }
    refreshSubmittedClips(queryClient, campaign.id);
    void queryClient.invalidateQueries({ queryKey: queryKeys.myClips(campaign.id) });
    onSent();
  }

  return (
    <div className="flex w-full flex-col gap-3.5">
      <RequiredTags label={tr("Your caption must have:")} tags={requiredTags} />
      <PostLinkFields platforms={platforms} links={links} onChange={setLinks} />
      {clipId ? null : (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-medium text-text-muted">{tr("The clip's file")}</p>
          <p className="text-xs text-text-muted">
            {tr("Needed to check that the clip isn't a copy.")}
          </p>
          <VideoUploadField onUploaded={setVideoUrl} onUploadingChange={setUploading} />
        </div>
      )}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error.message}
        </p>
      ) : null}
      <Button
        loading={submit.isPending || resubmit.isPending}
        disabled={!ready}
        onClick={() => void send()}
      >
        {revising ? tr("Submit revision") : tr("Send the clip")}
      </Button>
    </div>
  );
}
