import type { ApiScopeName, WebhookEventName } from '@/shared/api';
import { tr } from '@/shared/i18n';
import { dateLocale } from '@/shared/i18n/translate';

/** What each scope lets a key do, in the brand's words. */
export function scopeLabel(scope: ApiScopeName): { title: string; description: string } {
  switch (scope) {
    case 'campaigns:read':
      return { title: tr('Read campaigns'), description: tr('List and read your campaigns.') };
    case 'campaigns:write':
      return {
        title: tr('Create and edit drafts'),
        description: tr('Create draft campaigns and edit drafts. Publishing still needs funding in Zeyoo.'),
      };
    case 'submissions:read':
      return { title: tr('Read submissions'), description: tr('Submissions, posts and their views.') };
    case 'submissions:review':
      return { title: tr('Review submissions'), description: tr('Approve, reject or request changes.') };
    case 'analytics:read':
      return { title: tr('Read analytics'), description: tr('Campaign reports, spend and creator earnings.') };
    case 'creators:read':
      return { title: tr('Read creators'), description: tr('Search the creator directory: public profile fields only.') };
    case 'webhooks:manage':
      return { title: tr('Manage webhooks'), description: tr('Add and remove webhook endpoints.') };
  }
}

export const WEBHOOK_EVENTS: WebhookEventName[] = [
  'campaign.published',
  'campaign.closed',
  'submission.created',
  'submission.approved',
  'submission.rejected',
  'metrics.updated',
];

export function eventLabel(event: string): string {
  switch (event) {
    case 'campaign.published':
      return tr('Campaign published');
    case 'campaign.closed':
      return tr('Campaign closed');
    case 'submission.created':
      return tr('New submission');
    case 'submission.approved':
      return tr('Submission approved');
    case 'submission.rejected':
      return tr('Submission rejected');
    case 'metrics.updated':
      return tr('Views updated');
    case 'ping':
      return tr('Test event');
    default:
      return event;
  }
}

export function formatDateTime(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(dateLocale(), { dateStyle: 'medium', timeStyle: 'short' });
}
