import { Badge } from '@/design-system';
import type { CreatorLevel } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { LEVEL_LABEL } from './format';

/** A creator's level. Starter is not shown: the badge is unlocked at Rising. */
export function LevelBadge({ level, className }: { level: CreatorLevel; className?: string }) {
  if (level === 'STARTER') return null;
  return (
    <Badge tone={level === 'ICON' ? 'success' : 'accent'} className={className}>
      {tr(LEVEL_LABEL[level])}
    </Badge>
  );
}
