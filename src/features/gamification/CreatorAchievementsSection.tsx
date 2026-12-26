'use client';

import { tr } from '@/shared/i18n';

import { localized } from './format';
import { GameBadgeIcon } from './GameBadgeIcon';
import { useCreatorAchievements } from './hooks';
import { LevelBadge } from './LevelBadge';

/** A creator's level and badges on the profile a brand sees. Hidden until there is something. */
export function CreatorAchievementsSection({ creatorId }: { creatorId: string }) {
  const { data } = useCreatorAchievements(creatorId);
  if (!data || (data.level === 'STARTER' && data.badges.length === 0)) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{tr('Level and badges')}</p>
      <div>
        <LevelBadge level={data.level} />
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">
        {data.badges.map((badge) => (
          <li
            key={badge.id}
            className="flex items-center gap-2 text-sm text-text"
            title={localized(badge.descriptionEn, badge.descriptionAr)}
          >
            <GameBadgeIcon icon={badge.icon} size="sm" />
            {localized(badge.nameEn, badge.nameAr)}
          </li>
        ))}
      </ul>
    </div>
  );
}
