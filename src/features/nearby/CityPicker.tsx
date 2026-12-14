"use client";

import { useState } from "react";

import { Button, SelectInput } from "@/design-system";
import { tr } from "@/shared/i18n";

import { cityName } from "./format";
import { useCities, useSetHomeCity } from "./hooks";

/** Picks the home city whose centre stands in for the creator's location on the web. */
export function CityPicker({
  currentCityId,
  onSaved,
  onCancel,
}: {
  currentCityId?: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const cities = useCities();
  const save = useSetHomeCity();
  const [cityId, setCityId] = useState(currentCityId ?? "");

  const options = [
    { value: "", label: cities.isLoading ? tr("Loading cities…") : tr("Choose your city") },
    ...(cities.data ?? []).map((city) => ({ value: city.id, label: cityName(city) })),
  ];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <SelectInput
        className="sm:w-72"
        label={tr("Home city")}
        value={cityId}
        onChange={setCityId}
        options={options}
      />
      <div className="flex gap-2">
        <Button
          disabled={!cityId}
          loading={save.isPending}
          onClick={() =>
            save.mutate(cityId, { onSuccess: () => onSaved?.() })
          }
        >
          {tr("Save city")}
        </Button>
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel}>
            {tr("Cancel")}
          </Button>
        ) : null}
      </div>
      {save.error instanceof Error ? (
        <p className="text-sm text-danger">{save.error.message}</p>
      ) : null}
    </div>
  );
}
