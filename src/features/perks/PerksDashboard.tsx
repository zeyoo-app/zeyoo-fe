"use client";

import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";

import { AsyncContent, Button, EmptyState, StatCard, cn } from "@/design-system";
import { tr } from "@/shared/i18n";
import { formatCount } from "@/shared/money/money";

import { CampaignCard } from "../campaigns/CampaignCard";
import { useBrandCampaigns } from "../campaigns/hooks";
import { useBrandBilling } from "../earnings/hooks";
import { usePerksSummary } from "./hooks";
import { formatWholeMoney } from "./ui";

/**
 * The Perks tab of the company dashboard. Before subscribing: what Zeyoo Perks is, and
 * building a campaign for free. Once subscribed: the plan strip, the perks claimed and
 * redeemed in-store, and the live Perk campaigns.
 */
export function PerksDashboard() {
  const billing = useBrandBilling();
  const subscribed = billing.data !== undefined && billing.data.perksPlan !== "none";
  const summary = usePerksSummary(subscribed);
  const campaigns = useBrandCampaigns();
  const perkCampaigns = (campaigns.data ?? []).filter((campaign) => campaign.kind === "perk");
  const live = perkCampaigns.filter((campaign) => campaign.status === "live");

  return (
    <AsyncContent isLoading={billing.isLoading} isError={billing.isError} data={billing.data}>
      {(data) =>
        subscribed ? (
          <div className="flex flex-col gap-5">
            <PlanStrip pastDue={data.perksPlan === "past_due"} price={formatWholeMoney(data.perksPrice)} />
            {summary.data ? (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard value={String(summary.data.activeCampaigns)} label={tr("Active Campaigns")} />
                <StatCard
                  value={String(summary.data.perksClaimed)}
                  label={tr("Perks Claimed")}
                  caption={tr("of {total} available", { total: summary.data.perksAvailable })}
                />
                <StatCard
                  value={String(summary.data.redeemedInStore)}
                  label={tr("Redeemed In-store")}
                  caption={tr("store visits")}
                />
                <StatCard
                  value={formatCount(summary.data.totalVerifiedViews)}
                  label={tr("Total Verified Views")}
                  caption={tr("on perk posts")}
                />
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-text">{tr("Active Perk Campaigns")}</h2>
              <Button href="/brand/campaigns/new/perk" size="sm" fullWidth={false}>
                <Plus className="size-4" aria-hidden /> {tr("Create Perk Campaign")}
              </Button>
            </div>
            {live.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {live.map((campaign) => (
                  <div key={campaign.id} className="flex flex-col gap-1.5">
                    <CampaignCard campaign={campaign} href={`/brand/campaigns/${campaign.id}`} />
                    {campaign.perk ? (
                      <p className="px-1 text-xs text-text-muted">
                        {tr("{claimed} of {total} perks claimed", {
                          claimed: campaign.perk.claimed,
                          total: campaign.perk.quantity,
                        })}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <NoPerkCampaigns />
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <PerksPromo price={formatWholeMoney(data.perksPrice)} />
            <div className="flex flex-col items-start gap-2">
              <Button href="/brand/campaigns/new/perk" fullWidth={false}>
                <Plus className="size-4" aria-hidden /> {tr("Create Perk Campaign")}
              </Button>
              <p className="text-xs text-text-muted">
                {tr("Build your campaign for free — you'll subscribe when you publish.")}
              </p>
            </div>
            {perkCampaigns.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {perkCampaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} href={`/brand/campaigns/${campaign.id}`} />
                ))}
              </div>
            ) : (
              <NoPerkCampaigns />
            )}
          </div>
        )
      }
    </AsyncContent>
  );
}

function PerksPromo({ price }: { price: string }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[18px] bg-[#0B0D0C] p-5 sm:p-6">
      <span className="self-start rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-on-primary">
        {tr("Zeyoo Perks")}
      </span>
      <h2 className="font-display text-2xl font-semibold text-white">{tr("Reward creators with in-store perks")}</h2>
      <p className="max-w-lg text-sm text-[#A9AFB5]">
        {tr("A discount or a free drink on their next visit — creators post about your store in return.")}
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-white">{tr("{price} / month · Unlimited", { price })}</span>
        <Link
          href="/brand/subscription"
          className="inline-flex items-center gap-0.5 text-sm font-medium text-primary hover:underline"
        >
          {tr("Learn more")}
          <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function PlanStrip({ pastDue, price }: { pastDue: boolean; price: string }) {
  return (
    <Link
      href="/brand/subscription"
      className={cn(
        "flex items-center gap-3 rounded-2xl px-[18px] py-3.5 transition-opacity hover:opacity-85",
        pastDue ? "bg-danger/10" : "bg-primary/15",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text">
          {pastDue ? tr("Zeyoo Perks · Payment failed") : tr("Zeyoo Perks · Active")}
        </p>
        <p className="text-xs text-text-muted">
          {pastDue
            ? tr("Update your card to keep your Perk campaigns live.")
            : tr("Unlimited perk campaigns · {price}/month", { price })}
        </p>
      </div>
      <span className="flex items-center gap-0.5 text-sm font-medium text-green-text">
        {tr("Manage")}
        <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
      </span>
    </Link>
  );
}

function NoPerkCampaigns() {
  return (
    <EmptyState
      title={tr("No perk campaigns yet")}
      description={tr("Your perk campaigns, claimed perks and in-store visits will show up here.")}
    />
  );
}
