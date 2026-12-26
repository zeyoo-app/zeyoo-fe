"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import {
  AsyncContent,
  Button,
  Card,
  ChoiceChips,
  cn,
  Field,
  Modal,
  PageHeader,
  Textarea,
  useConfirm,
} from "@/design-system";
import { useApi } from "@/shared/api";
import type { CaptionStyle, Clip, ClipEdit, ClipWord } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { BackButton } from "@/shared/nav/BackButton";

import { useCampaign } from "../campaigns/hooks";
import { clockRange } from "./clipTime";
import { ClipVideo } from "./ClipVideo";
import { useClip, useClipperView, useEditClip, useExportClip, useRemoveClip } from "./hooks";
import { SubmitClipForm } from "./SubmitClipForm";
import { TrimControls, type TrimRange } from "./TrimControls";

const STYLES: { value: CaptionStyle; label: string }[] = [
  { value: "NONE", label: "No words" },
  { value: "CLASSIC", label: "Classic" },
  { value: "BOLD", label: "Bold" },
  { value: "HIGHLIGHT", label: "Highlight" },
];

/** Trims a clip, fixes its captions, exports it, then sends it in once it is posted. */
export function ClipEditorScreen({ clipId }: { clipId: string }) {
  const router = useRouter();
  const clip = useClip(clipId);
  return (
    <>
      <div className="mb-4">
        <BackButton
          onPress={() =>
            clip.data
              ? router.push(`/creator/campaigns/${clip.data.campaignId}/clips?tab=making`)
              : router.back()
          }
        />
      </div>
      <PageHeader title={tr("Edit clip")} subtitle={clip.data?.sourceTitle} />
      <AsyncContent isLoading={clip.isLoading} isError={clip.isError} data={clip.data}>
        {(data) => (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-6">
              <Preview clip={data} />
            </div>
            <div className="flex min-w-0 flex-col gap-5">
              {data.submissionId ? <Submitted clip={data} /> : <Editor clip={data} />}
            </div>
          </div>
        )}
      </AsyncContent>
    </>
  );
}

function Submitted({ clip }: { clip: Clip }) {
  return (
    <Card className="flex flex-col items-start gap-3">
      <p className="text-sm text-text-muted">
        {tr("This clip has been sent in, so it can no longer change.")}
      </p>
      <Button
        size="sm"
        fullWidth={false}
        href={`/creator/campaigns/${clip.campaignId}/clips?tab=sent`}
      >
        {tr("See your sent clips")}
      </Button>
    </Card>
  );
}

