'use client';

import { Textarea } from '@/design-system';
import { BRAND_NOTE_MAX_LENGTH } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { useOutreachQuota } from './hooks';

/**
 * The brand's free-text note in the invitation template ({brand_note}). The server
 * blocks phone numbers, email addresses and links outside Zeyoo.
 */
export function BrandNoteField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const quota = useOutreachQuota();
  return (
    <div className="flex flex-col gap-1">
      <Textarea
        label={tr('Note to the creator (optional)')}
        maxLength={BRAND_NOTE_MAX_LENGTH}
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="flex justify-between gap-2 text-xs text-text-muted">
        <span>{tr('No phone numbers, emails or outside links. Keep the deal on Zeyoo.')}</span>
        <span>
          {value.length}/{BRAND_NOTE_MAX_LENGTH}
        </span>
      </div>
      {quota.data ? (
        <p className="text-xs text-text-muted">
          {tr('{remaining} of {limit} new invitations left today.', {
            remaining: quota.data.remaining,
            limit: quota.data.limit,
          })}
        </p>
      ) : null}
    </div>
  );
}
