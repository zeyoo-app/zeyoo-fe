'use client';

import { AsyncContent, SectionHeader } from '@/design-system';
import { tr } from '@/shared/i18n';
import { BackButton } from '@/shared/nav/BackButton';

import { ChallengeBoard } from './ChallengeBoard';
import { ChallengeCard } from './ChallengeCard';
import { useChallenge } from './hooks';

export function ChallengeScreen({ challengeId }: { challengeId: string }) {
  const query = useChallenge(challengeId);
  return (
    <>
      <div className="mb-4">
        <BackButton />
      </div>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(challenge) => (
          <div className="flex flex-col gap-6">
            <ChallengeCard
              challenge={challenge}
              href={challenge.campaignId ? `/creator/campaigns/${challenge.campaignId}` : undefined}
            />
            <section>
              <SectionHeader title={tr('Leaderboard')} />
              <ChallengeBoard challenge={challenge} />
            </section>
          </div>
        )}
      </AsyncContent>
    </>
  );
}
