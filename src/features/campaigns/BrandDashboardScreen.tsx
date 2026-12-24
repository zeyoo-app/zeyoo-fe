"use client";

import { useState } from "react";

import {
  AsyncContent,
  PageHeader,
  SegmentedToggle,
  StatCard,
} from "@/design-system";

import { CampaignCard } from "./CampaignCard";
import { useBrandDashboard } from "./hooks";
import { tr } from "@/shared/i18n";
import { PerksDashboard } from "../perks/PerksDashboard";

type DashboardTab = "cash" | "perks";

/** The company dashboard: Cash campaigns and their spend, or the Perks plan and its perks. */
export function BrandDashboardScreen({
  initialTab = "cash",
}: {
  initialTab?: DashboardTab;
}) {
  const query = useBrandDashboard();
  const [tab, setTab] = useState<DashboardTab>(initialTab);

  return (
    <AsyncContent
      isLoading={query.isLoading}
      isError={query.isError}
      data={query.data}
    >
      {(dashboard) => (
        <>
          <PageHeader
            eyebrow={tr("Dashboard")}
            title={tr("Welcome back, {greetingName}", {
              greetingName: dashboard.greetingName,
            })}
          />

          <div className="mb-6 max-w-xs">
            <SegmentedToggle
              ariaLabel={tr("Campaign type")}
              value={tab}
              onChange={setTab}
              options={[
                { value: "cash", label: tr("Cash") },
                { value: "perks", label: tr("Perks") },
              ]}
            />
          </div>

          {tab === "perks" ? (
            <PerksDashboard />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {dashboard.stats.map((stat) => (
                  <StatCard
                    key={stat.label}
                    value={stat.value}
                    label={tr(stat.label)}
                    caption={stat.caption}
                  />
                ))}
              </div>

              <section className="mt-8">
                <h2 className="mb-3 font-display text-lg font-semibold text-text">
                  {tr("Active campaigns")}
                </h2>
                {dashboard.activeCampaigns.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    {tr("No active campaigns yet.")}
                  </p>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2">
                  {dashboard.activeCampaigns.map((campaign) => (
                    <CampaignCard
                      key={campaign.id}
                      campaign={campaign}
                      href={`/brand/campaigns/${campaign.id}`}
                      />
                    ))}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </AsyncContent>
  );
}
