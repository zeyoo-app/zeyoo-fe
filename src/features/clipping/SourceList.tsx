"use client";

import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  Modal,
  ProgressBar,
  SegmentedToggle,
} from "@/design-system";
import { useApi } from "@/shared/api";
import type {
  Campaign,
  ClipperView,
  ClipProject,
  ClipProjectStage,
  ClipSource,
} from "@/shared/api";
import { getTranslationLocale, tr } from "@/shared/i18n";

import { seeClipsLabel } from "./clipCount";
import { isFinding, isPreparing, useFindClips } from "./hooks";
import { SourceCard } from "./SourceCard";

type Language = "ar" | "en";
const LANGUAGES: { value: Language; label: string }[] = [
  { value: "ar", label: "Arabic" },
  { value: "en", label: "English" },
];

/** What each stage of a search is called, and how far along it is, for the bar. */
const STAGES: Record<ClipProjectStage, { label: string; share: number }> = {
  QUEUED: { label: "Waiting to start…", share: 0.08 },
  TRANSCRIBING: { label: "Listening to the video…", share: 0.35 },
  PICKING: { label: "Picking the best moments…", share: 0.65 },
  RENDERING: { label: "Making the clips…", share: 0.85 },
  DONE: { label: "Your clips are ready", share: 1 },
  FAILED: { label: "No clips this time", share: 0 },
};

/** The brand's videos, each with every way to make a clip from it. */
export function SourceList({
  campaign,
  sources,
  projects,
  allowance,
  onFound,
}: {
  campaign: Campaign;
  sources: UseQueryResult<ClipSource[]>;
  projects: ClipProject[];
  allowance: ClipperView["allowance"];
  onFound: () => void;
}) {
  const api = useApi();
  const [finding, setFinding] = useState<ClipSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = projects[0];
  const working = projects.some(isFinding);

  async function download(source: ClipSource) {
    setError(null);
    try {
      window.location.assign(await api.getClipSourceDownload(campaign.id, source.id));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }

  return (
    <AsyncContent isLoading={sources.isLoading} isError={sources.isError} data={sources.data}>
      {(list) => (
        <>
          {allowance.available ? (
            <p className="text-sm text-text-muted">
              {tr("{left} of {total} minutes of clip finding left this month", {
                left: allowance.leftMinutes,
                total: allowance.monthlyMinutes,
              })}
            </p>
          ) : null}
          {latest ? <FindProgress project={latest} onSee={onFound} /> : null}
          {error ? (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          ) : null}
          {list.length === 0 ? (
            <EmptyState
              title={tr("No videos yet")}
              description={tr("The brand's videos will show here once they are ready.")}
            />
          ) : null}
          {list.map((source) => {
            const usable =
              source.kind === "VIDEO" && source.status === "READY" && !isPreparing(source);
            return (
              <SourceCard key={source.id} source={source}>
                {usable && source.canFindClips && allowance.available ? (
                  <Button
                    size="sm"
                    fullWidth={false}
                    disabled={working}
                    onClick={() => setFinding(source)}
                  >
                    {tr("Find clips")}
                  </Button>
                ) : null}
                {usable ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      fullWidth={false}
                      href={`/creator/campaigns/${campaign.id}/cut/${source.id}`}
                    >
                      {tr("Cut a clip")}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      fullWidth={false}
                      onClick={() => void download(source)}
                    >
                      {tr("Download")}
                    </Button>
                  </>
                ) : null}
              </SourceCard>
            );
          })}
          {finding ? (
            <FindClipsModal
              campaignId={campaign.id}
              source={finding}
              leftMinutes={allowance.leftMinutes}
              onClose={() => setFinding(null)}
            />
          ) : null}
        </>
      )}
    </AsyncContent>
  );
}

function FindProgress({ project, onSee }: { project: ClipProject; onSee: () => void }) {
  const failed = project.stage === "FAILED";
  const done = project.stage === "DONE";
  const waiting = project.clips.filter((clip) => !clip.submissionId).length;
  // Clips already submitted or deleted leave nothing to point at.
  if (done && waiting === 0) return null;
  const stage = STAGES[project.stage];
  return (
    <Card className="flex flex-col gap-2.5" aria-live="polite">
      <h3 className="font-medium text-text">{tr(stage.label)}</h3>
      <p className="text-sm text-text-muted">
        <bdi>{failed ? (project.failureReason ?? project.sourceTitle) : project.sourceTitle}</bdi>
      </p>
      {failed || done ? null : (
        <>
          <ProgressBar value={stage.share} label={tr(stage.label)} />
          <p className="text-xs text-text-muted">
            {tr("This can take a few minutes. You can leave this page; we'll let you know.")}
          </p>
        </>
      )}
      {done ? (
        <div>
          <Button size="sm" fullWidth={false} onClick={onSee}>
            {seeClipsLabel(waiting)}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

function FindClipsModal({
  campaignId,
  source,
  leftMinutes,
  onClose,
}: {
  campaignId: string;
  source: ClipSource;
  leftMinutes: number;
  onClose: () => void;
}) {
  const find = useFindClips(campaignId);
  const [language, setLanguage] = useState<Language>(getTranslationLocale());
  const minutes = Math.max(1, Math.ceil((source.durationSeconds ?? 0) / 60));
  return (
    <Modal open onClose={onClose} title={tr("Find clips")}>
      <p className="text-sm text-text-muted">
        {tr(
          "Zeyoo listens to \"{title}\" and suggests the best short clips, with captions ready to fix.",
          { title: source.title },
        )}
      </p>
      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-medium text-text-muted">
          {tr("Language spoken in the video")}
        </p>
        <SegmentedToggle<Language>
          ariaLabel={tr("Language spoken in the video")}
          options={LANGUAGES}
          value={language}
          onChange={setLanguage}
        />
      </div>
      <p className="text-xs text-text-muted">
        {tr(
          "Uses up to {minutes} of your {left} minutes. The same video is free again this month.",
          { minutes, left: leftMinutes },
        )}
      </p>
      {find.error ? <p className="text-xs text-danger">{find.error.message}</p> : null}
      <Button
        loading={find.isPending}
        onClick={() => find.mutate({ sourceId: source.id, language }, { onSuccess: onClose })}
      >
        {tr("Find clips")}
      </Button>
    </Modal>
  );
}
