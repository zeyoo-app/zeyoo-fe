/**
 * Money + metric formatting. All amounts are integer minor units + an ISO currency
 * code, exactly as the API returns them — the client never does earnings math
 * (IMPLEMENTATION_PLAN §6, contract §1.5). These functions only *format* server truth.
 */

import { dateLocale, getTranslationLocale, tr } from '@/shared/i18n/translate';

export interface Money {
  /** Smallest currency unit, e.g. cents. Always an integer. */
  minorUnits: number;
  /** ISO 4217 code, e.g. 'USD'. */
  currency: string;
}

const MINOR_UNITS_PER_MAJOR = 100;

/** "$37.20" — a currency amount, locale- and currency-aware. */
export function formatMoney(money: Money, locale?: string): string {
  const major = money.minorUnits / MINOR_UNITS_PER_MAJOR;
  const arabic = getTranslationLocale() === 'ar';
  const text = new Intl.NumberFormat(locale ?? (arabic ? 'en-US' : undefined), {
    style: 'currency',
    currency: money.currency,
  }).format(major);
  return arabic ? isolateLtr(text) : text;
}

/**
 * Arabic keeps amounts as designed ("$365.00"). Isolated, so the sign and the symbol stay
 * in front of the digits inside right-to-left text.
 */
export function isolateLtr(text: string): string {
  return `\u2066${text}\u2069`;
}

/** "2.4K", "285K", "1.2M" — a compact view/engagement count. */
export function formatCount(count: number, locale?: string): string {
  return new Intl.NumberFormat(locale ?? dateLocale(), {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count);
}

/** "$3.00 / 1K views" — a campaign's reward rate, expressed per 1,000 views. */
export function formatRatePerThousandViews(rate: Money, locale?: string): string {
  return tr('{money} / 1K views', { money: formatMoney(rate, locale) });
}

/** A campaign's reward in words: per 1,000 views, or a fixed amount per approved post. */
export function formatCampaignReward(
  campaign: { rewardType?: 'per_view' | 'per_item'; ratePerThousandViews: Money },
  locale?: string,
): string {
  return campaign.rewardType === 'per_item'
    ? tr('{money} / approved post', { money: formatMoney(campaign.ratePerThousandViews, locale) })
    : formatRatePerThousandViews(campaign.ratePerThousandViews, locale);
}
