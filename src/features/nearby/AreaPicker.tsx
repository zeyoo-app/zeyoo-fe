"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, Loader2, Search } from "lucide-react";

import { Button, Field, cn } from "@/design-system";
import type { AreaMatch } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { cityName, countryName } from "./format";
import { MIN_AREA_QUERY, useAreaSearch, useCities, useSetHomeArea } from "./hooks";

const SEARCH_DELAY_MS = 250;

/**
 * Finds the city or district a creator lives in; its centre stands in for where they
 * are. Before they type it offers the listed cities. Choosing one saves it.
 */
export function AreaPicker({
  currentAreaId,
  onSaved,
  onCancel,
}: {
  currentAreaId?: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const listId = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // One id per choice, so Google bills all the typing for it as one search.
  const [session] = useState(() => crypto.randomUUID());
  const query = useDebounced(text.trim(), SEARCH_DELAY_MS);
  const searching = text.trim().length >= MIN_AREA_QUERY;

  const cities = useCities();
  const search = useAreaSearch(query, session);
  const save = useSetHomeArea();

  const listed: AreaMatch[] = (cities.data ?? []).map((city) => ({
    cityId: city.id,
    placeId: null,
    name: cityName(city),
    detail: countryName(city.countryCode),
  }));
  const results = searching ? (search.data?.results ?? []) : listed;
  // Results for the previous text stay up while the next ones load.
  const loading = searching && (query !== text.trim() || search.isFetching);
  const empty = searching && !loading && search.isSuccess && results.length === 0;
  const shown = open && !save.isPending && (results.length > 0 || empty);

  function choose(area: AreaMatch) {
    setText(area.name);
    setOpen(false);
    save.mutate({ area, session }, { onSuccess: () => onSaved?.() });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) setOpen(true);
      else if (results.length > 0) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((at) => (at + step + results.length) % results.length);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      // While results are still loading, the highlighted one belongs to the old text.
      if (shown && !loading && results[active]) choose(results[active]);
    }
  }

  const problem = save.error ?? (searching ? search.error : null);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div
        className="relative w-full sm:w-96 sm:shrink-0"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        <Field
          label={tr("Home city or district")}
          placeholder={tr("Search, e.g. Al Olaya or Jeddah")}
          value={text}
          disabled={save.isPending}
          onChange={(event) => {
            setText(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          error={problem instanceof Error ? problem.message : undefined}
          autoComplete="off"
          maxLength={100}
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown && results[active] ? `${listId}-${active}` : undefined}
          className="w-full pe-10"
        />
        <span className="pointer-events-none absolute end-3 top-[41px] text-text-muted">
          {loading || save.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Search className="size-4" aria-hidden />
          )}
        </span>
        {shown ? (
          <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
            {empty ? (
              <p className="px-4 py-3 text-sm text-text-muted">
                {tr("No city or district found. Check the spelling, or try the nearest city.")}
              </p>
            ) : (
              <ul id={listId} role="listbox" className="max-h-72 overflow-auto">
                {results.map((area, index) => {
                  const id = area.placeId ?? area.cityId;
                  const current = id === currentAreaId;
                  return (
                    <Option
                      key={id}
                      id={`${listId}-${index}`}
                      area={area}
                      active={index === active}
                      current={current}
                      onHover={() => setActive(index)}
                      onChoose={() => choose(area)}
                    />
                  );
                })}
              </ul>
            )}
            {searching && search.data?.provider === "google" ? (
              <p className="px-4 py-1.5 text-end text-[11px] text-text-muted" lang="en" dir="ltr">
                Google Maps
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
      {onCancel ? (
        <div className="flex shrink-0">
          <Button variant="ghost" onClick={onCancel}>
            {tr("Cancel")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Option({
  id,
  area,
  active,
  current,
  onHover,
  onChoose,
}: {
  id: string;
  area: AreaMatch;
  active: boolean;
  current: boolean;
  onHover: () => void;
  onChoose: () => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <li
      ref={ref}
      id={id}
      role="option"
      aria-selected={active}
      onMouseMove={onHover}
      // Keeps focus in the field, so its blur doesn't close the list before the click.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onChoose}
      className={cn(
        "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5",
        active && "bg-surface-hover",
      )}
    >
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text">{area.name}</span>
        {area.detail ? <span className="text-xs text-text-muted">{area.detail}</span> : null}
      </span>
      {current ? <Check className="size-4 text-green-text" aria-label={tr("Current")} /> : null}
    </li>
  );
}

function useDebounced(value: string, delay: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
