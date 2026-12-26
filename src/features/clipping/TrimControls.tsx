"use client";

import { useRef, useState } from "react";

import { Button, Field } from "@/design-system";
import { tr } from "@/shared/i18n";

import { clock, parseClock, rangeProblem, type RangeProblem } from "./clipTime";

export interface TrimRange {
  start: number;
  end: number;
}

const PROBLEMS: Record<RangeProblem, string> = {
  order: "The end must come after the start.",
  short: "A clip needs at least 5 seconds.",
  long: "A clip can be up to 90 seconds.",
  pastEnd: "That is past the end of the video.",
};

/**
 * Picks the part of a long video a clip is made from: watch it, then mark where the clip
 * starts and ends, or type the times. Reports null while the times cannot make a clip.
 */
export function TrimControls({
  sourceUrl,
  sourceSeconds,
  initial,
  onChange,
}: {
  sourceUrl: string | null;
  sourceSeconds: number | null;
  initial: TrimRange;
  onChange: (range: TrimRange | null) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  /** Where "Play this part" stops; null while the video plays freely. */
  const stopAt = useRef<number | null>(null);
  const [startText, setStartText] = useState(clock(initial.start));
  const [endText, setEndText] = useState(clock(initial.end));

  const start = parseClock(startText);
  const end = parseClock(endText);
  const problem = start !== null && end !== null ? rangeProblem(start, end, sourceSeconds) : null;

  function change(nextStart: string, nextEnd: string) {
    setStartText(nextStart);
    setEndText(nextEnd);
    const from = parseClock(nextStart);
    const to = parseClock(nextEnd);
    onChange(
      from !== null && to !== null && !rangeProblem(from, to, sourceSeconds)
        ? { start: from, end: to }
        : null,
    );
  }

  const here = () => clock(video.current?.currentTime ?? 0);

  function playPart(from: number, to: number) {
    const player = video.current;
    if (!player) return;
    player.currentTime = from;
    stopAt.current = to;
    void player.play();
  }

  return (
    <div className="flex flex-col gap-3">
      {sourceUrl ? (
        <>
          <video
            ref={video}
            src={sourceUrl}
            controls
            playsInline
            preload="metadata"
            className="max-h-[420px] w-full rounded-xl bg-black object-contain"
            onLoadedMetadata={(event) => {
              event.currentTarget.currentTime = initial.start;
            }}
            onTimeUpdate={(event) => {
              if (stopAt.current === null || event.currentTarget.currentTime < stopAt.current) return;
              event.currentTarget.pause();
            }}
            onPause={() => {
              stopAt.current = null;
            }}
          />
          <p className="text-xs text-text-muted">
            {tr("Play the video, pause where the clip should begin or end, then use the buttons.")}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button size="sm" variant="secondary" onClick={() => change(here(), endText)}>
              {tr("Start here")}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => change(startText, here())}>
              {tr("End here")}
            </Button>
          </div>
        </>
      ) : null}
      <div className="grid grid-cols-2 gap-2.5">
        <Field
          label={tr("Starts at")}
          className="min-w-0"
          value={startText}
          onChange={(event) => change(event.target.value, endText)}
          error={start === null ? "Use a time like 1:05" : undefined}
        />
        <Field
          label={tr("Ends at")}
          className="min-w-0"
          value={endText}
          onChange={(event) => change(startText, event.target.value)}
          error={end === null ? "Use a time like 1:05" : undefined}
        />
      </div>
      {problem ? (
        <p role="alert" className="text-xs text-danger">
          {tr(PROBLEMS[problem])}
        </p>
      ) : start !== null && end !== null ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-text-muted">
            {tr("Clip length: {length}", { length: clock(end - start) })}
          </p>
          {sourceUrl ? (
            <Button
              size="sm"
              variant="secondary"
              fullWidth={false}
              onClick={() => playPart(start, end)}
            >
              {tr("Play this part")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
