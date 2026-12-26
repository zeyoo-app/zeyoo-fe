"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AsyncContent, Button, EmptyState, Field, PageHeader } from "@/design-system";
import type { ClipSource } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { BackButton } from "@/shared/nav/BackButton";

import { CLIP_SECONDS } from "./clipTime";
import { useClipSources, useCutClip } from "./hooks";
import { TrimControls, type TrimRange } from "./TrimControls";

/** What a new cut starts out as, before the clipper marks its ends. */
const FIRST_CUT_SECONDS = 30;

/** Cuts a clip by hand from one of the brand's videos, then opens it in the editor. */
export function CutClipScreen({ campaignId, sourceId }: { campaignId: string; sourceId: string }) {
  const sources = useClipSources(campaignId);
  const source = sources.data?.find((item) => item.id === sourceId);
  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title={tr("Cut a clip")} subtitle={source?.title} />
      <AsyncContent isLoading={sources.isLoading} isError={sources.isError} data={sources.data}>
        {() =>
          source ? (
            <CutForm source={source} />
          ) : (
            <EmptyState title={tr("This video is no longer available.")} />
          )
        }
      </AsyncContent>
    </div>
  );
}

function CutForm({ source }: { source: ClipSource }) {
  const router = useRouter();
  const cut = useCutClip();
  const [first] = useState<TrimRange>(() => ({
    start: 0,
    end: Math.max(
      CLIP_SECONDS.min,
      Math.min(FIRST_CUT_SECONDS, Math.floor(source.durationSeconds ?? FIRST_CUT_SECONDS)),
    ),
  }));
  const [range, setRange] = useState<TrimRange | null>(first);
  const [title, setTitle] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <TrimControls
        sourceUrl={source.previewUrl}
        sourceSeconds={source.durationSeconds}
        initial={first}
        onChange={setRange}
      />
      <Field
        label={tr("Clip name")}
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      {cut.error ? (
        <p role="alert" className="text-xs text-danger">
          {cut.error.message}
        </p>
      ) : null}
      <Button
        disabled={!range}
        loading={cut.isPending}
        onClick={() =>
          range &&
          cut.mutate(
            {
              sourceId: source.id,
              startSeconds: range.start,
              endSeconds: range.end,
              title: title.trim() || undefined,
            },
            { onSuccess: (clip) => router.replace(`/creator/clips/${clip.id}`) },
          )
        }
      >
        {tr("Make the clip")}
      </Button>
    </div>
  );
}
