import type { Campaign, ClipTermsUpdate, Money, SocialPlatform } from '@/shared/api';
import { dayEnd, dayStart, pickedDay } from '@/shared/format/pickedDay';

/** The platforms whose views Zeyoo reads by itself, which Clipping campaigns run on. */
export const CLIP_PLATFORMS: SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'x'];
const DEFAULT_MIN_VIEWS = 5_000;
const MAX_MIN_VIEWS = 10_000_000;

/** What the brand fills in for a Clipping campaign, as typed. */
export interface ClipTermsDraft {
  minViews: string;
  /** Empty for no limit. */
  maxPerClip: string;
  requiredCaption: string;
  autoApprove: boolean;
  /** yyyy-mm-dd; empty dates follow the campaign's own. */
  postingOpens: string;
  postingCloses: string;
}

export const EMPTY_CLIP_TERMS: ClipTermsDraft = {
  minViews: String(DEFAULT_MIN_VIEWS),
  maxPerClip: '',
  requiredCaption: '',
  autoApprove: false,
  postingOpens: '',
  postingCloses: '',
};

/** A campaign's saved terms, ready to edit; null when it takes no clips. */
export function clipTermsDraft(campaign: Campaign): ClipTermsDraft | null {
  const terms = campaign.clipTerms;
  if (!terms) return null;
  return {
    minViews: String(terms.minViewsPerClip),
    maxPerClip: terms.maxPerClip ? String(terms.maxPerClip.minorUnits / 100) : '',
    requiredCaption: terms.requiredCaption ?? '',
    autoApprove: terms.autoApprove,
    postingOpens: pickedDay(terms.postingOpensAt),
    postingCloses: pickedDay(terms.postingClosesAt),
  };
}

export function maxPerClipMinor(draft: ClipTermsDraft): number {
  const amount = Number.parseFloat(draft.maxPerClip);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export type ClipTermsField = 'minViews' | 'maxPerClip' | 'posting';
export type ClipTermsProblems = Partial<Record<ClipTermsField, string>>;

/** The first problem with each field, against the rest of the campaign, in English. */
export function clipTermsProblems(
  draft: ClipTermsDraft,
  campaign: { budget: Money; maxPerCreator: Money; startDate: string; endDate: string },
): ClipTermsProblems {
  const problems: ClipTermsProblems = {};
  const views = Number(draft.minViews);
  if (!draft.minViews.trim() || !Number.isInteger(views) || views < 0 || views > MAX_MIN_VIEWS) {
    problems.minViews = 'Enter a whole number, zero or more.';
  }
  const perClip = maxPerClipMinor(draft);
  const perCreator = campaign.maxPerCreator.minorUnits;
  if (perClip > 0 && perCreator > 0 && perClip > perCreator) {
    problems.maxPerClip = "This can't be more than one clipper's limit.";
  } else if (perClip > 0 && perClip > campaign.budget.minorUnits) {
    problems.maxPerClip = "This can't be more than the budget.";
  }
  // yyyy-mm-dd compares in date order as text.
  const { postingOpens: opens, postingCloses: closes } = draft;
  const { startDate, endDate } = campaign;
  if (opens && closes && closes < opens) {
    problems.posting = 'Posting must close after it opens.';
  } else if (
    (opens && ((endDate && opens > endDate) || (startDate && opens < startDate))) ||
    (closes && ((endDate && closes > endDate) || (startDate && closes < startDate)))
  ) {
    problems.posting = 'Posting dates must be within the campaign.';
  }
  return problems;
}

/** The draft as the server takes it; an empty limit, caption or date is cleared. */
export function toClipTermsUpdate(draft: ClipTermsDraft, currency: string): ClipTermsUpdate {
  const perClip = maxPerClipMinor(draft);
  return {
    minViewsPerClip: Number(draft.minViews),
    maxPerClip: perClip > 0 ? { minorUnits: perClip, currency } : null,
    requiredCaption: draft.requiredCaption.trim() || null,
    autoApprove: draft.autoApprove,
    postingOpensAt: draft.postingOpens ? dayStart(draft.postingOpens) : null,
    postingClosesAt: draft.postingCloses ? dayEnd(draft.postingCloses) : null,
  };
}
