import { Trophy } from 'lucide-react';

import { Avatar, Card, cn } from '@/design-system';
import type { BoardRow } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { formatNumber } from './format';
import { LevelBadge } from './LevelBadge';

/** Ranked creators, with the viewer's own row marked and repeated below when it is off the list. */
export function Board<Row extends BoardRow>({
  rows,
  you,
  unit,
  note,
}: {
  rows: Row[];
  /** The viewer's place, also when it is outside the rows shown. */
  you?: { rank: number | null; score: number } | null;
  unit: 'xp' | 'views';
  /** A second line under a row, such as what it wins. */
  note?: (row: Row) => string | null;
}) {
  const score = (value: number) =>
    unit === 'xp'
      ? tr('{xp} XP', { xp: formatNumber(value) })
      : tr('{count} views', { count: formatNumber(value) });
  const offList = you?.rank && !rows.some((row) => row.isYou) ? you : null;
  return (
    <Card className="px-4 py-1">
      <ol className="divide-y divide-border">
        {rows.map((row) => {
          const extra = note?.(row);
          return (
            <li key={row.userId} className={cn('flex items-center gap-3 py-3', row.isYou && '-mx-4 bg-primary/10 px-4')}>
              <Place rank={row.rank} />
              <Avatar name={row.displayName} src={row.avatarUrl ?? undefined} size={36} />
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-2">
                  <span dir="auto" className="truncate text-[15px] font-medium text-text">
                    {row.isYou ? tr('You') : row.displayName}
                  </span>
                  <LevelBadge level={row.level} className="shrink-0 px-2 py-0.5 text-[11px]" />
                </p>
                <p className="truncate text-xs text-text-muted">{extra ?? <bdi>@{row.username}</bdi>}</p>
              </div>
              <span className="shrink-0 font-numeric text-sm text-text">{score(row.score)}</span>
            </li>
          );
        })}
        {offList ? (
          <li className="-mx-4 flex items-center gap-3 bg-primary/10 px-4 py-3">
            <Place rank={offList.rank as number} />
            <span className="flex-1 text-[15px] font-medium text-text">{tr('You')}</span>
            <span className="font-numeric text-sm text-text">{score(offList.score)}</span>
          </li>
        ) : null}
      </ol>
    </Card>
  );
}

function Place({ rank }: { rank: number }) {
  return (
    <span className="flex w-9 shrink-0 items-center justify-center gap-0.5 font-numeric text-sm text-text-muted">
      {rank <= 3 ? <Trophy className="size-3.5 text-green-text" aria-hidden /> : null}
      {formatNumber(rank)}
    </span>
  );
}
