import Link from 'next/link';

import type { Campaign } from '@/shared/api';
import { Badge } from '@/design-system';
import { formatCampaignReward } from '@/shared/money/money';
import { platformsLabel } from '@/shared/format/platform';

import { CampaignCover } from './CampaignCover';
import { PerkPill } from '../perks/ui';
import { LocalOnlyBadge } from '../nearby/LocalOnlyBadge';
import { tr } from '@/shared/i18n';

/** A campaign summary card linking to its detail page for the given role. */
export function CampaignCard({
  campaign,
  href,
  distanceLabel,
  inArea,
}: {
  campaign: Campaign;
  href: string;
  /** Overrides the store distance, e.g. "about 3 km" in Nearby. */
  distanceLabel?: string;
  /** Local-only campaigns: whether the creator is in the area, when known. */
  inArea?: boolean | null;
}) {
  const distance =
    distanceLabel ??
    (campaign.distanceKm !== undefined
      ? tr('{distance} km away', { distance: campaign.distanceKm })
      : undefined);
  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-primary/40"
    >
      <CampaignCover platform={campaign.platform} imageUrl={campaign.coverImageUrl} className="h-36" />
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{platformsLabel(campaign.platforms)}</Badge>
          {campaign.perk ? (
            <PerkPill title={campaign.perk.title} />
          ) : (
            <Badge tone="success" className="font-numeric">
              {formatCampaignReward(campaign)}
            </Badge>
          )}
          {campaign.status === 'paused' ? <Badge tone="warning">{tr('Paused')}</Badge> : null}
          {campaign.localOnly ? <LocalOnlyBadge inArea={inArea} /> : null}
        </div>
        <h3 className="mt-3 font-display text-lg font-semibold text-text">{campaign.title}</h3>
        <p className="mt-0.5 text-sm text-text-muted">
          {campaign.brandName}
          {distance ? ` · ${distance}` : ''}
        </p>
      </div>
    </Link>
  );
}
