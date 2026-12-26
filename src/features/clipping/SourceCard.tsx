"use client";

import { useState, type ReactNode } from "react";
import { Film, Link2 } from "lucide-react";

import { Badge, Button, Card } from "@/design-system";
import type { ClipSource } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { clock } from "./clipTime";
import { ClipVideo } from "./ClipVideo";
import { isPreparing } from "./hooks";

/** One long video in a campaign's library, playable in place. */
export function SourceCard({ source, children }: { source: ClipSource; children?: ReactNode }) {
  const [watching, setWatching] = useState(false);
  const isLink = source.kind === "LINK";
  const Icon = isLink ? Link2 : Film;

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised">
          <Icon className="size-[18px] text-text" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-medium text-text">
            <bdi>{source.title}</bdi>
          </h3>
          <p className="text-xs text-text-muted">
            {isLink
              ? tr("Opens in the browser")
              : source.durationSeconds !== null
                ? tr("Video · {length}", { length: clock(Math.round(source.durationSeconds)) })
                : tr("Video")}
          </p>
        </div>
        {source.status === "FAILED" ? (
          <Badge tone="danger">{tr("Couldn't be read")}</Badge>
        ) : source.status === "BLOCKED" ? (
          <Badge tone="danger">{tr("Blocked by Zeyoo")}</Badge>
        ) : isPreparing(source) ? (
          <Badge>{tr("Preparing")}</Badge>
        ) : null}
      </div>
      {source.notes ? (
        <p className="whitespace-pre-line text-sm text-text-muted">{source.notes}</p>
      ) : null}
      {watching && source.previewUrl ? <ClipVideo url={source.previewUrl} wide /> : null}
      <div className="flex flex-wrap gap-2">
        {source.previewUrl && !watching ? (
          <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setWatching(true)}>
            {tr("Watch")}
          </Button>
        ) : null}
        {isLink && source.externalUrl ? (
          <Button
            size="sm"
            variant="secondary"
            fullWidth={false}
            href={source.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr("Open link")}
          </Button>
        ) : null}
        {children}
      </div>
    </Card>
  );
}
