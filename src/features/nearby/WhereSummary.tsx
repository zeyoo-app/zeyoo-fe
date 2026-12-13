import type { CampaignPlace } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { radiusLabel } from "./format";

/** The "Where" step on the review page: each place, then whether it's Local only. */
export function WhereSummary({
  places,
  localOnly,
}: {
  places: CampaignPlace[];
  localOnly: boolean;
}) {
  if (places.length === 0) {
    return <p className="text-sm text-text-muted">{tr("No places: shown to creators everywhere.")}</p>;
  }
  return (
    <>
      {places.map((place) => (
        <div key={place.googlePlaceId ?? place.address} className="flex flex-col gap-0.5">
          <dt className="text-sm font-medium text-text">{place.label}</dt>
          <dd className="text-sm text-text-muted">
            {place.address} · {radiusLabel(place.radiusMeters)}
          </dd>
        </div>
      ))}
      <div className="flex items-start justify-between gap-6">
        <dt className="text-sm text-text-muted">{tr("Local only")}</dt>
        <dd className="text-sm text-text">{localOnly ? tr("Yes") : tr("No")}</dd>
      </div>
    </>
  );
}
