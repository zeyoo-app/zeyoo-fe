/** Levels, badges, leaderboards and challenges, as the API returns them. */

export const CREATOR_LEVELS = ['STARTER', 'RISING', 'PRO', 'ELITE', 'ICON'] as const;
export type CreatorLevel = (typeof CREATOR_LEVELS)[number];

export type XpSource =
  | 'SUBMISSION_APPROVED'
  | 'CLEAN_APPROVAL'
  | 'VERIFIED_VIEWS'
  | 'VOUCHER_REDEEMED'
  | 'IDENTITY_VERIFIED'
  | 'SOCIAL_CONNECTED'
  | 'WEEKLY_STREAK'
  | 'CHALLENGE_PRIZE'
  | 'REVERSAL';

export type BadgeRule =
  | 'APPROVED_POSTS'
  | 'VERIFIED_VIEWS'
  | 'CLEAN_APPROVALS_IN_A_ROW'
  | 'VOUCHERS_REDEEMED'
  | 'IDENTITY_VERIFIED'
  | 'MANUAL';

export interface GameBadge {
  id: string;
  key: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  icon: string;
}

export interface EarnedBadge extends GameBadge {
  awardedAt: string;
}

export interface BadgeProgress extends GameBadge {
  rule: BadgeRule;
  threshold: number;
  /** Null until earned. */
  awardedAt: string | null;
}

export interface XpEntry {
  source: XpSource;
  points: number;
  campaignId: string | null;
  campaignTitle: string | null;
  earnedAt: string;
}

export interface CreatorProgress {
  xp: number;
  level: CreatorLevel;
  levels: { level: CreatorLevel; xp: number }[];
  nextLevel: { level: CreatorLevel; xp: number; xpToGo: number } | null;
  streakWeeks: number;
  badges: BadgeProgress[];
  recent: XpEntry[];
  program: { invitedAt: string | null; joinedAt: string | null };
}

export interface CreatorAchievements {
  level: CreatorLevel;
  badges: EarnedBadge[];
}

export type LeaderboardPeriod = 'WEEKLY' | 'MONTHLY';

export interface BoardRow {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  level: CreatorLevel;
  rank: number;
  score: number;
  isYou: boolean;
}

export interface LeaderboardFilter {
  period: LeaderboardPeriod;
  country?: string;
  categoryId?: string;
}

export interface Leaderboard {
  period: LeaderboardPeriod;
  periodStart: string;
  /** Exclusive. */
  periodEnd: string;
  refreshedAt: string | null;
  totalCreators: number;
  rows: BoardRow[];
  you: { rank: number; score: number } | null;
}

export type ChallengeStatus = 'DRAFT' | 'LIVE' | 'REVIEW' | 'COMPLETED' | 'CANCELLED';

export interface ChallengeSummary {
  id: string;
  scope: 'PLATFORM' | 'CAMPAIGN';
  status: ChallengeStatus;
  campaignId: string | null;
  titleEn: string;
  titleAr: string | null;
  descriptionEn: string;
  descriptionAr: string | null;
  startsAt: string;
  endsAt: string;
  reviewEndsAt: string | null;
  completedAt: string | null;
  country: string | null;
  categoryId: string | null;
  targetPosts: number | null;
  winnerCount: number | null;
  badge: GameBadge | null;
  prizeXp: number;
  prizePoolMinor: number;
  currencyCode: string;
  prizesMinor: number[];
  prizeSplitBps: number[];
  minViews: number;
  refreshedAt: string | null;
}

export interface ChallengeRow extends BoardRow {
  approvedPosts: number;
  won: boolean;
  prizeMinor: number;
}

export interface Challenge extends ChallengeSummary {
  totalCreators: number;
  rows: ChallengeRow[];
  you: {
    rank: number | null;
    score: number;
    approvedPosts: number;
    /** Off the board while a review about them is open. */
    hidden: boolean;
    won: boolean;
    prizeMinor: number;
  } | null;
}

export interface CampaignChallengeInput {
  title: string;
  description?: string;
  prizePoolAmount: number;
  prizeSplitBps: number[];
  minViews: number;
  endsAt?: string;
}

export interface PlatformChallengeInput {
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  startsAt: string;
  endsAt: string;
  country?: string;
  categoryId?: string;
  targetPosts?: number;
  winnerCount?: number;
  badgeId?: string;
  prizeXp: number;
  prizePoolAmount: number;
  prizeSplitBps?: number[];
}

/** What paying for a campaign costs: its budget, its prize pool and Zeyoo's fee on both. */
export interface FundingQuote {
  budgetMinor: number;
  prizePoolMinor: number;
  feeMinor: number;
  feeBps: number;
  totalMinor: number;
  currencyCode: string;
}

export interface AdminChallenge extends ChallengeSummary {
  createdAt: string;
  organizationId: string | null;
  campaignTitle: string | null;
  entryCount: number;
  winnerCountSoFar: number;
  waitingOnFraudCases: number;
}

export interface AdminBadge extends GameBadge {
  rule: BadgeRule;
  threshold: number;
  active: boolean;
  awardedCount: number;
}

export interface AdminBadgeInput {
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  icon: string;
  rule: BadgeRule;
  threshold: number;
}

export interface AdminCreatorXp {
  xp: number;
  level: CreatorLevel;
  streakWeeks: number;
  badges: EarnedBadge[];
  events: (XpEntry & { id: string; referenceId: string; recordedAt: string })[];
}

export interface ProgramMember {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  level: CreatorLevel;
  xp: number;
  invitedAt: string;
  joinedAt: string | null;
}
