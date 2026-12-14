"use client";

import Link from "next/link";
import { CheckCircle2, MapPin } from "lucide-react";

import { Button, Card } from "@/design-system";
import type { Campaign } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { radiusLabel } from "./format";
import { useCampaignPlaces, useCheckLocalAccess, useMyLocation } from "./hooks";

/**
 * Where a campaign happens, and for a Local-only one whether the creator can join. On
 * the web the check uses the creator's home city; it must pass shortly before joining.
 */
export function CampaignPlacesCard({ campaign }: { campaign: Campaign }) {
  const places = useCampaignPlaces(campaign.id);
  const location = useMyLocation();
  const check = useCheckLocalAccess();

  if (!places.data || places.data.places.length === 0) return null;
  const { localOnly, inArea } = places.data;
  const hasCity = location.data?.source === "city";
  const result = check.data;

  return (
    <Card className="mt-5">
      <div className="flex items-center gap-2">
        <MapPin className="size-4 text-green-text" aria-hidden />
        <h2 className="font-display text-lg font-semibold text-text">
          {localOnly ? tr("Local only") : tr("Where")}
        </h2>
      </div>
      {localOnly ? (
        <p className="mt-1 text-sm text-text-muted">
          {inArea === false
            ? tr("Not in your area. Only creators near one of these places can join.")
            : tr("Only creators near one of these places can join.")}
        </p>
      ) : null}

      <ul className="mt-3 flex flex-col gap-2">
        {places.data.places.map((place) => (
          <li key={place.id ?? place.address} className="text-sm">
            <span className="font-medium text-text">{place.label}</span>
            <span className="text-text-muted"> · {place.address} · {radiusLabel(place.radiusMeters)}</span>
          </li>
        ))}
      </ul>

      {localOnly && campaign.status === "live" ? (
        <div className="mt-4 border-t border-border pt-4">
          {result?.passed ? (
            <p className="flex items-center gap-2 text-sm text-green-text">
              <CheckCircle2 className="size-4" aria-hidden />
              {tr("You're in the area. Join within the next 15 minutes.")}
            </p>
          ) : !hasCity ? (
            <p className="text-sm text-text-muted">
              {tr("Choose your home city to check whether you can join.")}{" "}
              <Link href="/creator/nearby" className="font-medium text-green-text underline">
                {tr("Choose city")}
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="sm"
                loading={check.isPending}
                onClick={() => check.mutate(campaign.id)}
              >
                {tr("Check my location")}
              </Button>
              {result && !result.passed ? (
                <p className="text-sm text-danger">
                  {tr("Your city is outside this campaign's area. {count} checks left today.", {
                    count: result.attemptsLeft,
                  })}
                </p>
              ) : null}
              {check.error instanceof Error ? (
                <p className="text-sm text-danger">{check.error.message}</p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}
