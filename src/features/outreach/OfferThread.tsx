'use client';

import { useState } from 'react';

import { Badge, Button, Card, Field } from '@/design-system';
import type { OfferAction, OutreachMessage, OutreachThread } from '@/shared/api';
import { tr, useI18n } from '@/shared/i18n';

import { dateTimeLabel, OFFER_STATUS_LABEL, rateLabel, termsLabel } from './format';

interface OfferThreadProps {
  thread: OutreachThread;
  viewer: 'BRAND' | 'CREATOR' | 'STAFF';
  /** Shown under each message the creator received (Mute / Stop). */
  messageActions?: (message: OutreachMessage) => React.ReactNode;
  /** Shows both languages, for staff. */
  bilingual?: boolean;
}

const SENDER_LABEL = { BRAND: 'Brand', CREATOR: 'Creator' } as const;

/** Every message and offer in one negotiation, oldest first, plus the agreed terms. */
export function OfferThread({ thread, viewer, messageActions, bilingual }: OfferThreadProps) {
  const { locale } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      {thread.agreedTerms ? (
        <Card className="border-primary/40 bg-primary/5">
          <p className="text-xs uppercase tracking-wide text-green-text">{tr('Agreed terms')}</p>
          <p className="mt-1 font-medium text-text">
            {termsLabel(thread.campaign, thread.agreedTerms)}
          </p>
          <p className="text-xs text-text-muted">
            {tr('These are the creator’s own terms on this campaign. Earnings use them, within the budget and the per-creator limit.')}
          </p>
        </Card>
      ) : null}

      <ol className="flex flex-col gap-3" aria-label={tr('Messages')}>
        {thread.messages.map((message) => {
          const mine =
            (viewer === 'BRAND' && message.senderParty === 'BRAND') ||
            (viewer === 'CREATOR' && message.senderParty === 'CREATOR');
          return (
            <li key={message.id}>
              <Card className={mine ? 'ms-8 bg-surface-raised' : 'me-8'}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-text-tertiary">
                  <span>
                    {message.senderParty ? tr(SENDER_LABEL[message.senderParty]) : tr('Zeyoo')}
                  </span>
                  <time dateTime={message.createdAt}>{dateTimeLabel(message.createdAt, locale)}</time>
                </div>
                {bilingual ? (
                  <>
                    <p className="text-sm text-text">{message.bodyEn}</p>
                    <p className="mt-2 text-sm text-text" dir="rtl" lang="ar">
                      {message.bodyAr}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-text" dir="auto">
                    {locale === 'ar' ? message.bodyAr : message.bodyEn}
                  </p>
                )}
                {messageActions ? <div className="mt-3">{messageActions(message)}</div> : null}
              </Card>
            </li>
          );
        })}
      </ol>

      <section aria-label={tr('Offers')}>
        <h2 className="mb-2 text-sm font-semibold text-text">{tr('Offer history')}</h2>
        <ul className="flex flex-col gap-2">
          {thread.offers.map((offer) => (
            <li key={offer.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-text">
                {tr('Round {round} · {party}', {
                  round: offer.round,
                  party: tr(SENDER_LABEL[offer.proposedBy]),
                })}
                {': '}
                {termsLabel(thread.campaign, offer)}
              </span>
              <Badge tone={offer.status === 'ACCEPTED' ? 'success' : offer.status === 'PENDING' ? 'accent' : 'neutral'}>
                {tr(OFFER_STATUS_LABEL[offer.status])}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

interface RespondPanelProps {
  thread: OutreachThread;
  /** Whether a counter may raise the rate above the standard reward (server decides). */
  pending: boolean;
  error: string | null;
  onRespond: (input: { action: OfferAction; rewardAmount?: number; postCount?: number }) => void;
}

/** Accept, decline, or counter the offer waiting for this side's answer. */
export function RespondPanel({ thread, pending, error, onRespond }: RespondPanelProps) {
  const { locale } = useI18n();
  const offer = thread.currentOffer;
  const [countering, setCountering] = useState(false);
  const isCash = thread.campaign.kind === 'CASH' && offer?.rewardAmount !== null;
  const [rate, setRate] = useState(
    offer?.rewardAmount != null ? (offer.rewardAmount / 100).toFixed(2) : '',
  );
  const [posts, setPosts] = useState(String(offer?.postCount ?? 1));
  if (!offer || thread.allowedActions.length === 0) return null;

  const submitCounter = () => {
    const rewardAmount = isCash ? Math.round(Number(rate) * 100) : undefined;
    onRespond({ action: 'COUNTER', rewardAmount, postCount: Number(posts) });
  };

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-medium text-text">
          {tr('Offer: {terms}', { terms: termsLabel(thread.campaign, offer) })}
        </p>
        <p className="text-xs text-text-muted">
          {tr('Answer by {date}. Standard reward: {rate}.', {
            date: dateTimeLabel(offer.expiresAt, locale),
            rate: rateLabel(thread.campaign, thread.campaign.rewardAmount),
          })}
        </p>
      </div>
      {countering ? (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            {isCash ? (
              <Field
                label={
                  thread.campaign.rewardType === 'PER_VIEW'
                    ? tr('Rate per 1,000 views ({currency})', { currency: thread.campaign.currencyCode })
                    : tr('Rate per post ({currency})', { currency: thread.campaign.currencyCode })
                }
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
            ) : null}
            <Field
              label={tr('Number of posts')}
              type="number"
              min={1}
              max={50}
              value={posts}
              onChange={(event) => setPosts(event.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" fullWidth={false} loading={pending} onClick={submitCounter}>
              {tr('Send counter-offer')}
            </Button>
            <Button size="sm" variant="ghost" fullWidth={false} onClick={() => setCountering(false)}>
              {tr('Cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {thread.allowedActions.includes('ACCEPT') ? (
            <Button size="sm" fullWidth={false} loading={pending} onClick={() => onRespond({ action: 'ACCEPT' })}>
              {tr('Accept')}
            </Button>
          ) : null}
          {thread.allowedActions.includes('COUNTER') ? (
            <Button size="sm" variant="secondary" fullWidth={false} disabled={pending} onClick={() => setCountering(true)}>
              {tr('Counter-offer')}
            </Button>
          ) : null}
          {thread.allowedActions.includes('DECLINE') ? (
            <Button size="sm" variant="ghost" fullWidth={false} disabled={pending} onClick={() => onRespond({ action: 'DECLINE' })}>
              {tr('Decline')}
            </Button>
          ) : null}
        </div>
      )}
      {!thread.allowedActions.includes('COUNTER') && thread.allowedActions.length > 0 ? (
        <p className="text-xs text-text-muted">{tr('This is the last round: accept or decline.')}</p>
      ) : null}
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </Card>
  );
}