function Editor({ clip }: { clip: Clip }) {
  const router = useRouter();
  const confirm = useConfirm();
  const edit = useEditClip(clip.id);
  const remove = useRemoveClip(clip.campaignId);
  const [title, setTitle] = useState(clip.title ?? "");
  const [postCaption, setPostCaption] = useState(clip.postCaption);
  const [style, setStyle] = useState(clip.captionStyle);
  // Fixed words by when they are said; an empty text hides the word.
  const [fixes, setFixes] = useState<Record<number, string>>({});
  const [trimming, setTrimming] = useState(false);

  const words = clip.words.map((word) => ({ ...word, text: fixes[word.start] ?? word.text }));
  const changedWords = clip.words.flatMap(({ start, text }) => {
    const fixed = fixes[start];
    return fixed !== undefined && fixed !== text ? [{ start, text: fixed }] : [];
  });
  const change: ClipEdit = {
    ...(title.trim() !== (clip.title ?? "") ? { title: title.trim() } : {}),
    ...(postCaption.trim() !== clip.postCaption ? { postCaption: postCaption.trim() } : {}),
    ...(style !== clip.captionStyle ? { captionStyle: style } : {}),
    ...(changedWords.length > 0 ? { words: changedWords } : {}),
  };
  const dirty = Object.keys(change).length > 0;

  async function removeClip() {
    const confirmed = await confirm({
      title: tr("Delete this clip?"),
      message: tr("It can't be brought back. The brand's video stays."),
      confirmLabel: tr("Delete clip"),
      tone: "danger",
    });
    if (!confirmed) return;
    remove.mutate(clip.id, {
      onSuccess: () => router.replace(`/creator/campaigns/${clip.campaignId}/clips?tab=making`),
    });
  }

  return (
    <>
      <Card className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-medium text-text">{tr("Part of the video")}</p>
          <p className="text-sm text-text-muted">
            {clockRange(clip.startSeconds, clip.endSeconds)}
          </p>
        </div>
        <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setTrimming(true)}>
          {tr("Trim")}
        </Button>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold text-text">{tr("Words on the video")}</h2>
        {clip.words.length === 0 ? (
          <p className="text-sm text-text-muted">
            {tr("Words show on the video after \"Find clips\" has listened to it.")}
          </p>
        ) : (
          <>
            <ChoiceChips<CaptionStyle>
              accessibilityLabel={tr("Style of the words")}
              choices={STYLES}
              value={style}
              onChange={setStyle}
            />
            {style === "NONE" ? null : (
              <Words
                words={words}
                onFix={(start, text) => setFixes((current) => ({ ...current, [start]: text }))}
              />
            )}
          </>
        )}
      </section>

      <Field
        label={tr("Clip name")}
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="flex flex-col items-start gap-2 [&>*:first-child]:w-full">
        <Textarea
          label={tr("Caption for your post")}
          dir="auto"
          maxLength={2200}
          value={postCaption}
          onChange={(event) => setPostCaption(event.target.value)}
        />
        <p className="text-xs text-text-muted">
          {tr("Keep the required tags in it. Copy it when you post.")}
        </p>
        <CopyButton text={postCaption} />
      </div>

      {edit.error && !trimming ? (
        <p role="alert" className="text-xs text-danger">
          {edit.error.message}
        </p>
      ) : null}
      {dirty ? (
        <Button
          loading={edit.isPending}
          onClick={() => edit.mutate(change, { onSuccess: () => setFixes({}) })}
        >
          {tr("Save changes")}
        </Button>
      ) : (
        <ExportAndSubmit clip={clip} />
      )}

      {remove.error ? <p className="text-xs text-danger">{remove.error.message}</p> : null}
      <Button
        variant="ghost"
        size="sm"
        loading={remove.isPending}
        onClick={() => void removeClip()}
      >
        {tr("Delete clip")}
      </Button>

      {trimming ? (
        <TrimModal
          clip={clip}
          saving={edit.isPending}
          error={edit.error?.message}
          onClose={() => setTrimming(false)}
          onSave={(range) =>
            edit.mutate(
              { startSeconds: range.start, endSeconds: range.end },
              { onSuccess: () => setTrimming(false) },
            )
          }
        />
      ) : null}
    </>
  );
}

/** The rendered clip; while a new one is being made the last one stays on screen. */
function Preview({ clip }: { clip: Clip }) {
  const url = clip.export.url ?? clip.preview.url;
  return (
    <div className="flex flex-col gap-3">
      {url ? <ClipVideo key={url} url={url} /> : null}
      {clip.preview.status === "PENDING" ? (
        <Working text={tr("Making the preview. This takes a moment.")} />
      ) : clip.preview.status === "FAILED" ? (
        <p className="text-sm text-danger">{clip.failureReason ?? tr("Couldn't be made")}</p>
      ) : null}
    </div>
  );
}

function Working({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-2.5 text-sm text-text-muted">
      <Loader2 className="size-5 shrink-0 animate-spin text-green-text" aria-hidden />
      {text}
    </p>
  );
}

const ARABIC = /[\u0600-\u06FF]/;

function speechDirection(words: ClipWord[]): "rtl" | "ltr" {
  const arabic = words.filter((word) => ARABIC.test(word.text)).length;
  return arabic * 2 > words.length ? "rtl" : "ltr";
}

