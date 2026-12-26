"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  TabBar,
} from "@/design-system";
import { queryKeys } from "@/shared/api";
import type { Campaign, ClipperView } from "@/shared/api";
import { tr } from "@/shared/i18n";
import { BackButton } from "@/shared/nav/BackButton";

import { useCampaign } from "../campaigns/hooks";
import { ClipRow } from "./ClipRow";
import { useClipperView, useClipProjects, useClipSources, useMyClips } from "./hooks";
import { SentClips } from "./SentClips";
import { SourceList } from "./SourceList";
import { SubmitClipForm } from "./SubmitClipForm";

type StudioTab = "videos" | "making" | "sent";

/**
 * A clipper's workspace on one campaign: the brand's videos to cut from, the clips being
 * made, and the clips already sent in with their checks, views and earnings.
 */
export function ClipStudioScreen({
  campaignId,
  initialTab,
}: {
  campaignId: string;
  initialTab?: string;
}) {
  const router = useRouter();
  const campaign = useCampaign(campaignId);
  const view = useClipperView(campaignId);
  const data =
    campaign.data && view.data ? { campaign: campaign.data, view: view.data } : undefined;
  return (
    <>
      <div className="mb-4">
        <BackButton onPress={() => router.push(`/creator/campaigns/${campaignId}`)} />
      </div>
      <PageHeader title={tr("Your clips")} subtitle={campaign.data?.title} />
      <AsyncContent
        isLoading={campaign.isLoading || view.isLoading}
        isError={campaign.isError || view.isError}
        data={data}
      >
        {(ready) => <Studio {...ready} initialTab={initialTab} />}
      </AsyncContent>
    </>
  );
}

function Studio({
  campaign,
  view,
  initialTab,
}: {
  campaign: Campaign;
  view: ClipperView;
  initialTab?: string;
}) {
  const { agreed } = view.licence;
  const sources = useClipSources(campaign.id, agreed);
  const projects = useClipProjects(campaign.id, agreed);
  const clips = useMyClips(campaign.id, agreed);
  // A finished campaign gives out no videos, so it opens on what was sent in.
  const [tab, setTab] = useState<StudioTab>(
    initialTab === "sent" || initialTab === "making" || initialTab === "videos"
      ? initialTab
      : campaign.status === "live"
        ? "videos"
        : "sent",
  );
  const making = (clips.data ?? []).filter((clip) => !clip.submissionId);
  useNewClipsWhenFound(campaign.id, projects.data?.map((project) => project.stage).join());

  return (
    <>
      <TabBar<StudioTab>
        ariaLabel={tr("Your clips")}
        tabs={[
          { value: "videos", label: tr("Videos") },
          { value: "making", label: tr("In progress"), badge: making.length },
          { value: "sent", label: tr("Sent in") },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="mt-5 flex flex-col gap-4">
        {tab === "sent" ? (
          <SentClips campaign={campaign} view={view} />
        ) : !agreed ? (
          <NotAgreed campaign={campaign} />
        ) : tab === "videos" ? (
          <SourceList
            campaign={campaign}
            sources={sources}
            projects={projects.data ?? []}
            allowance={view.allowance}
            onFound={() => setTab("making")}
          />
        ) : (
          <AsyncContent isLoading={clips.isLoading} isError={clips.isError} data={clips.data}>
            {() => (
              <>
                {making.length === 0 ? (
                  <EmptyState
                    title={tr("No clips in progress")}
                    description={tr("Find clips in one of the brand's videos, or cut one yourself.")}
                  />
                ) : (
                  <div className="grid items-start gap-4 lg:grid-cols-2">
                    {making.map((clip) => (
                      <ClipRow key={clip.id} clip={clip} />
                    ))}
                  </div>
                )}
                <OwnClipCard campaign={campaign} view={view} onSent={() => setTab("sent")} />
              </>
            )}
          </AsyncContent>
        )}
      </div>
    </>
  );
}

/** Clips from a "Find clips" run show up as soon as the run moves on. */
function useNewClipsWhenFound(campaignId: string, stages: string | undefined): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!stages) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.myClips(campaignId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.clipperView(campaignId) });
  }, [queryClient, campaignId, stages]);
}

function NotAgreed({ campaign }: { campaign: Campaign }) {
  const live = campaign.status === "live";
  return (
    <Card className="flex flex-col items-start gap-3">
      <p className="text-sm text-text-muted">
        {live
          ? tr("Read and agree to the campaign's clipping rules first.")
          : tr("This campaign has ended, so its videos can no longer be used.")}
      </p>
      {live ? (
        <Button size="sm" fullWidth={false} href={`/creator/campaigns/${campaign.id}`}>
          {tr("Read the rules")}
        </Button>
      ) : null}
    </Card>
  );
}

/** For a clip made in another app: its file and its posts are sent in together. */
function OwnClipCard({
  campaign,
  view,
  onSent,
}: {
  campaign: Campaign;
  view: ClipperView;
  onSent: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (campaign.status !== "live") return null;
  return (
    <Card className="flex flex-col items-start gap-3">
      <div>
        <h3 className="font-medium text-text">{tr("Made a clip in another app?")}</h3>
        <p className="text-sm text-text-muted">
          {tr("Send in the clip's file with the links to your posts.")}
        </p>
      </div>
      <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setOpen(true)}>
        {tr("Send your own clip")}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={tr("Send your own clip")}>
        <SubmitClipForm
          campaign={campaign}
          requiredTags={view.terms.requiredTags}
          onSent={() => {
            setOpen(false);
            onSent();
          }}
        />
      </Modal>
    </Card>
  );
}
