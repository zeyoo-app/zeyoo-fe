import type { ReactNode } from 'react';
import { Check, Gift, Hourglass } from 'lucide-react';

import { cn } from '@/design-system';
import type { Money, StoreLocation } from '@/shared/api';
import { tr } from '@/shared/i18n';
import { formatMoney } from '@/shared/money/money';
import { dateLocale } from '@/shared/i18n';

/** "PERKS PLAN · $49 / month · Billed monthly" — a dark stage in both themes. */
export function PerksPlanCard({ price }: { price: Money }) {
  return (
    <div className="flex flex-col gap-2 rounded-[18px] bg-[#0B0D0C] p-5">
      <span className="self-start rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-on-primary">
        {tr('Perks plan')}
      </span>
      <p className="flex items-baseline gap-1.5">
        <span className="font-numeric text-[40px] font-semibold leading-tight tracking-tight text-white">
          {formatWholeMoney(price)}
        </span>
        <span className="text-[15px] text-[#A9AFB5]">{tr('/ month')}</span>
      </p>
      <p className="text-sm text-[#A9AFB5]">{tr('Billed monthly · Cancel anytime')}</p>
    </div>
  );
}

const PLAN_FEATURES: [string, string][] = [
  ['Unlimited perk campaigns', 'Publish as many campaigns as you want, every month.'],
  ['Reward with in-store perks', 'Offer discounts, free drinks or freebies instead of cash.'],
  ['No per-view costs', 'No budget to fund — your perks are the reward.'],
  ['Perk campaigns only', "Cash campaigns aren't part of the plan — Zeyoo takes 5% of each Cash campaign's budget."],
];

/** The four "What's included" lines of Zeyoo Perks. */
export function PerksPlanFeatures() {
  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="font-display text-lg font-semibold text-text">{tr("What's included")}</h2>
      {PLAN_FEATURES.map(([title, body]) => (
        <div key={title} className="flex gap-3">
          <span className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full bg-primary/15">
            <Check className="size-3 text-green-text" strokeWidth={3} aria-hidden />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-text">{tr(title)}</p>
            <p className="text-sm text-text-muted">{tr(body)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** A confirmation: a green tick, a title, a line of copy, optional content, then the actions. */
export function ResultPanel({
  title,
  body,
  children,
  actions,
}: {
  title: string;
  body: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3.5 py-8 text-center">
      <span className="mb-2 flex size-[76px] items-center justify-center rounded-full bg-primary">
        <Check className="size-9 text-white" strokeWidth={3} aria-hidden />
      </span>
      <h2 className="font-display text-2xl font-semibold text-text">{title}</h2>
      <p className="text-[15px] text-text-muted">{body}</p>
      {children}
      <div className="mt-2 flex w-full flex-col gap-3">{actions}</div>
    </div>
  );
}

/** The green "Gift · Free iced latte" pill on cards and campaign pages. */
export function PerkPill({ title, className }: { title: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[13px] font-medium text-on-primary',
        className,
      )}
    >
      <Gift className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
      <span className="truncate">{title}</span>
    </span>
  );
}

/** "⏳ 3 days left" — green while there is time, red when it is short. */
export function DaysLeftPill({ days, tone = 'accent' }: { days: number; tone?: 'accent' | 'danger' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
        tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-primary text-on-primary',
      )}
    >
      <Hourglass className="size-3" strokeWidth={2.5} aria-hidden />
      {daysLeftLabel(days)}
    </span>
  );
}

export function daysLeftLabel(days: number): string {
  return days === 1 ? tr('1 day left') : tr('{count} days left', { count: days });
}

/** A label/value line inside a summary card. */
export function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-text-muted">{label}</span>
      <span className="min-w-0 text-end text-text">{value}</span>
    </div>
  );
}

/** "Oct 31, 2026" in the page language. */
export function formatDay(iso: string, withYear = true): string {
  return new Date(iso).toLocaleDateString(dateLocale(), {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString(dateLocale(), { hour: 'numeric', minute: '2-digit' });
}

/** "$49" rather than "$49.00" for round prices. */
export function formatWholeMoney(money: Money): string {
  const formatted = formatMoney(money);
  return money.minorUnits % 100 === 0 ? formatted.replace(/[.,]00(?=\D*$)/, '') : formatted;
}

/** Google Maps directions to the store, in a new tab. */
export function directionsUrl(store: StoreLocation): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`;
}
