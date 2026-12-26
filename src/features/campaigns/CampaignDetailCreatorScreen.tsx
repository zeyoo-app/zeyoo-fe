"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { AsyncContent, Badge, Card } from "@/design-system";
import type { Campaign } from "@/shared/api";
import { BackButton } from "@/shared/nav/BackButton";
import { formatMoney, formatCampaignReward } from "@/shared/money/money";

import { CampaignCover } from "./CampaignCover";
import { ContentIdeasCard } from "./ContentIdeasCard";
import {
  CampaignAboutSection,
  CampaignBriefSection,
  CampaignReferencesSection,
  CampaignRequirementsSection,
} from "./CampaignInfoSections";
import { useCampaign } from "./hooks";
import { ParticipationSection } from "./ParticipationSection";
import {
  JoinedBanner,
  PerkParticipationSection,
  PerkRewardCard,
} from "../perks/PerkCampaignParts";
import { PerkPill } from "../perks/ui";
import { CampaignChallengeSection } from "../gamification/CampaignChallengeSection";
import { CampaignPlacesCard } from "../nearby/CampaignPlacesCard";
import { LocalOnlyBadge } from "../nearby/LocalOnlyBadge";
import { ClipperSection } from "../clipping/ClipperSection";
import { tr } from "@/shared/i18n";

export function CampaignDetailCreatorScreen({
  campaignId,
}: {
  campaignId: string;
}) {
  const query = useCampaign(campaignId);
  const router = useRouter();
  return (
    <>
      <div className="mb-4">
        {/* Opened straight from a link there's no page to go back to, so it leads to Discover. */}
        <BackButton
          onPress={() =>
            window.history.length > 1
              ? router.back()
              : router.push("/creator/discover")
          }
        />
      </div>
      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(campaign) => <CampaignDetail campaign={campaign} />}
      </AsyncContent>
    </>
  );
}

function CampaignDetail({ campaign }: { campaign: Campaign }) {
  const router = useRouter();

  return (
    <>
      <CampaignCover
        platform={campaign.platform}
        imageUrl={campaign.coverImageUrl}
        className="mb-5 h-40 rounded-2xl"
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text">
            {campaign.title}
          </h1>
          <p className="mt-0.5 text-text-muted">{campaign.brandName}</p>
          {campaign.localOnly ? (
            <div className="mt-2">
              <LocalOnlyBadge />
            </div>
          ) : null}
        </div>
        {campaign.perk ? (
          <PerkPill title={campaign.perk.title} className="max-w-[45%]" />
        ) : (
          <Badge tone="success" className="font-numeric">
            {formatCampaignReward(campaign)}
          </Badge>
        )}
      </div>

      {campaign.kind === "perk" ? (
        <>
          <JoinedBanner campaign={campaign} />
          <PerkRewardCard campaign={campaign} />
        </>
      ) : (
        <Card className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">{tr("Max you can earn")}</span>
            <span className="font-numeric text-text">
              {formatMoney(campaign.perCreatorCap)}
            </span>
          </div>
        </Card>
      )}

      <CampaignChallengeSection campaign={campaign} />
      <CampaignPlacesCard campaign={campaign} />
      <CampaignBriefSection campaign={campaign} />
      <CampaignRequirementsSection campaign={campaign} />
      <CampaignAboutSection campaign={campaign} />
      <CampaignReferencesSection campaign={campaign} />
      {/* Clippers cut the brand's own videos, so ideas for original posts don't apply. */}
      {campaign.clipTerms ? null : <ContentIdeasCard campaignId={campaign.id} />}

      <button
        type="button"
        onClick={() =>
          router.push(`/creator/campaigns/${campaign.id}/submissions`)
        }
        className="mt-8 flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-start transition-colors hover:bg-surface-hover"
      >
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold text-text">
            {tr("See Community Submissions")}
          </h2>
          <p className="text-sm text-text-muted">
            {tr("Get inspired by other creators' videos")}
          </p>
        </div>
        <ChevronRight
          className="size-[22px] shrink-0 text-text-muted rtl:-scale-x-100"
          aria-hidden
        />
      </button>

      {campaign.kind === "perk" ? (
        <PerkParticipationSection campaign={campaign} />
      ) : campaign.clipTerms ? (
        <ClipperSection campaign={campaign} />
      ) : (
        <ParticipationSection campaign={campaign} />
      )}
    </>
  );
}
