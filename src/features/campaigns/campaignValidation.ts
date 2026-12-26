import type { Money } from '@/shared/api';
import { tr } from '@/shared/i18n/translate';

/**
 * What each step of the create-campaign wizard needs before it can move on, with a
 * plain message per missing field. The limits mirror the API's, so a campaign that
 * passes here is not turned away at publish.
 */

export const TITLE_MIN = 3;
export const TITLE_MAX = 140;
export const BRIEF_MIN = 11;
export const BRIEF_MAX = 5000;
export const REFERENCES_MAX = 10;

export type BasicsField = 'category' | 'endDate' | 'title';
export type RewardsField = 'budget' | 'reward' | 'maxPerCreator' | 'platforms' | 'clipTerms';
export type RequirementsField = 'brief' | 'references';
export type CampaignField = BasicsField | RewardsField | RequirementsField;

/** Problems by field, in the order the fields appear on screen. */
export type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

export interface BasicsValues {
  hasCategory: boolean;
  startDate: Date | null;
  endDate: Date | null;
  title: string;
  now?: Date;
}

export function validateBasics(values: BasicsValues): FieldErrors<BasicsField> {
  const errors: FieldErrors<BasicsField> = {};
  if (!values.hasCategory) errors.category = tr("Choose a category.");
  if (!values.endDate) {
    errors.endDate = tr("Choose an end date.");
  } else if (values.endDate <= (values.startDate ?? values.now ?? new Date())) {
    errors.endDate = values.startDate
      ? tr("The end date must be after the start date.")
      : tr("The end date must be in the future.");
  }
  const title = values.title.trim();
  if (!title) errors.title = tr("Add a campaign title.");
  else if (title.length < TITLE_MIN) errors.title = tr("Use at least {titlemin} characters.", { titlemin: TITLE_MIN });
  else if (title.length > TITLE_MAX) errors.title = tr("Keep it to {titlemax} characters.", { titlemax: TITLE_MAX });
  return errors;
}

export interface RewardsValues {
  budget: Money;
  reward: Money;
  maxPerCreator: Money;
  platformCount: number;
  perItem: boolean;
  /** Something in a Clipping campaign's clip terms needs fixing; its own fields say what. */
  clipTermsProblem?: boolean;
}

export function validateRewards(values: RewardsValues): FieldErrors<RewardsField> {
  const errors: FieldErrors<RewardsField> = {};
  if (values.budget.minorUnits <= 0) errors.budget = tr("Enter a budget above zero.");
  if (values.reward.minorUnits <= 0) {
    errors.reward = values.perItem
      ? tr("Enter how much each approved post earns.")
      : tr("Enter how much creators earn per 1,000 views.");
  }
  if (values.maxPerCreator.minorUnits > values.budget.minorUnits) {
    errors.maxPerCreator = tr("This cannot be more than the total budget.");
  }
  if (values.platformCount === 0) errors.platforms = tr("Pick at least one platform.");
  if (values.clipTermsProblem) errors.clipTerms = tr("Check how clips earn.");
  return errors;
}

export interface RequirementsValues {
  brief: string;
  references: string;
}

export function validateRequirements(values: RequirementsValues): FieldErrors<RequirementsField> {
  const errors: FieldErrors<RequirementsField> = {};
  const brief = values.brief.trim();
  if (!brief) {
    errors.brief = tr("Add a brief so creators know what to make.");
  } else if (brief.length < BRIEF_MIN) {
    errors.brief = tr("Add a little more: at least {briefmin} characters ({count} so far).", { briefmin: BRIEF_MIN, count: brief.length });
  } else if (brief.length > BRIEF_MAX) {
    errors.brief = tr("Keep the brief to {briefmax} characters.", { briefmax: BRIEF_MAX.toLocaleString('en') });
  }
  const links = referenceLines(values.references);
  const invalid = links.filter((line) => !isWebLink(line));
  const [onlyInvalid] = invalid;
  if (onlyInvalid !== undefined) {
    errors.references =
      invalid.length === 1
        ? tr("“{onlyInvalid}” is not a full link. Links start with https://", { onlyInvalid: shorten(onlyInvalid) })
        : tr("{count} lines are not full links. Each link starts with https://", { count: invalid.length });
  } else if (links.length > REFERENCES_MAX) {
    errors.references = tr("Add up to {referencesmax} links.", { referencesmax: REFERENCES_MAX });
  }
  return errors;
}

/** The first field with a problem, in screen order, or null when the step is complete. */
export function firstInvalid<TField extends string>(errors: FieldErrors<TField>): TField | null {
  return (Object.keys(errors)[0] as TField | undefined) ?? null;
}

export function referenceLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function isWebLink(value: string): boolean {
  return /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]+/i.test(value);
}

function shorten(value: string): string {
  return value.length > 40 ? `${value.slice(0, 39)}…` : value;
}
