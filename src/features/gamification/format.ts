import type {
  BadgeRule,
  Challenge,
  ChallengeStatus,
  ChallengeSummary,
  CreatorLevel,
  XpSource,
} from '@/shared/api';
import { dateLocale, getTranslationLocale, tr } from '@/shared/i18n';
import { formatMoney } from '@/shared/money/money';

export const LEVEL_LABEL: Record<CreatorLevel, string> = {
  STARTER: 'Starter',
  RISING: 'Rising',
  PRO: 'Pro',
  ELITE: 'Elite',
  ICON: 'Icon',
};

export const LEVEL_UNLOCKS: Record<CreatorLevel, string> = {
  STARTER: 'Get your first post approved to start earning XP.',
  RISING: 'Brands see your level badge on your profile.',
  PRO: 'You rank higher when brands look for creators.',
  ELITE: 'You see private campaigns you are invited to 24 hours before others.',
  ICON: 'You are featured in brand search and invited to the Zeyoo creator programme.',
};

export const XP_LABEL: Record<XpSource, string> = {
  SUBMISSION_APPROVED: 'Post approved',
  CLEAN_APPROVAL: 'Approved with no changes',
  VERIFIED_VIEWS: '1,000 verified views',
  VOUCHER_REDEEMED: 'Perk used in store',
  IDENTITY_VERIFIED: 'Identity verified',
  SOCIAL_CONNECTED: 'Social account connected',
  WEEKLY_STREAK: 'Weekly streak',
  CHALLENGE_PRIZE: 'Challenge prize',
  REVERSAL: 'Taken back after a review',
};

export const CHALLENGE_STATUS_LABEL: Record<ChallengeStatus, string> = {
  DRAFT: 'Draft',
  LIVE: 'Live',
  REVIEW: 'Checking results',
  COMPLETED: 'Finished',
  CANCELLED: 'Cancelled',
};

export const BADGE_RULE_LABEL: Record<BadgeRule, string> = {
  APPROVED_POSTS: 'Approved posts',
  VERIFIED_VIEWS: 'Verified views',
  CLEAN_APPROVALS_IN_A_ROW: 'Approvals in a row with no changes',
  VOUCHERS_REDEEMED: 'Perks used in store',
  IDENTITY_VERIFIED: 'Identity verified',
  MANUAL: 'Given by staff or won in a challenge',
};

/** The Arabic text when the reader uses Arabic and there is one. */
export function localized(en: string, ar: string | null | undefined): string {
  return getTranslationLocale() === 'ar' && ar ? ar : en;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(dateLocale()).format(value);
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', timeZone: 'Asia/Riyadh' }).format(
    new Date(iso),
  );
}

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(dateLocale(), { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "20 Dec to 26 Dec": the end is exclusive, so the last day shown is the one before it. */
export function periodLabel(start: string, end: string): string {
  const lastDay = new Date(new Date(end).getTime() - 1).toISOString();
  return tr('{start} to {end}', { start: formatDay(start), end: formatDay(lastDay) });
}

/** What the challenge asks for, in one line. */
export function challengeGoal(challenge: ChallengeSummary): string {
  if (challenge.scope === 'CAMPAIGN') {
    return tr('Most verified views on approved posts in this campaign wins. You need at least {views} to place.', {
      views: formatNumber(challenge.minViews),
    });
  }
  if (challenge.targetPosts) {
    return challenge.targetPosts === 1
      ? tr('Get 1 post approved to win.')
      : tr('Get {count} posts approved to win.', { count: formatNumber(challenge.targetPosts) });
  }
  return tr('Most XP earned during the challenge wins.');
}

/** "$300.00 · 500 XP · December star badge". */
export function challengePrize(challenge: ChallengeSummary): string {
  return [
    challenge.prizePoolMinor > 0
      ? formatMoney({ minorUnits: challenge.prizePoolMinor, currency: challenge.currencyCode })
      : null,
    challenge.prizeXp > 0 ? tr('{xp} XP', { xp: formatNumber(challenge.prizeXp) }) : null,
    challenge.badge
      ? tr('{name} badge', { name: localized(challenge.badge.nameEn, challenge.badge.nameAr) })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** When it ends, or where the results stand. */
export function challengeTiming(challenge: ChallengeSummary, now = Date.now()): string {
  switch (challenge.status) {
    case 'LIVE':
      return new Date(challenge.startsAt).getTime() > now
        ? tr('Starts {date}', { date: formatDay(challenge.startsAt) })
        : tr('Ends {date}', { date: formatDay(challenge.endsAt) });
    case 'REVIEW':
      return challenge.reviewEndsAt
        ? tr('Results are being checked until {date}', { date: formatDay(challenge.reviewEndsAt) })
        : tr('Checking results');
    case 'COMPLETED':
      return tr('Ended {date}', { date: formatDay(challenge.endsAt) });
    default:
      return tr(CHALLENGE_STATUS_LABEL[challenge.status]);
  }
}

/** The viewer's own standing in one sentence; null when there is nothing to say. */
export function yourStanding(challenge: Challenge): string | null {
  const you = challenge.you;
  if (!you) return null;
  if (you.won) return tr('You won!');
  if (you.hidden) return tr('You are off the board while Zeyoo reviews your views.');
  if (challenge.scope === 'PLATFORM' && challenge.targetPosts) {
    return tr('{done} of {goal} posts approved', {
      done: formatNumber(Math.min(you.approvedPosts, challenge.targetPosts)),
      goal: formatNumber(challenge.targetPosts),
    });
  }
  if (you.rank) return tr('You are number {rank}', { rank: formatNumber(you.rank) });
  if (challenge.scope === 'CAMPAIGN') {
    return tr('{views} more verified views to place', {
      views: formatNumber(Math.max(0, challenge.minViews - you.score)),
    });
  }
  return null;
}
