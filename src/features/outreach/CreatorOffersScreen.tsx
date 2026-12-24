'use client';

import { useState } from 'react';

import { AsyncContent, EmptyState, PageHeader, SegmentedToggle } from '@/design-system';
import { tr } from '@/shared/i18n';

import { CreatorOfferCard } from './CreatorOfferCard';
import { isOpenOffer } from './format';
import { useMyOffers, useSyncOutreachDelivery } from './hooks';

/** Every offer the creator has received: the open ones, and the ones that are over. */
export function CreatorOffersScreen() {
  useSyncOutreachDelivery(true);
  const offers = useMyOffers();
  const [tab, setTab] = useState<'open' | 'past'>('open');

  return (
    <>
      <PageHeader title={tr('Offers')} subtitle={tr('Campaign offers brands have sent you.')} />
      <div className="mb-5 md:w-64">
        <SegmentedToggle
          ariaLabel={tr('Offers')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'open', label: tr('Open') },
            { value: 'past', label: tr('Past') },
          ]}
        />
      </div>
      <AsyncContent isLoading={offers.isLoading} isError={offers.isError} data={offers.data}>
        {(threads) => {
          const shown = threads.filter((thread) => isOpenOffer(thread) === (tab === 'open'));
          if (shown.length === 0) {
            return (
              <EmptyState
                spacious
                icon="✉️"
                title={tab === 'open' ? tr('No open offers') : tr('No past offers')}
                description={
                  tab === 'open'
                    ? tr('When a brand invites you to a campaign, the offer shows up here.')
                    : tr('Offers you joined, declined or let expire show up here.')
                }
              />
            );
          }
          return (
            <div className="flex max-w-2xl flex-col gap-3">
              {shown.map((thread) => (
                <CreatorOfferCard key={thread.invitationId} thread={thread} />
              ))}
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
