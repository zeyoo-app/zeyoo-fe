'use client';

import { useState } from 'react';

import { AsyncContent, Button, PageHeader } from '@/design-system';
import { tr } from '@/shared/i18n';

import { threadSummary } from './format';
import { useBrandOutreachThread, useRespondAsBrand, useSendFollowUp } from './hooks';
import { OfferThread, RespondPanel } from './OfferThread';

/** One negotiation with a creator, from the brand's side. */
export function BrandOfferScreen({ campaignId, invitationId }: { campaignId: string; invitationId: string }) {
  const query = useBrandOutreachThread(campaignId, invitationId);
  const respond = useRespondAsBrand(campaignId);
  const followUp = useSendFollowUp(campaignId);
  // Read once per mount; the list refetches after each follow-up.
  const [now] = useState(() => Date.now());

  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(thread) => {
        const canFollowUp =
          thread.nextFollowUpAt !== null && new Date(thread.nextFollowUpAt).getTime() <= now;
        return (
          <div className="flex max-w-2xl flex-col gap-4">
            <PageHeader
              title={thread.creator.displayName || thread.creator.username || tr('Creator')}
              subtitle={`${thread.campaign.title} · ${threadSummary(thread, 'BRAND')}`}
            />
            <RespondPanel
              thread={thread}
              pending={respond.isPending}
              error={respond.error instanceof Error ? respond.error.message : null}
              onRespond={(input) => respond.mutate({ invitationId, offerId: thread.currentOffer!.id, ...input })}
            />
            {canFollowUp ? (
              <div>
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  loading={followUp.isPending}
                  onClick={() => followUp.mutate(invitationId)}
                >
                  {tr('Send follow-up ({sent} of 2 sent)', { sent: thread.followUpsSent })}
                </Button>
                {followUp.error instanceof Error ? (
                  <p className="mt-1 text-xs text-danger">{followUp.error.message}</p>
                ) : null}
              </div>
            ) : null}
            <OfferThread thread={thread} viewer="BRAND" />
          </div>
        );
      }}
    </AsyncContent>
  );
}
