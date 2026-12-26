"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedToggle,
  Switch,
  useConfirm,
} from "@/design-system";
import { NEARBY_RANGES_KM, errorCodeOf } from "@/shared/api";
import type { DiscoverKind, MyLocation, NearbyRangeKm } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { CampaignCard } from "../campaigns/CampaignCard";
import { AreaPicker } from "./AreaPicker";
import { aboutKm, cityName } from "./format";
import {
  useForgetMyLocation,
  useMyLocation,
  useNearbyCampaigns,
  useUpdateLocationSettings,
} from "./hooks";

/** Campaigns near the creator's home city or district (web) or last shared area (from the app). */
export function NearbyScreen() {
  const location = useMyLocation();
  return (
    <>
      <PageHeader
        title={tr("Nearby")}
        subtitle={tr("Campaigns from brands close to you, nearest first.")}
      />
      <AsyncContent
        isLoading={location.isLoading}
        isError={location.isError}
        data={location.data}
      >
        {(data) => (data.saved ? <NearbyFeed location={data} /> : <LocationSetup />)}
      </AsyncContent>
    </>
  );
}

function LocationSetup() {
  return (
    <Card className="max-w-2xl">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-green-text">
          <MapPin className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold text-text">
            {tr("Where are you based?")}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {tr(
              "Choose your city, or your district for closer matches. We measure from its centre and never ask for your address. You can forget it at any time.",
            )}
          </p>
        </div>
      </div>
      <AreaPicker />
    </Card>
  );
}

function NearbyFeed({ location }: { location: MyLocation }) {
  const [kind, setKind] = useState<DiscoverKind>("all");
  const [changingArea, setChangingArea] = useState(false);
  const settings = useUpdateLocationSettings();
  const forget = useForgetMyLocation();
  const confirm = useConfirm();
  const feed = useNearbyCampaigns(location.rangeKm, kind, true);

  const where =
    location.source === "city" && location.city
      ? tr("Near {city}", { city: cityName(location.city) })
      : tr("Near the area you shared from the app");

  async function forgetLocation() {
    const ok = await confirm({
      title: tr("Forget your location?"),
      message: tr(
        "We'll delete your saved city or area and stop nearby alerts. You can share it again later.",
      ),
      confirmLabel: tr("Forget"),
    });
    if (ok) forget.mutate(undefined);
  }

  return (
    <>
      <Card className="mb-5">
        {changingArea ? (
          <AreaPicker
            currentAreaId={location.city?.id}
            onSaved={() => setChangingArea(false)}
            onCancel={() => setChangingArea(false)}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-text">
              <MapPin className="size-4 text-green-text" aria-hidden />
              <span className="font-medium">{where}</span>
            </div>
            <div className="flex shrink-0 gap-2 whitespace-nowrap">
              <Button size="sm" variant="secondary" onClick={() => setChangingArea(true)}>
                {location.source === "city" ? tr("Change") : tr("Choose a city or district instead")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={forget.isPending}
                onClick={() => void forgetLocation()}
              >
                {tr("Forget my location")}
              </Button>
            </div>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="md:w-80">
            <SegmentedToggle
              ariaLabel={tr("Distance")}
              value={String(location.rangeKm)}
              onChange={(value) =>
                settings.mutate({ rangeKm: Number(value) as NearbyRangeKm })
              }
              options={NEARBY_RANGES_KM.map((km) => ({
                value: String(km),
                label: tr("{distance} km", { distance: km }),
              }))}
            />
          </div>
          <label className="flex items-center gap-3 text-sm text-text">
            <Switch
              checked={location.alertsEnabled}
              onChange={(alertsEnabled) => settings.mutate({ alertsEnabled })}
              label={tr("Alert me about new campaigns near me")}
            />
            <span>
              {tr("Alert me about new campaigns near me")}
              <span className="block text-xs text-text-muted">
                {tr("At most one notification a day.")}
              </span>
            </span>
          </label>
        </div>
      </Card>

      <div className="mb-5 md:w-64">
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

      <AsyncContent isLoading={feed.isLoading} isError={feed.isError} data={feed.data}>
        {(data) =>
          data.campaigns.length === 0 ? (
            <EmptyState
              spacious
              icon="📍"
              title={tr("Nothing nearby yet")}
              description={tr(
                "No live campaigns within {distance} km. Try a wider distance or check back soon.",
                { distance: data.rangeKm },
              )}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.campaigns.map((campaign) => (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  href={`/creator/campaigns/${campaign.id}`}
                  distanceLabel={aboutKm(campaign.approxDistanceKm)}
                  inArea={campaign.inArea}
                />
              ))}
            </div>
          )
        }
      </AsyncContent>
      {feed.error && errorCodeOf(feed.error) === "LOCATION_REQUIRED" ? (
        <p className="mt-3 text-sm text-text-muted">
          {tr("Choose your city or district to see nearby campaigns.")}
        </p>
      ) : null}
    </>
  );
}
