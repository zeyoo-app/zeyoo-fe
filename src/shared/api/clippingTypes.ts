import type { Money } from '../money/money';

/** What a Clipping campaign pays for and checks, beside its rate and budget. */
export interface ClipTerms {
  /** Counted views a clip needs before it earns. */
  minViewsPerClip: number;
  /** The most one clip can earn; missing for no limit. */
  maxPerClip?: Money;
  /** Words every clip's caption must contain, besides the hashtags and mentions. */
  requiredCaption?: string;
  /** Clips that pass every check are approved without the brand. */
  autoApprove: boolean;
  /** When clips may be posted; missing means the campaign's own dates. */
  postingOpensAt?: string;
  postingClosesAt?: string;
}

/** Changes to a campaign's clip terms; null clears a limit, a caption or a date. */
export interface ClipTermsUpdate {
  minViewsPerClip?: number;
  maxPerClip?: Money | null;
  requiredCaption?: string | null;
  autoApprove?: boolean;
  postingOpensAt?: string | null;
  postingClosesAt?: string | null;
}

export type SourceStatus = 'PROCESSING' | 'READY' | 'FAILED' | 'BLOCKED';

/** A long video the brand gives clippers to cut from. */
export interface ClipSource {
  id: string;
  title: string;
  notes: string | null;
  kind: 'VIDEO' | 'LINK';
  status: SourceStatus;
  durationSeconds: number | null;
  previewUrl: string | null;
  externalUrl: string | null;
  canFindClips: boolean;
  createdAt: string;
}

export interface AdminClipSource extends ClipSource {
  blockedReason: string | null;
}

export type NewClipSource = { title: string; notes?: string } & ({ assetId: string } | { url: string });

export type ClipCheckResult = 'PENDING' | 'PASSED' | 'FAILED' | 'UNKNOWN';
export type ClipFlag =
  | 'RAW_SOURCE'
  | 'LENGTH_MISMATCH'
  | 'OUTSIDE_WINDOW'
  | 'UNREADABLE_FILE'
  | 'LOOKS_ALIKE';

export interface SubmittedClip {
  submissionId: string;
  creatorUserId: string;
  /** Who made it; only on the brand's list. */
  creator: { displayName: string; username: string | null; avatarUrl: string | null } | null;
  status: 'PENDING' | 'NEEDS_CHANGES' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
  title: string | null;
  videoUrl: string | null;
  posts: { platform: string; url: string }[];
  check: {
    duplicate: ClipCheckResult;
    caption: ClipCheckResult;
    missingTags: string[];
    flags: ClipFlag[];
    checkedAt: string | null;
  } | null;
  note: string | null;
  automatic: boolean;
  views: number;
  countedViews: number;
  viewsToGo: number;
  earnedMinor: number;
}

export interface ClipperView {
  terms: {
    currencyCode: string;
    ratePerThousandMinor: number;
    minViewsPerClip: number;
    maxPerClipMinor: number | null;
    maxPerClipperMinor: number | null;
    requiredTags: string[];
    autoApprove: boolean;
    postingOpensAt: string;
    postingClosesAt: string;
  };
  licence: { agreed: boolean; agreedAt: string | null };
  allowance: { available: boolean; monthlyMinutes: number; usedMinutes: number; leftMinutes: number };
  clips: SubmittedClip[];
}

export type CaptionStyle = 'NONE' | 'CLASSIC' | 'BOLD' | 'HIGHLIGHT';

/** One spoken word, timed from the start of the source. */
export interface ClipWord {
  text: string;
  start: number;
  end: number;
}

/** A clip being made in Zeyoo, before it is submitted. */
export interface Clip {
  id: string;
  campaignId: string;
  sourceId: string;
  sourceTitle: string;
  sourceSeconds: number | null;
  sourceUrl: string | null;
  origin: string;
  title: string;
  /** Why the clip finder picked it. */
  reason: string | null;
  startSeconds: number;
  endSeconds: number;
  captionStyle: CaptionStyle;
  words: ClipWord[];
  postCaption: string;
  preview: { status: string; url: string | null };
  export: { status: 'NONE' | 'PENDING' | 'READY' | 'FAILED'; url: string | null };
  failureReason: string | null;
  submissionId: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface ClipEdit {
  startSeconds?: number;
  endSeconds?: number;
  title?: string;
  postCaption?: string;
  captionStyle?: CaptionStyle;
  words?: { start: number; text: string }[];
}

export type ClipProjectStage = 'QUEUED' | 'TRANSCRIBING' | 'PICKING' | 'RENDERING' | 'DONE' | 'FAILED';

/** One run of "Find clips" over a source. */
export interface ClipProject {
  id: string;
  campaignId: string;
  sourceId: string;
  sourceTitle: string;
  language: string;
  stage: ClipProjectStage;
  failureReason: string | null;
  createdAt: string;
  clips: Clip[];
}
