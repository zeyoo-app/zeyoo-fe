'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Flame } from 'lucide-react';

import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionHeader,
  SegmentedToggle,
  SelectInput,
} from '@/design-system';
import type { CreatorProgress, LeaderboardPeriod } from '@/shared/api';
import { tr } from '@/shared/i18n';
import { BackButton } from '@/shared/nav/BackButton';

import { useCampaignCategories } from '../campaigns/hooks';
import { Board } from './Board';
import { ChallengeCard } from './ChallengeCard';
import {
  LEVEL_LABEL,
  LEVEL_UNLOCKS,
  XP_LABEL,
  countryName,
  formatDay,
  formatNumber,
  localized,
  periodLabel,
} from './format';
import { GameBadgeIcon } from './GameBadgeIcon';
import { useChallenges, useLeaderboard, useMyProgress, useReplyToCreatorProgram } from './hooks';

const TABS = ['progress', 'leaderboard', 'challenges'] as const;
type Tab = (typeof TABS)[number];

const BOARD_COUNTRIES = ['SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO', 'EG'];

/** A creator's level, badges and points, the XP boards, and Zeyoo's challenges. */
export function ProgressScreen() {
  const router = useRouter();
  const requested = useSearchParams().get('tab');
  const tab: Tab = TABS.find((item) => item === requested) ?? 'progress';
  return (
    <>
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title={tr('Your progress')} />
      <SegmentedToggle<Tab>
        ariaLabel={tr('Your progress')}
        options={[
          { value: 'progress', label: 'Progress' },
          { value: 'leaderboard', label: 'Leaderboard' },
          { value: 'challenges', label: 'Challenges' },
        ]}
        value={tab}
        onChange={(value) => router.replace(`/creator/progress?tab=${value}`)}
      />
      <div className="mt-6">
        {tab === 'progress' ? <ProgressTab /> : tab === 'leaderboard' ? <LeaderboardTab /> : <ChallengesTab />}
      </div>
    </>
  );
}

function ProgressTab() {
  const query = useMyProgress();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(progress) => (
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <LevelCard progress={progress} />
            <ProgramCard progress={progress} />
          </div>
          <Badges progress={progress} />
          <Levels progress={progress} />
          <RecentPoints progress={progress} />
        </div>
      )}
    </AsyncContent>
  );
}

function LevelCard({ progress }: { progress: CreatorProgress }) {
  const next = progress.nextLevel;
  const from = progress.levels.find((item) => item.level === progress.level)?.xp ?? 0;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-text-muted">{tr('Level')}</p>
          <p className="font-display text-2xl font-semibold text-text">{tr(LEVEL_LABEL[progress.level])}</p>
        </div>
        <p className="font-numeric text-2xl text-green-text">
          {tr('{xp} XP', { xp: formatNumber(progress.xp) })}
        </p>
      </div>
      {next ? (
        <div className="flex flex-col gap-2">
          <ProgressBar value={(progress.xp - from) / (next.xp - from)} label={tr('Progress to the next level')} />
          <p className="text-sm text-text-muted">
            {tr('{xp} XP to {level}', { xp: formatNumber(next.xpToGo), level: tr(LEVEL_LABEL[next.level]) })}
          </p>
        </div>
      ) : (
        <p className="text-sm text-text-muted">{tr('You are at the highest level.')}</p>
      )}
      <p className="flex items-center gap-2 text-sm text-text">
        <Flame className="size-4 shrink-0 text-green-text" aria-hidden />
        {progress.streakWeeks === 0
          ? tr('Get a post approved this week to start a streak.')
          : progress.streakWeeks === 1
            ? tr('1-week streak. Get a post approved next week to keep it.')
            : tr('{count}-week streak', { count: formatNumber(progress.streakWeeks) })}
      </p>
    </Card>
  );
}

/** Icon creators only: the invitation to Zeyoo's creator programme. */
function ProgramCard({ progress }: { progress: CreatorProgress }) {
  const reply = useReplyToCreatorProgram();
  if (!progress.program.invitedAt) return null;
  const joined = progress.program.joinedAt !== null;
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-text">{tr('Zeyoo creator programme')}</h2>
        <p className="mt-1 text-sm text-text-muted">
          {joined
            ? tr('You are in. The Zeyoo team will be in touch.')
            : tr('You reached Icon, so you are invited to join.')}
        </p>
      </div>
      {reply.error instanceof Error ? <p className="text-xs text-danger">{reply.error.message}</p> : null}
      <Button
        size="sm"
        fullWidth={false}
        variant={joined ? 'secondary' : 'primary'}
        loading={reply.isPending}
        onClick={() => reply.mutate(!joined)}
      >
        {joined ? tr('Leave the programme') : tr('Join the programme')}
      </Button>
    </Card>
  );
}

