"use client";

import { useState } from "react";
import Link from "next/link";
import { Banknote, ChevronRight, Gift, Plus, type LucideIcon } from "lucide-react";

import { Modal } from "@/design-system";
import { tr } from "@/shared/i18n";

/** "New campaign": Cash (paid per view from a budget) or Perk (an in-store perk). */
export function NewCampaignButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover"
      >
        <Plus className="size-4" /> {tr("New campaign")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={tr("New campaign")}>
        <p className="mb-4 text-sm text-text-muted">
          {tr("Pay creators per view, or reward them with something from your store.")}
        </p>
        <div className="flex flex-col gap-3">
          <ChoiceRow
            href="/brand/campaigns/new"
            icon={Banknote}
            title={tr("Cash campaign")}
            body={tr("Pay per 1,000 verified views from a budget. 5% Zeyoo fee.")}
          />
          <ChoiceRow
            href="/brand/campaigns/new/perk"
            icon={Gift}
            title={tr("Perk campaign")}
            body={tr("Creators visit and post; each gets a perk for their next visit. Zeyoo Perks plan.")}
          />
        </div>
      </Modal>
    </>
  );
}

function ChoiceRow({ href, icon: Icon, title, body }: { href: string; icon: LucideIcon; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:bg-surface-hover"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
        <Icon className="size-5 text-green-text" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">{title}</span>
        <span className="block text-sm text-text-muted">{body}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-text-muted rtl:-scale-x-100" aria-hidden />
    </Link>
  );
}
