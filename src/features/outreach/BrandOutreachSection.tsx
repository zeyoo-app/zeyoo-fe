'use client';

import { useState } from 'react';

import Link from 'next/link';

import { Badge, Button, Card } from '@/design-system';
import { tr, useI18n } from '@/shared/i18n';

import { dateTimeLabel, isWaitingForPublish, THREAD_STATUS_LABEL, threadSummary } from './format';
import { useCampaignOutreach, useSendFollowUp } from './hooks';

/** Creators invited to the campaign and where each negotiation stands. */
export function BrandOutreachSection({ campaignId }: { campaignId: string }) {
  const { locale } = useI18n();
  const threads = useCampaignOutreach(campaignId);
  const followUp = useSendFollowUp(campaignId);
  // Read once per mount; the list refetches after each follow-up.
  const [now] = useState(() => Date.now());
  const list = (threads.data ?? []).filter((thread) => thread.offers.length > 0);
  if (list.length === 0) return null;
  const waiting = list.filter(isWaitingForPublish).length;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-text">{tr('Offers to creators')}</h2>
      {waiting > 0 ? (
        <Card className="border-primary/40 bg-primary/5 p-4 text-sm text-text">
          {tr('Creators who agreed terms and are waiting: {count}. They can join once you publish this campaign.', {
            count: waiting,
          })}
        </Card>
      ) : null}
      {list.map((thread) => {
        const canFollowUp =
          thread.nextFollowUpAt !== null && new Date(thread.nextFollowUpAt).getTime() <= now;
        return (
          <Card key={thread.invitationId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium text-text">
                  {thread.creator.displayName || thread.creator.username || tr('Creator')}
                </p>
                <Badge tone={thread.agreedTerms ? 'success' : thread.status === 'PENDING' ? 'accent' : 'neutral'}>
                  {thread.agreedTerms ? tr('Agreed') : tr(THREAD_STATUS_LABEL[thread.status])}
                </Badge>
              </div>
              <p className="text-sm text-text-muted">{threadSummary(thread, 'BRAND')}</p>
              {thread.nextFollowUpAt && !canFollowUp ? (
                <p className="text-xs text-text-tertiary">
                  {tr('Next follow-up possible {date} ({sent} of 2 sent)', {
                    date: dateTimeLabel(thread.nextFollowUpAt, locale),
                    sent: thread.followUpsSent,
                  })}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-2">
              {canFollowUp ? (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  loading={followUp.isPending && followUp.variables === thread.invitationId}
                  disabled={followUp.isPending}
                  onClick={() => followUp.mutate(thread.invitationId)}
                >
                  {tr('Send follow-up')}
                </Button>
              ) : null}
              <Link
                className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-[13px] font-medium text-text hover:bg-surface-hover"
                href={`/brand/campaigns/${campaignId}/offers/${thread.invitationId}`}
              >
                {thread.allowedActions.length > 0 ? tr('Reply') : tr('View')}
              </Link>
            </div>
          </Card>
        );
      })}
      {followUp.error ? (
        <p className="text-xs text-danger">
          {followUp.error instanceof Error ? followUp.error.message : tr('Could not send the follow-up.')}
        </p>
      ) : null}
    </section>
  );
}
