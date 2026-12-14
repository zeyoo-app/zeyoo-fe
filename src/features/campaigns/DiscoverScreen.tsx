"use client";

import { useState } from "react";

import {
  AsyncContent,
  EmptyState,
  Field,
  PageHeader,
  SegmentedToggle,
  SelectInput,
} from "@/design-system";
import type { DiscoverKind, DiscoverSort } from "@/shared/api";
import { NotificationBell } from "@/features/notifications/NotificationBell";

import { CampaignCard } from "./CampaignCard";
import { useBrowserLocation, useDiscoverFeed } from "../perks/hooks";
import { InvitationsSection } from "./InvitationsSection";
import { CreatorOffersSection } from "../outreach/CreatorOffersSection";
import { tr } from "@/shared/i18n";

export function DiscoverScreen() {
  const [kind, setKind] = useState<DiscoverKind>("all");
  const [sort, setSort] = useState<DiscoverSort>("newest");
  const { location, denied, locating, locate } = useBrowserLocation();
  // "Nearest" needs a position; until there is one (or if it's refused) the feed is newest.
  const nearest = sort === "nearest" && location !== null;
  const query = useDiscoverFeed({
    kind,
    sort: nearest ? "nearest" : "newest",
    location: nearest ? location : undefined,
  });
  const [search, setSearch] = useState("");

  async function changeSort(next: DiscoverSort) {
    setSort(next);
    if (next === "nearest" && !location) {
      const found = await locate();
      if (!found) setSort("newest");
    }
  }

  return (
    <>
      <PageHeader
        title={tr("Discover")}
        subtitle={tr("Fresh campaigns picked for you.")}
        action={<NotificationBell />}
      />

      <CreatorOffersSection />
      <InvitationsSection />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end">
        <div className="md:max-w-md md:flex-1">
          <Field
            placeholder={tr("Search campaigns")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={tr("Search campaigns")}
          />
        </div>
        <div className="md:w-64">
          <SegmentedToggle
            ariaLabel={tr("Campaign type")}
            value={kind}
            onChange={setKind}
            options={[
              { value: "all", label: tr("All") },
              { value: "cash", label: tr("Cash") },
              { value: "perk", label: tr("Perks") },
            ]}
          />
        </div>
        <div className="md:w-52">
          <SelectInput
            label={tr("Sort by")}
            value={sort}
            onChange={(next) => void changeSort(next)}
            options={[
              { value: "newest", label: tr("Newest") },
              { value: "nearest", label: locating ? tr("Finding you…") : tr("Nearest to me") },
            ]}
          />
        </div>
      </div>
      {denied ? (
        <p className="-mt-2 mb-4 text-sm text-text-muted">
          {tr("Allow location access to see perks near you. Showing the newest for now.")}
        </p>
      ) : null}

      <AsyncContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
      >
        {(campaigns) => {
          const term = search.trim().toLowerCase();
          const visible = campaigns.filter(
            (campaign) =>
              !term ||
              campaign.title.toLowerCase().includes(term) ||
              campaign.brandName.toLowerCase().includes(term),
          );
          if (visible.length === 0) {
            // Two different empties: a search that matched nothing is the
            // searcher's problem, an empty feed is the platform's.
            return term ? (
              <EmptyState
                title={tr("No campaigns found")}
                description={tr("Try a different search.")}
              />
            ) : (
              <EmptyState
                spacious
                icon="🔍"
                title={tr("No campaigns yet")}
                description={tr(
                  "New brand campaigns will show up here — check back soon.",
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
                  href={`/creator/campaigns/${campaign.id}`}
                />
              ))}
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
