"use client";

import { useState } from "react";

import {
  AsyncContent,
  EmptyState,
  PageHeader,
  SegmentedToggle,
} from "@/design-system";
import type { CampaignStatus } from "@/shared/api";

import { CampaignCard } from "./CampaignCard";
import { useBrandCampaigns } from "./hooks";
import { NewCampaignButton } from "../perks/NewCampaignChoice";
import { tr } from "@/shared/i18n";

type Filter = "all" | CampaignStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "draft", label: "Draft" },
];

export function BrandCampaignsScreen() {
  const query = useBrandCampaigns();
  const [filter, setFilter] = useState<Filter>("all");

  return (
    <>
      <PageHeader
        title={tr("Campaigns")}
        subtitle={tr("Create, publish, and review your campaigns.")}
        action={
          <NewCampaignButton />
        }
      />

      <div className="mb-5 max-w-md">
        <SegmentedToggle
          options={FILTERS}
          value={filter}
          onChange={setFilter}
          ariaLabel={tr("Filter campaigns")}
        />
      </div>

      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(campaigns) => {
          const visible = campaigns.filter(
            (campaign) => filter === "all" || campaign.status === filter,
          );
          if (visible.length === 0) {
            return (
              <EmptyState
                title={tr("No campaigns here yet")}
                description={tr(
                  "Create a campaign to start working with creators.",
                )}
              />
            );
          }
          return (
            <div className="grid gap-4 sm:grid-cols-2">
              {visible.map((campaign) => (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  href={`/brand/campaigns/${campaign.id}`}
                />
              ))}
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
