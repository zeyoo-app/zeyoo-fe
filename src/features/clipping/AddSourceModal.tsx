"use client";

import { useState } from "react";

import { Button, Field, Modal, ProgressBar, SegmentedToggle, Textarea } from "@/design-system";
import { useApi } from "@/shared/api";
import { isPostUrl } from "@/shared/format/postLinks";
import { tr } from "@/shared/i18n";
import { checkVideoFile, uploadVideo } from "@/shared/media/videoUpload";

import { useAddClipSource } from "./hooks";

type Way = "upload" | "link";
const WAYS: { value: Way; label: string }[] = [
  { value: "upload", label: "From your computer" },
  { value: "link", label: "From a link" },
];

/** Adds a long video for clippers, from the computer or by its link. */
export function AddSourceModal({
  campaignId,
  onClose,
}: {
  campaignId: string;
  onClose: () => void;
}) {
  const api = useApi();
  const add = useAddClipSource(campaignId);
  const [way, setWay] = useState<Way>("upload");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = progress !== null || add.isPending;
  const ready = title.trim().length >= 2 && (way === "upload" ? file !== null : isPostUrl(url));

  function choose(picked: File | undefined) {
    if (!picked) return;
    setError(null);
    try {
      checkVideoFile(picked, "SOURCE");
    } catch (problem) {
      setError(messageOf(problem));
      return;
    }
    setFile(picked);
    if (!title.trim()) setTitle(picked.name.replace(/\.[^.]+$/, "").slice(0, 140));
  }

  async function save() {
    setError(null);
    const about = { title: title.trim(), notes: notes.trim() || undefined };
    try {
      if (way === "link") {
        await add.mutateAsync({ ...about, url: url.trim() });
      } else if (file) {
        setProgress(0);
        const { id } = await uploadVideo(api, file, setProgress, "SOURCE");
        await add.mutateAsync({ ...about, assetId: id });
      }
      onClose();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setProgress(null);
    }
  }

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title={tr("Add a video")}>
      <SegmentedToggle<Way>
        ariaLabel={tr("Add a video")}
        options={WAYS}
        value={way}
        onChange={(value) => {
          if (!busy) setWay(value);
        }}
      />
      {way === "upload" ? (
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface-raised p-6 text-center focus-within:border-primary">
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            className="sr-only"
            disabled={busy}
            onChange={(event) => choose(event.target.files?.[0])}
          />
          <span className="max-w-full truncate text-sm text-green-text">
            {file ? file.name : tr("+ Choose a video to upload")}
          </span>
          <span className="text-xs text-text-muted">
            {tr("MP4, MOV or WebM, up to 4 GB. Keep this page open while it uploads.")}
          </span>
        </label>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Field
            label={tr("Link to the video")}
            placeholder="https://"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            error={url.trim() && !isPostUrl(url) ? "Paste a full link, starting with https://" : undefined}
          />
          <p className="text-xs text-text-muted">
            {tr(
              "A direct link to a video file is copied into Zeyoo so clippers can cut it here. Any other page opens in the browser.",
            )}
          </p>
        </div>
      )}
      <Field
        label={tr("Name")}
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        label={tr("Notes for clippers (optional)")}
        placeholder={tr("For example: the best part starts at 12:30")}
        maxLength={1000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      {progress !== null ? (
        <div className="flex flex-col gap-1.5" aria-live="polite">
          <ProgressBar value={progress} label={tr("Add a video")} />
          <p className="text-xs text-text-muted">
            {progress >= 1
              ? tr("Finishing…")
              : tr("Uploading… {percent}%. Keep this page open.", {
                  percent: Math.round(progress * 100),
                })}
          </p>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
      <Button loading={busy} disabled={!ready} onClick={() => void save()}>
        {tr("Add video")}
      </Button>
    </Modal>
  );
}

function messageOf(problem: unknown): string {
  return problem instanceof Error ? problem.message : String(problem);
}
