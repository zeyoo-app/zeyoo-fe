"use client";

import { useState } from "react";

import { Button, Field, Modal, SelectInput, cn } from "@/design-system";
import type { BadgeRule } from "@/shared/api";
import { tr } from "@/shared/i18n";

import { BADGE_RULE_LABEL } from "../gamification/format";
import { BADGE_ICONS, GameBadgeIcon } from "../gamification/GameBadgeIcon";
import { useCreateBadge } from "../gamification/hooks";

const RULES = Object.keys(BADGE_RULE_LABEL) as BadgeRule[];

export function BadgeFormModal({ onClose }: { onClose: () => void }) {
  const create = useCreateBadge();
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [icon, setIcon] = useState("star");
  const [rule, setRule] = useState<BadgeRule>("MANUAL");
  const [threshold, setThreshold] = useState("");

  const counts = rule !== "MANUAL" && rule !== "IDENTITY_VERIFIED";
  const ready =
    [nameEn, nameAr, descriptionEn, descriptionAr].every((text) => text.trim().length >= 2) &&
    (!counts || Number(threshold) >= 1);

  return (
    <Modal open onClose={onClose} title={tr("New badge")}>
      <Field label={tr("Name in English")} maxLength={60} value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
      <Field label={tr("Name in Arabic")} dir="rtl" maxLength={60} value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
      <Field label={tr("Description in English")} maxLength={200} value={descriptionEn} onChange={(event) => setDescriptionEn(event.target.value)} />
      <Field label={tr("Description in Arabic")} dir="rtl" maxLength={200} value={descriptionAr} onChange={(event) => setDescriptionAr(event.target.value)} />
      <div role="radiogroup" aria-label={tr("Icon")} className="flex flex-wrap gap-2">
        {BADGE_ICONS.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={icon === name}
            aria-label={name}
            onClick={() => setIcon(name)}
            className={cn("rounded-full border-2", icon === name ? "border-primary" : "border-transparent")}
          >
            <GameBadgeIcon icon={name} earned={icon === name} />
          </button>
        ))}
      </div>
      <SelectInput<BadgeRule>
        label={tr("How it is earned")}
        options={RULES.map((value) => ({ value, label: tr(BADGE_RULE_LABEL[value]) }))}
        value={rule}
        onChange={setRule}
      />
      {counts ? (
        <Field
          label={tr("How many")}
          inputMode="numeric"
          value={threshold}
          onChange={(event) => setThreshold(event.target.value.replace(/\D/g, ""))}
        />
      ) : null}
      {create.error instanceof Error ? <p className="text-xs text-danger">{create.error.message}</p> : null}
      <Button
        disabled={!ready}
        loading={create.isPending}
        onClick={() =>
          create.mutate(
            {
              nameEn: nameEn.trim(),
              nameAr: nameAr.trim(),
              descriptionEn: descriptionEn.trim(),
              descriptionAr: descriptionAr.trim(),
              icon,
              rule,
              threshold: counts ? Number(threshold) : 1,
            },
            { onSuccess: onClose },
          )
        }
      >
        {tr("Create badge")}
      </Button>
    </Modal>
  );
}
