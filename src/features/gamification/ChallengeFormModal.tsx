'use client';

import { useState } from 'react';

import { Button, Field, Modal } from '@/design-system';
import type { Campaign, Challenge } from '@/shared/api';
import { tr } from '@/shared/i18n';
import { formatMoney } from '@/shared/money/money';

import { formatNumber } from './format';
import { useSetCampaignChallenge } from './hooks';
import { DEFAULT_SPLIT, MAX_PLACES, splitProblem, toBps, toPercents } from './prizeSplit';

const MINOR_UNITS_PER_MAJOR = 100;
const DEFAULT_MIN_VIEWS = 1_000;

/** Adds, changes or removes the prize challenge on a draft Cash campaign. */
export function ChallengeFormModal({
  campaign,
  challenge,
  onClose,
}: {
  campaign: Campaign;
  challenge: Challenge | null;
  onClose: () => void;
}) {
  const save = useSetCampaignChallenge(campaign.id);
  const [title, setTitle] = useState(challenge?.titleEn ?? '');
  const [pool, setPool] = useState(challenge ? String(challenge.prizePoolMinor / MINOR_UNITS_PER_MAJOR) : '');
  const [minViews, setMinViews] = useState(String(challenge?.minViews ?? DEFAULT_MIN_VIEWS));
  const [split, setSplit] = useState(challenge ? toPercents(challenge.prizeSplitBps) : DEFAULT_SPLIT);

  const poolMinor = Math.round(Number(pool) * MINOR_UNITS_PER_MAJOR);
  const views = Number(minViews);
  const problem = splitProblem(split);
  const ready = title.trim().length >= 3 && poolMinor >= MINOR_UNITS_PER_MAJOR && Number.isInteger(views) && views >= 1 && !problem;
  const prize = (percent: number) =>
    formatMoney({ minorUnits: Math.floor((poolMinor * percent) / 100), currency: campaign.budget.currency });

  return (
    <Modal open onClose={onClose} title={challenge ? tr('Change the challenge') : tr('Add a challenge')}>
      <p className="text-sm text-text-muted">
        {tr(
          'The creators with the most verified views on their approved posts share the prize. You pay it with the budget, and it comes back to your wallet if no one qualifies.',
        )}
      </p>
      <Field
        label={tr('Name')}
        placeholder={tr('Top 3 by views win a bonus')}
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Field
        label={tr('Prize pool ({currency})', { currency: campaign.budget.currency })}
        inputMode="decimal"
        placeholder="500"
        value={pool}
        onChange={(event) => setPool(event.target.value.replace(/[^\d.]/g, ''))}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] font-medium text-text-muted">{tr('How it is shared')}</legend>
        {split.map((percent, index) => (
          <div key={index} className="flex items-center gap-3 text-sm text-text">
            <span className="w-16 shrink-0">{tr('Place {rank}', { rank: formatNumber(index + 1) })}</span>
            <input
              type="number"
              min={1}
              max={100}
              aria-label={tr('Share for place {rank}, in percent', { rank: formatNumber(index + 1) })}
              value={Number.isNaN(percent) ? '' : percent}
              onChange={(event) =>
                setSplit(split.map((value, at) => (at === index ? event.target.valueAsNumber : value)))
              }
              className="h-10 w-20 rounded-xl border border-border bg-surface-raised px-3 text-text focus:border-primary focus:outline-none"
            />
            <span>%</span>
            {poolMinor > 0 && percent > 0 ? <span className="text-text-muted">{prize(percent)}</span> : null}
          </div>
        ))}
        <div className="flex gap-4 text-sm font-medium text-green-text">
          {split.length < MAX_PLACES ? (
            <button type="button" onClick={() => setSplit([...split, Number.NaN])}>
              {tr('Add a place')}
            </button>
          ) : null}
          {split.length > 1 ? (
            <button type="button" onClick={() => setSplit(split.slice(0, -1))}>
              {tr('Remove the last place')}
            </button>
          ) : null}
        </div>
        {problem ? <p className="text-xs text-danger">{tr(problem)}</p> : null}
      </fieldset>
      <Field
        label={tr('Verified views needed to place')}
        inputMode="numeric"
        value={minViews}
        onChange={(event) => setMinViews(event.target.value.replace(/\D/g, ''))}
      />
      <p className="text-xs text-text-muted">
        {tr('It runs until the campaign ends. Zeyoo then checks the results for 72 hours before paying the winners.')}
      </p>
      {save.error instanceof Error ? <p className="text-xs text-danger">{save.error.message}</p> : null}
      <Button
        disabled={!ready || save.isPending}
        loading={save.isPending && save.variables !== null}
        onClick={() =>
          save.mutate(
            { title: title.trim(), prizePoolAmount: poolMinor, prizeSplitBps: toBps(split), minViews: views },
            { onSuccess: onClose },
          )
        }
      >
        {tr('Save challenge')}
      </Button>
      {challenge ? (
        <Button
          variant="secondary"
          disabled={save.isPending}
          loading={save.isPending && save.variables === null}
          onClick={() => save.mutate(null, { onSuccess: onClose })}
        >
          {tr('Remove the challenge')}
        </Button>
      ) : null}
    </Modal>
  );
}
