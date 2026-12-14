'use client';

import Link from 'next/link';

import { Badge, Card } from '@/design-system';
import { tr } from '@/shared/i18n';

import { threadSummary } from './format';
import { useMyOffers, useSyncOutreachDelivery } from './hooks';

/** Offers from brands that still need the creator, on Discover. */
export function CreatorOffersSection() {
  useSyncOutreachDelivery(true);
  const offers = useMyOffers();
  const open = (offers.data ?? []).filter(
    (thread) => thread.allowedActions.length > 0 || (thread.agreedTerms && thread.status === 'PENDING'),
  );
  if (open.length === 0) return null;
  return (
    <section className="mb-6 flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">
        {tr('Offers from brands ({count})', { count: open.length })}
      </h2>
      {open.map((thread) => (
        <Link key={thread.invitationId} href={`/creator/offers/${thread.invitationId}`}>
          <Card className="flex items-center justify-between gap-3 p-4 hover:bg-surface-hover">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wide text-text-tertiary">{thread.organization.name}</p>
              <p className="truncate font-medium text-text">{thread.campaign.title}</p>
              <p className="text-sm text-text-muted">{threadSummary(thread, 'CREATOR')}</p>
            </div>
            <Badge tone={thread.agreedTerms ? 'success' : 'accent'}>
              {thread.agreedTerms ? tr('Agreed') : tr('Reply')}
            </Badge>
          </Card>
        </Link>
      ))}
    </section>
  );
}
