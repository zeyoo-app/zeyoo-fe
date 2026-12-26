"use client";

import { AlertTriangle, CircleCheck, CircleHelp, CircleX, Clock } from "lucide-react";

import { cn } from "@/design-system";
import type { ClipCheckResult, ClipFlag, SubmittedClip } from "@/shared/api";
import { tr } from "@/shared/i18n";

const RESULTS = {
  PENDING: { icon: Clock, tone: "text-text-muted" },
  PASSED: { icon: CircleCheck, tone: "text-green-text" },
  FAILED: { icon: CircleX, tone: "text-danger" },
  UNKNOWN: { icon: CircleHelp, tone: "text-text-muted" },
} as const;

const DUPLICATE: Record<Exclude<ClipCheckResult, "PENDING">, string> = {
  PASSED: "Not a copy of another clip",
  FAILED: "Same as a clip sent in earlier",
  UNKNOWN: "The video couldn't be compared",
};

const CAPTION: Record<Exclude<ClipCheckResult, "FAILED">, string> = {
  PASSED: "The caption has every required tag",
  UNKNOWN: "The caption couldn't be read",
  PENDING: "The caption hasn't been read yet",
};

const FLAGS: Record<ClipFlag, string> = {
  RAW_SOURCE: "Looks like the full source video, not a clip",
  LENGTH_MISMATCH: "The post is a different length from the clip sent in",
  OUTSIDE_WINDOW: "Posted outside the allowed dates",
  UNREADABLE_FILE: "The clip's file couldn't be opened",
  LOOKS_ALIKE: "Similar to another clip in this campaign",
};

/** What Zeyoo's checks found on a sent-in clip, one line each. */
export function ClipChecks({ check }: { check: SubmittedClip["check"] }) {
  if (!check || check.duplicate === "PENDING") {
    return <CheckLine result="PENDING" text={tr("Checking the clip…")} />;
  }
  return (
    <ul className="flex flex-col gap-1.5">
      <CheckLine result={check.duplicate} text={tr(DUPLICATE[check.duplicate])} />
      <CheckLine
        result={check.caption}
        text={
          check.caption === "FAILED"
            ? tr("The caption is missing: {tags}", { tags: check.missingTags.join(" ") })
            : tr(CAPTION[check.caption])
        }
      />
      {check.flags.map((flag) => (
        <li key={flag} className="flex items-center gap-2 text-sm text-text">
          <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
          {tr(FLAGS[flag])}
        </li>
      ))}
    </ul>
  );
}

function CheckLine({ result, text }: { result: ClipCheckResult; text: string }) {
  const { icon: Icon, tone } = RESULTS[result];
  return (
    <li
      className={cn(
        "flex list-none items-center gap-2 text-sm",
        result === "PENDING" ? "text-text-muted" : "text-text",
      )}
    >
      <Icon className={cn("size-4 shrink-0", tone)} aria-hidden />
      {text}
    </li>
  );
}
