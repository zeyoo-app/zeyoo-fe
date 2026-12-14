import { tr } from '@/shared/i18n';
import type { RiskLevel, ViewExclusionReason, ViewRiskSignal } from '@/shared/api';

/** Why some views don't count toward pay, in the creator's words. */
export function exclusionLabel(reason: ViewExclusionReason): string {
  return reason === 'paid_views'
    ? tr('Paid or boosted views')
    : tr('Repeat views from the same accounts');
}

/** What each view-risk rule means, for the brand's warning. */
export function riskSignalLabel(signal: ViewRiskSignal): string {
  switch (signal) {
    case 'INTERACTIONS_EXCEED_VIEWS':
      return tr('More likes, comments and shares than views');
    case 'INTERACTIONS_WITHOUT_VIEWS':
      return tr('Interactions but no recorded views');
    case 'SPIKE':
      return tr('A sudden jump in views without matching likes or comments');
    case 'HOLLOW_ENGAGEMENT':
      return tr('Very few likes or comments for the views');
    case 'WRONG_AUDIENCE':
      return tr("Most views from outside the campaign's countries");
    case 'NO_WATCHING':
      return tr('Views lasting under 2 seconds on average');
  }
}

/**
 * The brand's warning for a risky creator: the score and what drove it. Falls back to the
 * level alone for servers that don't send a score.
 */
export function riskWarning(
  level: RiskLevel | undefined,
  score: number | undefined,
  signals: ViewRiskSignal[] | undefined,
): string | null {
  if (level !== 'medium' && level !== 'high') return null;
  const reasons = (signals ?? []).map(riskSignalLabel).join(' · ');
  const head =
    score === undefined
      ? tr('Views look unusual')
      : tr('View risk {score}/100', { score });
  const tail =
    level === 'high'
      ? tr('Earnings are paused while Zeyoo staff review it.')
      : tr('Check the posts before approving or paying more.');
  return reasons ? `${head}: ${reasons}. ${tail}` : `${head}. ${tail}`;
}

/**
 * Why Zeyoo opened a review on its own, from the rules behind it, in the reader's
 * language. Null when there are no rules to name.
 */
export function automaticReviewReason(signals: ViewRiskSignal[] | undefined): string | null {
  if (!signals || signals.length === 0) return null;
  return tr('Why Zeyoo flagged it: {reasons}.', {
    reasons: signals.map(riskSignalLabel).join(' · '),
  });
}
