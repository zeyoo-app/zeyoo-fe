"use client";

import { Play } from "lucide-react";

import { AsyncContent, Avatar, EmptyState } from "@/design-system";
import { DetailShell } from "@/shared/shell";
import { formatCount } from "@/shared/money/money";

import type { CommunitySubmission } from "@/shared/api";
import { platformLabel } from "@/shared/format/platform";
import { tr } from "@/shared/i18n";

import { useCampaign, useCommunitySubmissions } from "./hooks";

/**
 * What other creators have posted for this campaign — inspiration, not
 * competition. Read-only, and deliberately without reward or status detail, so
 * a creator never sees another creator's payout while still getting a sense of
 * what a good entry looks like.
 */
export function CommunitySubmissionsScreen({
  campaignId,
}: {
  campaignId: string;
}) {
  const campaign = useCampaign(campaignId);
  const submissions = useCommunitySubmissions(campaignId);

  return (
    <DetailShell
      title={tr("Community Submissions")}
      subtitle={tr("See how other creators are approaching this campaign.")}
    >
      <AsyncContent
        isLoading={campaign.isLoading || submissions.isLoading}
        isError={campaign.isError || submissions.isError}
        data={submissions.data}
      >
        {(entries) => (
          <>
            {campaign.data ? (
              <p className="text-sm text-text-muted">
                {campaign.data.title} — {campaign.data.brandName}
              </p>
            ) : null}
            {entries.length === 0 ? (
              <EmptyState
                title={tr("No submissions yet")}
                description={tr(
                  "Approved creator posts will appear here.",
                )}
              />
            ) : (
              <div className="grid grid-cols-2 gap-x-3 gap-y-7">
                {entries.map((submission) => (
                  <CommunityPost key={submission.id} submission={submission} />
                ))}
              </div>
            )}
          </>
        )}
      </AsyncContent>
    </DetailShell>
  );
}

function CommunityPost({ submission }: { submission: CommunitySubmission }) {
  const [post] = submission.posts;
  const body = (
    <>
      <div className="relative flex aspect-[0.78] items-center justify-center overflow-hidden rounded-[22px] bg-surface-raised">
        <Play className="size-7 text-border" fill="currentColor" aria-hidden />
        {post ? (
          <span className="absolute start-3.5 top-3.5 rounded-full bg-bg px-2.5 py-1 text-xs text-text">
            {platformLabel(post.platform)}
          </span>
        ) : null}
        <span className="absolute bottom-3 start-3.5 rounded-full bg-[#737373] px-3 py-1.5 text-xs text-white">
          {formatCount(submission.views)} {tr("views")}
        </span>
      </div>
      <figcaption className="flex items-center gap-2.5">
        <Avatar name={submission.creatorName} src={submission.avatarUrl} size={40} />
        <span className="min-w-0 truncate text-[15px] text-text">
          {submission.creatorHandle}
        </span>
      </figcaption>
    </>
  );
  const figure = <figure className="flex flex-col gap-3">{body}</figure>;
  if (!post) return figure;
  return (
    <a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${submission.creatorName}, ${platformLabel(post.platform)}`}
      className="transition-opacity hover:opacity-80"
    >
      {figure}
    </a>
  );
}
