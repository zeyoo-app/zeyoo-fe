import type { Challenge, ChallengeRow } from '@/shared/api';
import { tr } from '@/shared/i18n';
import { formatMoney } from '@/shared/money/money';

import { Board } from './Board';
import { formatNumber } from './format';

/** The challenge's ranking: live while it runs, then final with what each winner got. */
export function ChallengeBoard({ challenge }: { challenge: Challenge }) {
  if (challenge.rows.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        {challenge.status === 'LIVE'
          ? tr('No one has placed yet. The board updates every hour.')
          : tr('No one placed in this challenge.')}
      </p>
    );
  }
  const money = (minorUnits: number) => formatMoney({ minorUnits, currency: challenge.currencyCode });
  const note = (row: ChallengeRow): string | null => {
    if (challenge.status === 'COMPLETED') {
      if (!row.won) return null;
      return row.prizeMinor > 0 ? tr('Won {money}', { money: money(row.prizeMinor) }) : tr('Won');
    }
    const prize = challenge.prizesMinor[row.rank - 1];
    if (prize) return tr('Would win {money}', { money: money(prize) });
    return challenge.targetPosts
      ? tr('{done} of {goal} posts approved', {
          done: formatNumber(Math.min(row.approvedPosts, challenge.targetPosts)),
          goal: formatNumber(challenge.targetPosts),
        })
      : null;
  };
  return (
    <div className="flex flex-col gap-2">
      <Board
        rows={challenge.rows}
        you={challenge.you}
        unit={challenge.scope === 'CAMPAIGN' ? 'views' : 'xp'}
        note={note}
      />
      {challenge.status === 'LIVE' ? (
        <p className="text-xs text-text-tertiary">
          {tr('Updated every hour. A tie goes to whoever got there first.')}
        </p>
      ) : challenge.status === 'REVIEW' ? (
        <p className="text-xs text-text-tertiary">
          {tr('Results are frozen while Zeyoo checks the views. Prizes are paid after that.')}
        </p>
      ) : null}
    </div>
  );
}
