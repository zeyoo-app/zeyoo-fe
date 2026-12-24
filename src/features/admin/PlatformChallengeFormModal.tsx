"use client";

import { useState } from "react";

import { Button, Field, Modal, SelectInput, Textarea } from "@/design-system";
import { tr } from "@/shared/i18n";

import { countryName, localized } from "../gamification/format";
import { useAdminBadges, useCreatePlatformChallenge } from "../gamification/hooks";
import { useAdminCategories } from "./hooks";
import { canOpen } from "./staffAccess";
import { useStaffSession } from "./staffSession";

const COUNTRIES = ["SA", "AE", "KW", "QA", "BH", "OM", "JO", "EG"];
const MINOR_UNITS_PER_MAJOR = 100;
/** Challenge days are Riyadh days, whatever the staff member's own clock says. */
const RIYADH_OFFSET = "+03:00";

type Winners = "posts" | "top";

function startOfDay(date: string): string {
  return new Date(`${date}T00:00:00${RIYADH_OFFSET}`).toISOString();
}

function endOfDay(date: string): string {
  return new Date(`${date}T23:59:59${RIYADH_OFFSET}`).toISOString();
}

export function PlatformChallengeFormModal({ onClose }: { onClose: () => void }) {
  const create = useCreatePlatformChallenge();
  const badges = useAdminBadges();
  const categories = useAdminCategories();
  // Cash spends Zeyoo's own money, so only finance roles see the field.
  const canFund = canOpen(useStaffSession((state) => state.staff)?.role, "finance");

  const [titleEn, setTitleEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [winners, setWinners] = useState<Winners>("posts");
  const [count, setCount] = useState("3");
  const [country, setCountry] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [badgeId, setBadgeId] = useState("");
  const [xp, setXp] = useState("");
  const [cash, setCash] = useState("");

  const cashMinor = canFund ? Math.round(Number(cash || 0) * MINOR_UNITS_PER_MAJOR) : 0;
  const hasPrize = Boolean(badgeId) || Number(xp) > 0 || cashMinor > 0;
  const ready =
    titleEn.trim().length >= 3 &&
    titleAr.trim().length >= 3 &&
    Boolean(starts) &&
    Boolean(ends) &&
    ends >= starts &&
    Number(count) >= 1 &&
    hasPrize;

  return (
    <Modal open onClose={onClose} title={tr("New challenge")}>
      <Field label={tr("Title in English")} maxLength={120} value={titleEn} onChange={(event) => setTitleEn(event.target.value)} />
      <Field label={tr("Title in Arabic")} dir="rtl" maxLength={120} value={titleAr} onChange={(event) => setTitleAr(event.target.value)} />
      <Textarea aria-label={tr("Description in English")} placeholder={tr("Description in English")} value={descriptionEn} onChange={(event) => setDescriptionEn(event.target.value)} />
      <Textarea aria-label={tr("Description in Arabic")} dir="rtl" placeholder={tr("Description in Arabic")} value={descriptionAr} onChange={(event) => setDescriptionAr(event.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("First day")} type="date" value={starts} onChange={(event) => setStarts(event.target.value)} />
        <Field label={tr("Last day")} type="date" min={starts} value={ends} onChange={(event) => setEnds(event.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectInput<Winners>
          label={tr("Who wins")}
          options={[
            { value: "posts", label: tr("Everyone who reaches a number of approved posts") },
            { value: "top", label: tr("The top places by XP") },
          ]}
          value={winners}
          onChange={setWinners}
        />
        <Field
          label={winners === "posts" ? tr("Approved posts") : tr("Number of places")}
          inputMode="numeric"
          value={count}
          onChange={(event) => setCount(event.target.value.replace(/\D/g, ""))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectInput
          label={tr("Country")}
          options={[
            { value: "", label: tr("All countries") },
            ...COUNTRIES.map((code) => ({ value: code, label: countryName(code) })),
          ]}
          value={country}
          onChange={setCountry}
        />
        <SelectInput
          label={tr("Category")}
          options={[
            { value: "", label: tr("All categories") },
            ...(categories.data ?? []).map((category) => ({ value: category.id, label: tr(category.name) })),
          ]}
          value={categoryId}
          onChange={setCategoryId}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectInput
          label={tr("Badge prize")}
          options={[
            { value: "", label: tr("No badge") },
            ...(badges.data ?? [])
              .filter((badge) => badge.rule === "MANUAL" && badge.active)
              .map((badge) => ({ value: badge.id, label: localized(badge.nameEn, badge.nameAr) })),
          ]}
          value={badgeId}
          onChange={setBadgeId}
        />
        <Field label={tr("XP prize")} inputMode="numeric" value={xp} onChange={(event) => setXp(event.target.value.replace(/\D/g, ""))} />
      </div>
      {canFund ? (
        <Field
          label={tr("Cash paid by Zeyoo (USD), shared 50% / 30% / 20%")}
          inputMode="decimal"
          value={cash}
          onChange={(event) => setCash(event.target.value.replace(/[^\d.]/g, ""))}
        />
      ) : null}
      {hasPrize ? null : <p className="text-xs text-text-muted">{tr("Add at least one prize.")}</p>}
      {create.error instanceof Error ? <p className="text-xs text-danger">{create.error.message}</p> : null}
      <Button
        disabled={!ready}
        loading={create.isPending}
        onClick={() =>
          create.mutate(
            {
              titleEn: titleEn.trim(),
              titleAr: titleAr.trim(),
              descriptionEn: descriptionEn.trim(),
              descriptionAr: descriptionAr.trim(),
              startsAt: startOfDay(starts),
              endsAt: endOfDay(ends),
              country: country || undefined,
              categoryId: categoryId || undefined,
              ...(winners === "posts" ? { targetPosts: Number(count) } : { winnerCount: Number(count) }),
              badgeId: badgeId || undefined,
              prizeXp: Number(xp || 0),
              prizePoolAmount: cashMinor,
            },
            { onSuccess: onClose },
          )
        }
      >
        {tr("Create challenge")}
      </Button>
    </Modal>
  );
}
