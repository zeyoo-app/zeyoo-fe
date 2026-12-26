'use client';

import { useState } from 'react';
import { Trophy } from 'lucide-react';

import type { Campaign } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { ChallengeFormModal } from './ChallengeFormModal';
import { challengePrize, localized } from './format';
import { useCampaignChallenge } from './hooks';

/** The last chance to add a prize challenge: once the campaign is paid for, it is fixed. */
export function ChallengeAddOn({ campaign }: { campaign: Campaign }) {
  const [editing, setEditing] = useState(false);
  const { data: challenge, isSuccess } = useCampaignChallenge(campaign.id, campaign.kind !== 'perk');
  if (!isSuccess) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-border p-4 text-start transition-colors hover:bg-surface-hover"
      >
        <Trophy className="size-5 shrink-0 text-green-text" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-text">
            {challenge ? localized(challenge.titleEn, challenge.titleAr) : tr('Add a challenge')}
          </span>
          <span className="block text-xs text-text-muted">
            {challenge
              ? challengePrize(challenge)
              : tr('Optional: a prize for the creators with the most verified views.')}
          </span>
        </span>
        <span className="shrink-0 text-sm font-medium text-green-text">{challenge ? tr('Change') : tr('Add')}</span>
      </button>
      {editing ? (
        <ChallengeFormModal campaign={campaign} challenge={challenge} onClose={() => setEditing(false)} />
      ) : null}
    </>
  );
}