function Badges({ progress }: { progress: CreatorProgress }) {
  return (
    <section>
      <SectionHeader title={tr('Badges')} />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {progress.badges.map((badge) => (
          <li key={badge.id}>
            <Card className="flex h-full items-center gap-3 p-4">
              <GameBadgeIcon icon={badge.icon} earned={badge.awardedAt !== null} />
              <div className="min-w-0">
                <p className="font-medium text-text">{localized(badge.nameEn, badge.nameAr)}</p>
                <p className="text-xs text-text-muted">{localized(badge.descriptionEn, badge.descriptionAr)}</p>
                <p className="mt-1 text-xs text-text-tertiary">
                  {badge.awardedAt ? tr('Earned {date}', { date: formatDay(badge.awardedAt) }) : tr('Not earned yet')}
                </p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Levels({ progress }: { progress: CreatorProgress }) {
  return (
    <section>
      <SectionHeader title={tr('Levels')} />
      <Card className="divide-y divide-border px-5 py-0">
        {progress.levels.map(({ level, xp }) => (
          <div key={level} className="flex items-start justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className={level === progress.level ? 'font-medium text-green-text' : 'font-medium text-text'}>
                {tr(LEVEL_LABEL[level])}
                {level === progress.level ? ` · ${tr('You are here')}` : ''}
              </p>
              <p className="text-xs text-text-muted">{tr(LEVEL_UNLOCKS[level])}</p>
            </div>
            <span className="shrink-0 font-numeric text-sm text-text-muted">
              {tr('{xp} XP', { xp: formatNumber(xp) })}
            </span>
          </div>
        ))}
      </Card>
      <p className="mt-2 text-xs text-text-tertiary">
        {tr('Levels never change what a campaign pays you or how you withdraw.')}
      </p>
    </section>
  );
}

function RecentPoints({ progress }: { progress: CreatorProgress }) {
  if (progress.recent.length === 0) return null;
  return (
    <section>
      <SectionHeader title={tr('Latest points')} />
      <Card className="divide-y divide-border px-5 py-0">
        {progress.recent.map((entry, index) => (
          <div key={`${entry.earnedAt}-${index}`} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-[15px] text-text">{tr(XP_LABEL[entry.source])}</p>
              <p className="truncate text-xs text-text-tertiary">
                {[entry.campaignTitle, formatDay(entry.earnedAt)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <span dir="ltr" className={entry.points < 0 ? 'font-numeric text-sm text-danger' : 'font-numeric text-sm text-green-text'}>
              {entry.points > 0 ? '+' : ''}
              {formatNumber(entry.points)}
            </span>
          </div>
        ))}
      </Card>
    </section>
  );
}

function LeaderboardTab() {
  const [period, setPeriod] = useState<LeaderboardPeriod>('WEEKLY');
  const [country, setCountry] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const categories = useCampaignCategories();
  const query = useLeaderboard({ period, country: country || undefined, categoryId: categoryId || undefined });
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SelectInput<LeaderboardPeriod>
          label={tr('Period')}
          options={[
            { value: 'WEEKLY', label: tr('This week') },
            { value: 'MONTHLY', label: tr('This month') },
          ]}
          value={period}
          onChange={setPeriod}
        />
        <SelectInput
          label={tr('Country')}
          options={[
            { value: '', label: tr('All countries') },
            ...BOARD_COUNTRIES.map((code) => ({ value: code, label: countryName(code) })),
          ]}
          value={country}
          onChange={setCountry}
        />
        <SelectInput
          label={tr('Category')}
          className="col-span-2 sm:col-span-1"
          options={[
            { value: '', label: tr('All categories') },
            ...(categories.data ?? []).map((category) => ({ value: category.id, label: tr(category.name) })),
          ]}
          value={categoryId}
          onChange={setCategoryId}
        />
      </div>
      <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
        {(board) => (
          <>
            <p className="text-sm text-text-muted">
              {periodLabel(board.periodStart, board.periodEnd)}
              {' · '}
              {tr('Updated every hour')}
            </p>
            {board.rows.length === 0 ? (
              <EmptyState
                title={tr('No one is on this board yet')}
                description={tr('Get a post approved to be the first.')}
              />
            ) : (
              <Board rows={board.rows} you={board.you} unit="xp" />
            )}
            {board.rows.length > 0 && !board.you ? (
              <p className="text-sm text-text-muted">{tr('You have no points on this board yet.')}</p>
            ) : null}
          </>
        )}
      </AsyncContent>
    </div>
  );
}

function ChallengesTab() {
  const query = useChallenges();
  return (
    <AsyncContent isLoading={query.isLoading} isError={query.isError} data={query.data}>
      {(challenges) =>
        challenges.length === 0 ? (
          <EmptyState
            title={tr('No challenges right now')}
            description={tr('Zeyoo runs challenges during the year. Brands also add them to their own campaigns.')}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {challenges.map((challenge) => (
              <ChallengeCard key={challenge.id} challenge={challenge} href={`/creator/challenges/${challenge.id}`} />
            ))}
          </div>
        )
      }
    </AsyncContent>
  );
}
