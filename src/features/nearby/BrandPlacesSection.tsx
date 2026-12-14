"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

import { Button, Card } from "@/design-system";
import type { Campaign, CampaignPlace } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { useUpdateCampaign } from "../campaigns/hooks";
import { radiusLabel } from "./format";
import { useCampaignPlaces, useReplaceCampaignPlaces } from "./hooks";
import { PlacesEditor } from "./PlacesEditor";
import { LocalOnlyBadge } from "./LocalOnlyBadge";

/**
 * The brand's view of where a campaign happens, with a way to change it (Perk
 * campaigns, or a campaign whose places were skipped at creation). Local only is a
 * term: it can change while the campaign is a draft.
 */
export function BrandPlacesSection({
  campaign,
  placesApiKey,
}: {
  campaign: Campaign;
  placesApiKey?: string;
}) {
  const places = useCampaignPlaces(campaign.id);
  const replace = useReplaceCampaignPlaces();
  const updateCampaign = useUpdateCampaign();
  const [editing, setEditing] = useState<{ places: CampaignPlace[]; localOnly: boolean } | null>(
    null,
  );
  const canEdit = Boolean(placesApiKey) && campaign.status !== "closed";
  const current = places.data?.places ?? [];

  if (!canEdit && current.length === 0) return null;

  async function save() {
    if (!editing) return;
    if (campaign.status === "draft" && editing.localOnly !== campaign.localOnly) {
      await updateCampaign.mutateAsync({ campaignId: campaign.id, localOnly: editing.localOnly });
    }
    await replace.mutateAsync({ campaignId: campaign.id, places: editing.places });
    setEditing(null);
  }

  const error = replace.error ?? updateCampaign.error;

  return (
    <Card className="mt-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-green-text" aria-hidden />
          <h2 className="font-display text-lg font-semibold text-text">{tr("Where")}</h2>
          {campaign.localOnly ? <LocalOnlyBadge /> : null}
        </div>
        {canEdit && !editing ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setEditing({ places: current, localOnly: campaign.localOnly })}
          >
            {current.length ? tr("Edit places") : tr("Add places")}
          </Button>
        ) : null}
      </div>

      {editing && placesApiKey ? (
        <>
          <PlacesEditor
            apiKey={placesApiKey}
            places={editing.places}
            onPlacesChange={(next) => setEditing({ ...editing, places: next })}
            localOnly={editing.localOnly}
            onLocalOnlyChange={(localOnly) => setEditing({ ...editing, localOnly })}
            localOnlyLocked={campaign.status !== "draft"}
          />
          {error instanceof Error ? (
            <p className="mt-3 text-sm text-danger">{error.message}</p>
          ) : null}
          <div className="mt-4 flex gap-2">
            <Button loading={replace.isPending || updateCampaign.isPending} onClick={() => void save()}>
              {tr("Save places")}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {tr("Cancel")}
            </Button>
          </div>
        </>
      ) : current.length === 0 ? (
        <p className="text-sm text-text-muted">
          {tr("Pin the campaign to your branches so nearby creators find it first.")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {current.map((place) => (
            <li key={place.id ?? place.address} className="text-sm">
              <span className="font-medium text-text">{place.label}</span>
              <span className="text-text-muted">
                {" "}
                · {place.address} · {radiusLabel(place.radiusMeters)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
