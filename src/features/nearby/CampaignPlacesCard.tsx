"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin } from "lucide-react";

import { Button, Card } from "@/design-system";
import type { Campaign } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { cityName, radiusLabel } from "./format";
import { useCampaignPlaces, useCheckLocalAccess, useMyLocation } from "./hooks";

/**
 * Where a campaign happens, and for a Local-only one whether the creator can join. On
 * the web the check uses the creator's home city or district; it must pass shortly before joining.
 */
export function CampaignPlacesCard({ campaign }: { campaign: Campaign }) {
  const places = useCampaignPlaces(campaign.id);
  const location = useMyLocation();
  const check = useCheckLocalAccess();

  // Once a passed check runs out, offer the check again.
  const { reset } = check;
  const validUntil = check.data?.validUntil;
  useEffect(() => {
    if (!validUntil) return;
    const timer = window.setTimeout(reset, new Date(validUntil).getTime() - Date.now());
    return () => window.clearTimeout(timer);
  }, [validUntil, reset]);

  if (!places.data || places.data.places.length === 0) return null;
  const { localOnly, inArea } = places.data;
  const home = location.data?.source === "city" ? location.data.city : null;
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
              {campaign.kind === "perk"
                ? tr("You're in the area. Join within the next 15 minutes.")
                : tr(
                    "You're in the area. Submit your post within the next 15 minutes, or check again when it's ready.",
                  )}
            </p>
          ) : !home ? (
            <p className="text-sm text-text-muted">
              {tr("Choose your city or district to check whether you can join.")}{" "}
              <AreaLink label={tr("Choose")} />
            </p>
          ) : inArea === false || result ? (
            // The check would use this same area, so it could only use up an attempt.
            <p className="text-sm text-text-muted">
              {tr("{area} is outside this campaign's area.", { area: cityName(home) })}{" "}
              <AreaLink label={tr("Change")} />
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="sm"
                fullWidth={false}
                loading={check.isPending}
                onClick={() => check.mutate(campaign.id)}
              >
                {tr("Check my area")}
              </Button>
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

function AreaLink({ label }: { label: string }) {
  return (
    <Link href="/creator/nearby" className="font-medium text-green-text underline">
      {label}
    </Link>
  );
}
