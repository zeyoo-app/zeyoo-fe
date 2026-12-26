'use client';

import { useState } from 'react';

import { Button, SectionHeader } from '@/design-system';
import type { Campaign } from '@/shared/api';
import { tr } from '@/shared/i18n';

import { ChallengeBoard } from './ChallengeBoard';
import { ChallengeCard } from './ChallengeCard';
import { ChallengeFormModal } from './ChallengeFormModal';
import { useCampaignChallenge } from './hooks';

/** The challenge on a campaign's page, with its live board. Shows nothing without one. */
export function CampaignChallengeSection({ campaign }: { campaign: Campaign }) {
  const { data: challenge } = useCampaignChallenge(campaign.id, campaign.kind !== 'perk');
  if (!challenge) return null;
  return (
    <section className="mt-8">
      <SectionHeader title={tr('Challenge')} />
      <div className="flex flex-col gap-3">
        <ChallengeCard challenge={challenge} />
        {challenge.status === 'DRAFT' || challenge.status === 'CANCELLED' ? null : (
          <ChallengeBoard challenge={challenge} />
        )}
      </div>
    </section>
  );
}

/** Brand side: the same section, plus adding or changing the challenge while it is a draft. */
export function BrandChallengeSection({ campaign }: { campaign: Campaign }) {
  const [editing, setEditing] = useState(false);
  const { data: challenge, isSuccess } = useCampaignChallenge(campaign.id, campaign.kind !== 'perk');
  const canChange = campaign.kind !== 'perk' && campaign.status === 'draft' && isSuccess;
  return (
    <>
      <CampaignChallengeSection campaign={campaign} />
      {canChange ? (
        <div className={challenge ? 'mt-3' : 'mt-8'}>
          {challenge ? null : (
            <>
              <SectionHeader title={tr('Challenge')} />
              <p className="mb-3 text-sm text-text-muted">
                {tr('Offer a prize to the creators whose posts get the most verified views.')}
              </p>
            </>
          )}
          <Button size="sm" variant="secondary" fullWidth={false} onClick={() => setEditing(true)}>
            {challenge ? tr('Change the challenge') : tr('Add a challenge')}
          </Button>
        </div>
      ) : null}
      {editing ? (
        <ChallengeFormModal campaign={campaign} challenge={challenge ?? null} onClose={() => setEditing(false)} />
      ) : null}
    </>
  );
}
