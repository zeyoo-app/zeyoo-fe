"use client";

import { useState } from "react";

import {
  Button,
  Card,
  Field,
  Modal,
  SectionHeader,
  Skeleton,
  Textarea,
  useConfirm,
} from "@/design-system";
import type { Campaign, ClipSource } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { AddSourceModal } from "./AddSourceModal";
import { useClipSources, useRemoveClipSource, useUpdateClipSource } from "./hooks";
import { SourceCard } from "./SourceCard";

/** The brand's long videos for clippers: add, rename, remove. */
export function SourceLibrary({ campaign }: { campaign: Campaign }) {
  const confirm = useConfirm();
  const sources = useClipSources(campaign.id);
  const remove = useRemoveClipSource(campaign.id);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ClipSource | null>(null);
  const editable = campaign.status !== "closed";
  const list = sources.data ?? [];

  async function removeSource(source: ClipSource) {
    const confirmed = await confirm({
      title: tr("Remove this video?"),
      message: tr("Clippers can no longer cut from \"{title}\". Clips already made stay.", {
        title: source.title,
      }),
      confirmLabel: tr("Remove"),
      tone: "danger",
    });
    if (confirmed) remove.mutate(source.id);
  }

  return (
    <section className="mb-6">
      <SectionHeader
        title={tr("Videos for clippers")}
        actionLabel={editable && list.length > 0 ? tr("Add video") : undefined}
        onActionPress={() => setAdding(true)}
      />
      {sources.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : sources.isError ? (
        <p className="text-sm text-danger">{tr("Something went wrong. Please try again.")}</p>
      ) : list.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-muted">
            {campaign.status === "draft"
              ? tr("Add at least one long video before you publish. Clippers cut their clips from it.")
              : tr("There are no videos to cut from.")}
          </p>
          {editable ? (
            <Button size="sm" fullWidth={false} onClick={() => setAdding(true)}>
              {tr("Add video")}
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((source) => (
            <SourceCard key={source.id} source={source}>
              {editable ? (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    onClick={() => setEditing(source)}
                  >
                    {tr("Edit")}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    disabled={remove.isPending}
                    onClick={() => void removeSource(source)}
                  >
                    {tr("Remove")}
                  </Button>
                </>
              ) : null}
            </SourceCard>
          ))}
        </div>
      )}
      {remove.error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {remove.error.message}
        </p>
      ) : null}
      {adding ? <AddSourceModal campaignId={campaign.id} onClose={() => setAdding(false)} /> : null}
      {editing ? (
        <EditSourceModal
          key={editing.id}
          campaignId={campaign.id}
          source={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  );
}

function EditSourceModal({
  campaignId,
  source,
  onClose,
}: {
  campaignId: string;
  source: ClipSource;
  onClose: () => void;
}) {
  const update = useUpdateClipSource(campaignId);
  const [title, setTitle] = useState(source.title);
  const [notes, setNotes] = useState(source.notes ?? "");
  return (
    <Modal open onClose={onClose} title={tr("Edit video details")}>
      <Field
        label={tr("Name")}
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        label={tr("Notes for clippers (optional)")}
        maxLength={1000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      {update.error ? <p className="text-xs text-danger">{update.error.message}</p> : null}
      <Button
        loading={update.isPending}
        disabled={title.trim().length < 2}
        onClick={() =>
          update.mutate(
            { sourceId: source.id, title: title.trim(), notes: notes.trim() || null },
            { onSuccess: onClose },
          )
        }
      >
        {tr("Save changes")}
      </Button>
    </Modal>
  );
}
