import Link from 'next/link';

import { Badge, Card } from '@/design-system';
import type { OutreachThread } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { isOpenOffer, isWaitingForPublish, THREAD_STATUS_LABEL, threadSummary } from './format';

/** One brand's offer in a list, linking to the conversation. */
export function CreatorOfferCard({ thread }: { thread: OutreachThread }) {
  return (
    <Link href={`/creator/offers/${thread.invitationId}`}>
      <Card className="flex items-center justify-between gap-3 p-4 hover:bg-surface-hover">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-text-tertiary">{thread.organization.name}</p>
          <p className="truncate font-medium text-text">{thread.campaign.title}</p>
          <p className="text-sm text-text-muted">{threadSummary(thread, 'CREATOR')}</p>
          {isWaitingForPublish(thread) ? (
            <p className="text-xs text-text-tertiary">{tr('Waiting for the brand to publish')}</p>
          ) : null}
        </div>
        <OfferBadge thread={thread} />
      </Card>
    </Link>
  );
}

function OfferBadge({ thread }: { thread: OutreachThread }) {
  if (thread.status === 'PENDING' && !isOpenOffer(thread)) {
    return <Badge tone="neutral">{tr('Campaign closed')}</Badge>;
  }
  if (thread.status !== 'PENDING') {
    return (
      <Badge tone={thread.status === 'ACCEPTED' ? 'success' : 'neutral'}>
        {tr(THREAD_STATUS_LABEL[thread.status])}
      </Badge>
    );
  }
  if (thread.agreedTerms) return <Badge tone="success">{tr('Agreed')}</Badge>;
  return thread.allowedActions.length > 0 ? (
    <Badge tone="accent">{tr('Reply')}</Badge>
  ) : (
    <Badge tone="neutral">{tr('Waiting')}</Badge>
  );
}