/** The words said in the clip; choosing one fixes or hides it in the captions. */
function Words({
  words,
  onFix,
}: {
  words: ClipWord[];
  onFix: (start: number, text: string) => void;
}) {
  const [editing, setEditing] = useState<ClipWord | null>(null);
  const [text, setText] = useState("");

  function save(value: string) {
    if (editing) onFix(editing.start, value.trim());
    setEditing(null);
  }

  return (
    <>
      <p className="text-xs text-text-muted">{tr("Click a word to fix it or hide it.")}</p>
      {/* In the order they are said: the speech's direction, not the page's. */}
      <div dir={speechDirection(words)} className="flex flex-wrap gap-1.5">
        {words.map((word) => (
          <button
            key={word.start}
            type="button"
            aria-label={tr("Fix the word {word}", { word: word.text || "—" })}
            onClick={() => {
              setEditing(word);
              setText(word.text);
            }}
            className={cn(
              "rounded-lg bg-surface-raised px-2.5 py-1.5 text-sm hover:bg-surface-hover",
              word.text ? "text-text" : "text-text-tertiary",
            )}
          >
            {word.text || tr("hidden")}
          </button>
        ))}
      </div>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={tr("Fix this word")}>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim()) save(text);
          }}
        >
          <Field
            autoFocus
            dir="auto"
            aria-label={tr("Fix this word")}
            maxLength={60}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <Button type="submit" disabled={!text.trim()}>
            {tr("Use this word")}
          </Button>
          <Button type="button" variant="secondary" onClick={() => save("")}>
            {tr("Hide this word")}
          </Button>
        </form>
      </Modal>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant="secondary"
      fullWidth={false}
      disabled={!text.trim()}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2_000);
        });
      }}
    >
      {copied ? tr("Copied") : tr("Copy caption")}
    </Button>
  );
}

function TrimModal({
  clip,
  saving,
  error,
  onClose,
  onSave,
}: {
  clip: Clip;
  saving: boolean;
  error?: string;
  onClose: () => void;
  onSave: (range: TrimRange) => void;
}) {
  const [range, setRange] = useState<TrimRange | null>(null);
  return (
    <Modal open wide onClose={onClose} title={tr("Trim")}>
      <TrimControls
        sourceUrl={clip.sourceUrl}
        sourceSeconds={clip.sourceSeconds}
        initial={{ start: clip.startSeconds, end: clip.endSeconds }}
        onChange={setRange}
      />
      {error ? <p className="text-xs text-danger">{error}</p> : null}
      <Button disabled={!range} loading={saving} onClick={() => range && onSave(range)}>
        {tr("Save changes")}
      </Button>
    </Modal>
  );
}

/** The last steps: make the full-quality file, save it, post it, send the links in. */
function ExportAndSubmit({ clip }: { clip: Clip }) {
  const router = useRouter();
  const api = useApi();
  const exporting = useExportClip(clip.id);
  const campaign = useCampaign(clip.campaignId);
  const view = useClipperView(clip.campaignId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setSaveError(null);
    try {
      window.location.assign(await api.getClipDownload(clip.id));
    } catch (problem) {
      setSaveError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setSaving(false);
    }
  }

  if (clip.export.status === "PENDING") {
    return <Working text={tr("Exporting in full quality…")} />;
  }
  if (clip.export.status !== "READY") {
    const problem =
      exporting.error?.message ??
      (clip.export.status === "FAILED" ? (clip.failureReason ?? tr("Couldn't be made")) : null);
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-muted">
          {tr("When it looks right, export it in full quality to post it.")}
        </p>
        {problem ? <p className="text-xs text-danger">{problem}</p> : null}
        <Button
          loading={exporting.isPending}
          disabled={clip.preview.status === "PENDING"}
          onClick={() => exporting.mutate()}
        >
          {tr("Export the clip")}
        </Button>
      </div>
    );
  }
  return (
    <>
      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-text">
            {tr("1. Save it and post it")}
          </h2>
          <p className="text-sm text-text-muted">
            {tr("Download the clip, then post it with the caption above.")}
          </p>
        </div>
        {saveError ? <p className="text-xs text-danger">{saveError}</p> : null}
        <Button loading={saving} onClick={() => void save()}>
          {tr("Download the clip")}
        </Button>
      </Card>
      {campaign.data && view.data ? (
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-text">
              {tr("2. Send in your posts")}
            </h2>
            <p className="text-sm text-text-muted">
              {tr("Add the links so your views count.")}
            </p>
          </div>
          <SubmitClipForm
            campaign={campaign.data}
            requiredTags={view.data.terms.requiredTags}
            clipId={clip.id}
            onSent={() => router.replace(`/creator/campaigns/${clip.campaignId}/clips?tab=sent`)}
          />
        </Card>
      ) : null}
    </>
  );
}
