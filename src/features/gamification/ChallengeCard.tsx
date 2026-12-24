import Link from 'next/link';

import { Badge, Card } from '@/design-system';
import type { Challenge } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { CHALLENGE_STATUS_LABEL, challengeGoal, challengePrize, challengeTiming, localized, yourStanding } from './format';

/** What a challenge asks, what it pays, and where the viewer stands. */
export function ChallengeCard({ challenge, href }: { challenge: Challenge; href?: string }) {
  const standing = yourStanding(challenge);
  const description = localized(challenge.descriptionEn, challenge.descriptionAr);
  const card = (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-text">
          {localized(challenge.titleEn, challenge.titleAr)}
        </h3>
        <Badge tone={challenge.status === 'LIVE' ? 'success' : 'neutral'} className="shrink-0">
          {tr(CHALLENGE_STATUS_LABEL[challenge.status])}
        </Badge>
      </div>
      {description ? <p className="text-sm text-text">{description}</p> : null}
      <p className="text-sm text-text-muted">{challengeGoal(challenge)}</p>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-text-tertiary">{tr('Prize')}</dt>
          <dd className="text-text">{challengePrize(challenge)}</dd>
        </div>
        <div>
          <dt className="text-text-tertiary">{tr('Timing')}</dt>
          <dd className="text-text">{challengeTiming(challenge)}</dd>
        </div>
      </dl>
      {standing ? <p className="text-sm font-medium text-green-text">{standing}</p> : null}
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl transition-opacity hover:opacity-80">
      {card}
    </Link>
  ) : (
    card
  );
}
