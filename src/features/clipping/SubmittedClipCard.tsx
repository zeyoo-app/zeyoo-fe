"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";

import { Avatar, Badge, Button, Card, ProgressBar } from "@/design-system";
import type { PostPlatform, SubmittedClip } from "@/shared/api";
import { platformLabel } from "@/shared/format/platform";
import { formatRelativeTime } from "@/shared/format/relativeTime";
import { tr } from "@/shared/i18n";
import { formatCount, formatMoney } from "@/shared/money/money";

import { ClipChecks } from "./ClipChecks";
import { ClipVideo } from "./ClipVideo";

const STATUS = {
  PENDING: { tone: "neutral", label: "Pending review" },
  NEEDS_CHANGES: { tone: "warning", label: "Changes requested" },
  APPROVED: { tone: "success", label: "Approved" },
  REJECTED: { tone: "danger", label: "Rejected" },
} as const;

/**
 * A clip sent in to a campaign: its posts, its checks, and its views on the way to
 * earning. Used by the clipper on their own clips and by the brand on everyone's.
 */
export function SubmittedClipCard({
  clip,
  currency,
  minViews,
  children,
}: {
  clip: SubmittedClip;
  currency: string;
  minViews: number;
  /** What the viewer can do with it, under everything else. */
  children?: ReactNode;
}) {
  const [watching, setWatching] = useState(false);
  const status = STATUS[clip.status];
  const title = clip.title?.trim() || tr("Clip");

  return (
    <Card className="flex min-w-0 flex-col gap-3.5">
      <div className="flex items-start gap-3">
        {clip.creator ? (
          <Avatar name={clip.creator.displayName} src={clip.creator.avatarUrl ?? undefined} />
        ) : null}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-medium text-text">
            <bdi>{clip.creator?.displayName ?? title}</bdi>
          </h3>
          <p className="truncate text-xs text-text-muted">
            {clip.creator ? (
              <>
                <bdi>{title}</bdi> ·{" "}
              </>
            ) : null}
            {formatRelativeTime(clip.submittedAt)}
          </p>
        </div>
        <Badge tone={status.tone} className="shrink-0">
          {tr(status.label)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {clip.posts.map((post) => (
          <a
            key={post.platform}
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-green-text hover:underline"
          >
            {tr("Open on {platform}", {
              platform: platformLabel(post.platform.toLowerCase() as PostPlatform),
            })}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        ))}
        {clip.videoUrl && !watching ? (
          <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setWatching(true)}>
            {tr("Watch the clip")}
          </Button>
        ) : null}
      </div>
      {clip.videoUrl && watching ? <ClipVideo url={clip.videoUrl} /> : null}

      <ClipChecks check={clip.check} />
      <ClipViews clip={clip} currency={currency} minViews={minViews} />

      {clip.automatic ? (
        <p className="text-xs text-text-muted">
          {tr("Approved automatically: it passed every check.")}
        </p>
      ) : null}
      {/* Once a clip is back in review or approved, its old note has been answered. */}
      {clip.note && (clip.status === "NEEDS_CHANGES" || clip.status === "REJECTED") ? (
        <p className="text-sm text-text-muted">{tr("From the brand: {note}", { note: clip.note })}</p>
      ) : null}
      {children}
    </Card>
  );
}

/** How far the clip is from earning, then what it has earned. */
export function ClipViews({
  clip,
  currency,
  minViews,
}: {
  clip: SubmittedClip;
  currency: string;
  minViews: number;
}) {
  const waiting = clip.viewsToGo > 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-text-muted">
          {waiting
            ? tr("{views} of {min} views before it earns", {
                views: formatCount(clip.countedViews),
                min: formatCount(minViews),
              })
            : tr("{views} views counted", { views: formatCount(clip.countedViews) })}
        </p>
        <span className="font-numeric text-sm text-green-text">
          {formatMoney({ minorUnits: clip.earnedMinor, currency })}
        </span>
      </div>
      {waiting ? (
        <ProgressBar
          value={minViews > 0 ? clip.countedViews / minViews : 0}
          label={tr("Minimum views per clip")}
        />
      ) : null}
    </div>
  );
}
