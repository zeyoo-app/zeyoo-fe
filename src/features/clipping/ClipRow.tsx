"use client";

import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";

import { Badge, Card, type BadgeTone } from "@/design-system";
import type { Clip } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { formatDay } from "../perks/ui";
import { clock, clockRange } from "./clipTime";

/** Where a clip in the making stands. */
function clipStage(clip: Clip): { label: string; tone: BadgeTone } {
  if (clip.export.status === "PENDING") return { label: "Exporting", tone: "neutral" };
  if (clip.export.status === "READY") return { label: "Ready to post", tone: "success" };
  if (clip.preview.status === "FAILED" || clip.export.status === "FAILED") {
    return { label: "Couldn't be made", tone: "danger" };
  }
  if (clip.preview.status === "PENDING") return { label: "Making the preview", tone: "neutral" };
  return { label: "Ready to edit", tone: "warning" };
}

/** A clip in the making; opening it leads to the editor. */
export function ClipRow({ clip }: { clip: Clip }) {
  const stage = clipStage(clip);
  return (
    <Link href={`/creator/clips/${clip.id}`} className="block min-w-0 rounded-2xl">
      <Card className="flex flex-col gap-2.5 p-4 transition-colors hover:bg-surface-hover">
        <div className="flex items-center gap-2.5">
          <h3 className="line-clamp-2 min-w-0 flex-1 font-medium text-text">
            <bdi>{clip.title?.trim() || tr("Clip")}</bdi>
          </h3>
          <ChevronRight
            className="size-4 shrink-0 text-text-tertiary rtl:-scale-x-100"
            aria-hidden
          />
        </div>
        <p className="text-xs text-text-muted">
          <bdi>{clip.sourceTitle}</bdi> · {clockRange(clip.startSeconds, clip.endSeconds)} ·{" "}
          {tr("{length} long", { length: clock(Math.round(clip.endSeconds - clip.startSeconds)) })}
        </p>
        {clip.reason && clip.reason !== clip.title ? (
          <p className="flex items-start gap-1.5 text-sm text-text-muted">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-green-text" aria-hidden />
            <bdi className="line-clamp-2">{clip.reason}</bdi>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={stage.tone}>{tr(stage.label)}</Badge>
          {clip.expiresAt ? (
            <span className="text-xs text-text-tertiary">
              {tr("Kept until {date}", { date: formatDay(clip.expiresAt, false) })}
            </span>
          ) : null}
        </div>
      </Card>
    </Link>
  );
}
