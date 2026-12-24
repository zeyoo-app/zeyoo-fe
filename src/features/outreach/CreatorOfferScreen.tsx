'use client';

import { useState } from 'react';

import { AsyncContent, Button, Card, PageHeader, useConfirm } from '@/design-system';
import type { OutreachMessage } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { isOpenOffer, isWaitingForPublish, threadSummary } from './format';
import {
  useMuteBrand,
  useMyOffer,
  useRespondToOffer,
  useSyncOutreachDelivery,
  useUpdateOutreachSettings,
} from './hooks';
import { OfferThread, RespondPanel } from './OfferThread';

/** One brand's offer to the creator: the messages, the negotiation, and the controls. */
export function CreatorOfferScreen({ invitationId }: { invitationId: string }) {
  useSyncOutreachDelivery(true);
  const query = useMyOffer(invitationId);
  const respond = useRespondToOffer();
  const mute = useMuteBrand();
  const settings = useUpdateOutreachSettings();
  const confirm = useConfirm();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(thread) => {
        const controls = (message: OutreachMessage) =>
          message.senderParty === 'BRAND' || message.senderParty === null ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                fullWidth={false}
                disabled={mute.isPending}
                onClick={() =>
                  mute.mutate(
                    { organizationId: thread.organization.id, mute: true },
                    {
                      onSuccess: () =>
                        setNotice(tr('{brand} is muted. You can unmute it in Settings.', { brand: thread.organization.name })),
                    },
                  )
                }
              >
                {tr('Mute this brand')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                fullWidth={false}
                disabled={settings.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: tr('Stop all brand offers?'),
                    message: tr('Brands won’t be able to send you new offers. You can turn them back on in Settings.'),
                    confirmLabel: tr('Stop offers'),
                  });
                  if (!ok) return;
                  settings.mutate(
                    { receiveBrandOffers: false },
                    { onSuccess: () => setNotice(tr('Brand offers are off. Turn them back on in Settings.')) },
                  );
                }}
              >
                {tr('Stop all brand offers')}
              </Button>
            </div>
          ) : null;

        return (
          <div className="flex max-w-2xl flex-col gap-4">
            <PageHeader title={thread.campaign.title} subtitle={`${thread.organization.name} · ${threadSummary(thread, 'CREATOR')}`} />
            {notice ? <Card className="text-sm text-text">{notice}</Card> : null}
            <RespondPanel
              thread={thread}
              pending={respond.isPending}
              error={respond.error instanceof Error ? respond.error.message : null}
              onRespond={(input) =>
                respond.mutate({ invitationId, offerId: thread.currentOffer!.id, ...input })
              }
            />
            {isWaitingForPublish(thread) ? (
              <Card className="text-sm text-text">
                {tr('You agreed terms. {brand} hasn’t published this campaign yet. We’ll let you know when you can join.', {
                  brand: thread.organization.name,
                })}
              </Card>
            ) : thread.agreedTerms && isOpenOffer(thread) ? (
              <Card className="flex items-center justify-between gap-3">
                <p className="text-sm text-text">{tr('You agreed terms. Join the campaign to start posting.')}</p>
                <Button size="sm" fullWidth={false} href={`/creator/campaigns/${thread.campaign.id}`}>
                  {tr('Open campaign')}
                </Button>
              </Card>
            ) : null}
            <OfferThread thread={thread} viewer="CREATOR" messageActions={controls} />
          </div>
        );
      }}
    </AsyncContent>
  );
}
