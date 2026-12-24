'use client';

import Link from 'next/link';

import { tr } from '@/shared/i18n';

import { CreatorOfferCard } from './CreatorOfferCard';
import { isOpenOffer } from './format';
import { useMyOffers, useSyncOutreachDelivery } from './hooks';

/** Offers from brands that still need the creator, on Discover. */
export function CreatorOffersSection() {
  useSyncOutreachDelivery(true);
  const offers = useMyOffers();
  const open = (offers.data ?? []).filter(
    (thread) => isOpenOffer(thread) && (thread.allowedActions.length > 0 || thread.agreedTerms),
  );
  if (open.length === 0) return null;
  return (
    <section className="mb-6 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-text">
          {tr('Offers from brands ({count})', { count: open.length })}
        </h2>
        <Link href="/creator/offers" className="text-sm font-medium text-green-text hover:underline">
          {tr('See all')}
        </Link>
      </div>
      {open.map((thread) => (
        <CreatorOfferCard key={thread.invitationId} thread={thread} />
      ))}
    </section>
  );
}
