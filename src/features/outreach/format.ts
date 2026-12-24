import type { OutreachOffer, OutreachThread } from '@/shared/api';
import { formatMoney } from '@/shared/money/money';
import { tr } from '@/shared/i18n';

type Campaign = OutreachThread['campaign'];

/** "USD 45.00 per post" / "USD 5.00 per 1,000 views" / "Campaign perk". */
export function rateLabel(campaign: Campaign, rewardAmount: number | null): string {
  if (rewardAmount === null || campaign.rewardType === null) return tr('Campaign perk');
  const money = formatMoney({ minorUnits: rewardAmount, currency: campaign.currencyCode });
  return campaign.rewardType === 'PER_VIEW'
    ? tr('{money} per 1,000 views', { money })
    : tr('{money} per post', { money });
}

/** "3 posts at USD 45.00 per post". */
export function termsLabel(
  campaign: Campaign,
  terms: Pick<OutreachOffer, 'rewardAmount' | 'postCount'>,
): string {
  const posts =
    terms.postCount === 1 ? tr('1 post') : tr('{count} posts', { count: terms.postCount });
  return tr('{posts} at {rate}', { posts, rate: rateLabel(campaign, terms.rewardAmount) });
}

export function dateTimeLabel(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-u-nu-latn' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export const THREAD_STATUS_LABEL: Record<OutreachThread['status'], string> = {
  PENDING: 'Open',
  ACCEPTED: 'Joined',
  DECLINED: 'Declined',
  REVOKED: 'Closed by brand',
  EXPIRED: 'Expired',
};

export const OFFER_STATUS_LABEL: Record<OutreachOffer['status'], string> = {
  PENDING: 'Waiting for an answer',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  COUNTERED: 'Countered',
  EXPIRED: 'Expired',
};

/** A short line on where the negotiation stands, for lists. */
export function threadSummary(thread: OutreachThread, viewer: 'BRAND' | 'CREATOR'): string {
  if (thread.agreedTerms) {
    return tr('Agreed: {terms}', { terms: termsLabel(thread.campaign, thread.agreedTerms) });
  }
  const offer = thread.currentOffer;
  if (!offer) return tr(THREAD_STATUS_LABEL[thread.status]);
  const theirs = offer.proposedBy !== viewer;
  return theirs
    ? tr('Your answer is needed: {terms}', { terms: termsLabel(thread.campaign, offer) })
    : tr('Waiting for their answer: {terms}', { terms: termsLabel(thread.campaign, offer) });
}

/** Open while the creator can still act: answer, wait for an answer, or join on agreed terms. */
export function isOpenOffer(thread: OutreachThread): boolean {
  return thread.status === 'PENDING' && thread.campaign.status !== 'CLOSED';
}

/** Agreed, but the creator can't join until the brand publishes the campaign. */
export function isWaitingForPublish(thread: OutreachThread): boolean {
  return thread.agreedTerms !== null && thread.status === 'PENDING' && thread.campaign.status === 'DRAFT';
}
