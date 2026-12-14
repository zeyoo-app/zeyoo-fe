"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";

import { Field, SelectInput, Switch } from "@/design-system";
import { MAX_CAMPAIGN_PLACES, PLACE_RADII_KM } from "@/shared/api";
import type { CampaignPlace } from "@/shared/api";
import { getTranslationLocale, tr } from "@/shared/i18n";

import { createPlacesSearch, type PlaceSuggestion } from "./googlePlaces";

const DEFAULT_RADIUS_M = 5_000;
const SEARCH_DELAY_MS = 250;
const MIN_QUERY = 3;

interface PlacesEditorProps {
  apiKey: string;
  places: CampaignPlace[];
  onPlacesChange: (places: CampaignPlace[]) => void;
  localOnly: boolean;
  onLocalOnlyChange: (localOnly: boolean) => void;
  /** Local only can't change once creators can join (a live campaign keeps its terms). */
  localOnlyLocked?: boolean;
}

/**
 * Branches or venues a campaign is pinned to: an address from Google Places, a label,
 * and a radius. Creators find the campaign in Nearby; with Local only, only creators
 * inside a place can join.
 */
export function PlacesEditor({
  apiKey,
  places,
  onPlacesChange,
  localOnly,
  onLocalOnlyChange,
  localOnlyLocked = false,
}: PlacesEditorProps) {
  const full = places.length >= MAX_CAMPAIGN_PLACES;

  function update(index: number, change: Partial<CampaignPlace>) {
    onPlacesChange(places.map((place, at) => (at === index ? { ...place, ...change } : place)));
  }

  return (
    <div className="flex flex-col gap-5">
      {full ? (
        <p className="text-sm text-text-muted">
          {tr("You've added the most places a campaign can have ({count}).", {
            count: MAX_CAMPAIGN_PLACES,
          })}
        </p>
      ) : (
        <AddressSearch
          apiKey={apiKey}
          onPick={(place) => {
            if (places.some((existing) => existing.googlePlaceId === place.googlePlaceId)) return;
            onPlacesChange([...places, place]);
          }}
        />
      )}

      {places.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {places.map((place, index) => (
            <li
              key={place.googlePlaceId ?? `${place.lat},${place.lng}`}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <p className="flex items-start gap-2 text-sm text-text-muted">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-green-text" aria-hidden />
                  {place.address}
                </p>
                <button
                  type="button"
                  onClick={() => onPlacesChange(places.filter((_, at) => at !== index))}
                  aria-label={tr("Remove {label}", { label: place.label })}
                  className="rounded-lg p-1 text-text-muted hover:bg-surface-hover"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
                <Field
                  label={tr("Branch name")}
                  value={place.label}
                  maxLength={120}
                  onChange={(event) => update(index, { label: event.target.value })}
                />
                <SelectInput
                  label={tr("Radius")}
                  value={String(place.radiusMeters)}
                  onChange={(value) => update(index, { radiusMeters: Number(value) })}
                  options={PLACE_RADII_KM.map((km) => ({
                    value: String(km * 1000),
                    label: tr("{distance} km", { distance: km }),
                  }))}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
        <div>
          <p className="font-medium text-text">{tr("Local only")}</p>
          <p className="mt-0.5 text-sm text-text-muted">
            {tr(
              "Creators outside every place can still see the campaign, but only creators inside one can join.",
            )}
          </p>
          {localOnly && places.length === 0 ? (
            <p className="mt-1 text-sm text-warning">
              {tr("Add at least one place before publishing a Local-only campaign.")}
            </p>
          ) : null}
        </div>
        <Switch
          checked={localOnly}
          onChange={(value) => !localOnlyLocked && onLocalOnlyChange(value)}
          label={tr("Local only")}
        />
      </div>
    </div>
  );
}

function AddressSearch({
  apiKey,
  onPick,
}: {
  apiKey: string;
  onPick: (place: CampaignPlace) => void;
}) {
  const search = useMemo(
    () => createPlacesSearch(apiKey, getTranslationLocale()),
    [apiKey],
  );
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  // Stale suggestions are hidden as soon as the query gets too short to search.
  const shown = query.trim().length >= MIN_QUERY ? suggestions : [];

  useEffect(() => {
    const input = query.trim();
    if (input.length < MIN_QUERY) return;
    const id = ++latest.current;
    const timer = window.setTimeout(() => {
      setBusy(true);
      search
        .suggest(input)
        .then((found) => {
          if (id === latest.current) {
            setSuggestions(found);
            setError(null);
          }
        })
        .catch(() => id === latest.current && setError(tr("Address search isn't available right now.")))
        .finally(() => id === latest.current && setBusy(false));
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query, search]);

  async function pick(suggestion: PlaceSuggestion) {
    setBusy(true);
    try {
      const place = await suggestion.resolve();
      onPick({
        label: (suggestion.primary || place.name).slice(0, 120),
        address: place.address.slice(0, 500),
        lat: place.lat,
        lng: place.lng,
        radiusMeters: DEFAULT_RADIUS_M,
        googlePlaceId: suggestion.placeId,
      });
      setQuery("");
      setSuggestions([]);
    } catch {
      setError(tr("We couldn't find that address on the map. Try another."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <div className="relative">
        <Field
          label={tr("Add a branch or venue")}
          placeholder={tr("Search for an address")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          error={error ?? undefined}
          autoComplete="off"
          role="combobox"
          aria-expanded={shown.length > 0}
          aria-autocomplete="list"
        />
        <span className="pointer-events-none absolute end-3 top-[38px] text-text-muted">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
        </span>
      </div>
      {shown.length > 0 ? (
        <ul
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-border bg-surface shadow-lg"
        >
          {shown.map((suggestion) => (
            <li key={suggestion.placeId}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => void pick(suggestion)}
                className="flex w-full flex-col items-start px-4 py-2.5 text-start hover:bg-surface-hover"
              >
                <span className="text-sm font-medium text-text">{suggestion.primary}</span>
                <span className="text-xs text-text-muted">{suggestion.secondary}</span>
              </button>
            </li>
          ))}
          <li className="px-4 py-1.5 text-end text-[10px] text-text-muted">Powered by Google</li>
        </ul>
      ) : null}
    </div>
  );
}
