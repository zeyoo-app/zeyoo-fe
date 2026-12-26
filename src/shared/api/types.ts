/**
 * Domain contract shared by every feature. These shapes stand in for the types the
 * generated OpenAPI SDK will export (IMPLEMENTATION_PLAN §3) — features depend on
 * this seam, never on a concrete transport.
 */
import type { ClipTerms, ClipTermsUpdate } from './clippingTypes';
import type { CreatorLevel } from './gamificationTypes';
import type { Money } from '../money/money';

export type Role = 'brand' | 'creator';

export type SocialPlatform = 'instagram' | 'tiktok' | 'snapchat' | 'youtube' | 'x' | 'facebook';

/** A platform a submitted post can be on (X campaigns are possible on the backend). */
export type PostPlatform = SocialPlatform;

/**
 * `paused`: a live Perk campaign whose company's Zeyoo Perks plan lapsed. Creators no
 * longer see it in Discover; it goes live again when the plan is renewed.
 */
export type CampaignStatus = 'draft' | 'live' | 'paused' | 'closed';

/** Cash campaigns pay creators from a funded budget; Perk campaigns give an in-store perk. */
export type CampaignKind = 'cash' | 'perk';

export type SubmissionStatus = 'pending' | 'needs_changes' | 'approved' | 'rejected';

export type SubmissionKind = 'link' | 'upload';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

/** Third-party sign-in providers (backend: POST /auth/oauth/:provider). */
export type OAuthProvider = 'google' | 'apple';

export interface Session {
  userId: string;
  role: Role;
  displayName: string;
  email: string;
  /** False right after sign-up until the emailed 6-digit code is confirmed. */
  emailVerified: boolean;
  hasOrganization?: boolean;
  /** False until a creator completes the first-run profile setup screen. */
  hasCreatorProfile?: boolean;
}

export interface BrandSetupInput {
  name: string;
  website?: string;
  industry?: string;
  logoUrl?: string;
}

export interface CreatorSetupInput {
  displayName: string;
  username: string;
  avatarUrl?: string;
  platforms: SocialPlatform[];
}

/** What the backend says after sending a one-time code, e.g. "We sent a 6-digit code to a***@gmail.com." */
export interface CodeSent {
  message: string;
}

export interface OAuthSignInInput {
  provider: OAuthProvider;
  /** The provider-issued ID token obtained on-device by the native SDK. */
  idToken: string;
  /**
   * Used only when this is a brand-new account; ignored for returning users. Left out,
   * a new account is refused with ACCOUNT_TYPE_REQUIRED so the user can choose.
   */
  role?: Role;
}

/** Which screen asked for a code: sign-in refuses an address with no account. */
export type SignInIntent = 'sign_in' | 'sign_up';

// -------------------------------------------------------------------------------------
// Campaigns
// -------------------------------------------------------------------------------------

export interface ReferenceMaterial {
  id: string;
  name: string;
  url: string;
}

export interface CampaignRequirements {
  hashtags: string[];
  mentions: string[];
  /** Free-form must-follow rules, e.g. "Show the product in the first 3 seconds". */
  contentRules: string[];
  notes?: string;
}

export interface CampaignCategory {
  id: string;
  name: string;
  slug: string;
}

export type CampaignContentType = 'ugc' | 'clipping';

export interface CampaignFunding {
  fundingId: string;
  status: 'pending' | 'succeeded' | 'failed';
  amount: Money;
  /** Platform fee charged on top of the budget, per the brand's plan. */
  fee: Money;
  /** Stripe's hosted payment page; absent when the payment settled without it. */
  checkoutUrl?: string;
}

export interface Campaign {
  id: string;
  /** Cash (paid per view or post) or Perk (an in-store voucher). */
  kind: CampaignKind;
  /** What a Perk campaign gives approved creators; absent on Cash campaigns. */
  perk?: CampaignPerk;
  /** The company's store, where a perk is used; Perk campaigns only. */
  store?: StoreLocation;
  /** Distance from the creator to the store, in km, when Discover is sorted by nearest. */
  distanceKm?: number;
  /** Only creators inside one of the campaign's places can join; others still see it. */
  localOnly: boolean;
  title: string;
  brandName: string;
  /** The primary (first) platform. */
  platform: SocialPlatform;
  /** Every platform creators may post on. */
  platforms: SocialPlatform[];
  contentType?: CampaignContentType;
  category?: CampaignCategory;
  endDate?: string;
  coverImageUrl?: string;
  /** How creators are paid: per 1,000 verified views, or a fixed amount per approved post. */
  rewardType: RewardType;
  /** The reward amount: per 1,000 views, or per approved post (see `rewardType`). */
  ratePerThousandViews: Money;
  goals?: string;
  audience?: string;
  startDate?: string;
  /** Total reward budget the brand committed. */
  budget: Money;
  /** Amount already paid out to creators; spend never exceeds `budget`. */
  budgetSpent: Money;
  /** Maximum a single creator can earn from this campaign. */
  perCreatorCap: Money;
  status: CampaignStatus;
  brief: string;
  requirements: CampaignRequirements;
  /** Every submission to the campaign; filled in only for the brand's own team. */
  /** Set on a Clipping campaign where creators send many clips from the brand's videos. */
  clipTerms?: ClipTerms;
  submissionCount: number;
  /** Submissions still waiting for the brand's decision. */
  pendingSubmissionCount: number;
  referenceMaterials: ReferenceMaterial[];
}

/** Contract §1.5: one earnings method per campaign. */
export type RewardType = 'per_view' | 'per_item';

/** Public campaigns appear in Discover; invite-only ones are reachable only by invited creators. */
export type CampaignVisibility = 'public' | 'private';

export interface CreateCampaignInput {
  title: string;
  /** Only creators inside one of the campaign's places can join. */
  localOnly?: boolean;
  platforms: SocialPlatform[];
  contentType: CampaignContentType;
  visibility: CampaignVisibility;
  categoryId?: string;
  /** Defaults to now when not chosen. */
  startDate?: string;
  endDate: string;
  coverImageUrl?: string;
  brief: string;
  goals?: string;
  audience?: string;
  rewardType: RewardType;
  ratePerThousandViews: Money;
  budget: Money;
  perCreatorCap: Money;
  requirements: CampaignRequirements;
  referenceMaterials?: ReferenceMaterial[];
  /** Clipping campaigns only. */
  clipTerms?: ClipTermsUpdate;
}

/** What a brand can still change on a campaign; live campaigns keep their money and reward terms. */
export interface UpdateCampaignInput {
  campaignId: string;
  title?: string;
  brief?: string;
  goals?: string;
  audience?: string;
  contentRules?: string[];
  hashtags?: string[];
  mentions?: string[];
  endDate?: string;
  /** Drafts only: Local only is a term once creators can join. */
  localOnly?: boolean;
  /** Drafts only, except auto-approve, which can change while live. */
  clipTerms?: ClipTermsUpdate;
}

export interface FundCampaignInput {
  campaignId: string;
  amount: Money;
  /** Which client is paying; decides where Stripe's return page leads. */
  client: 'web' | 'app';
}

// -------------------------------------------------------------------------------------
// Submissions
// -------------------------------------------------------------------------------------

/** A single creator's entry against a campaign, as a brand reviews it. */
export interface Submission {
  id: string;
  campaignId: string;
  creatorId: string;
  creatorHandle: string;
  /** The creator's display name, when the backend could resolve it. */
  creatorName?: string;
  creatorAvatarUrl?: string;
  /** Every post is on a platform account the creator verified by signing in. */
  accountVerified?: boolean;
  /** The posts' platforms the creator has a verified account on. */
  verifiedPlatforms?: PostPlatform[];
  /** A fraud review is stopping this creator's new earnings on the campaign. */
  earningsPaused?: boolean;
  /** Engagement risk worked out from the latest readings. */
  risk?: RiskLevel;
  /** Views that count toward pay, after paid views and repeat viewers are taken out. */
  countedViews?: number;
  /** 0 to 100 from the view-risk rules: 40+ warns the brand, 70+ pauses earnings. */
  riskScore?: number;
  /** The rules behind the score, e.g. SPIKE, HOLLOW_ENGAGEMENT. */
  riskSignals?: ViewRiskSignal[];
  /** The uploaded video, or the first post's link. */
  postUrl: string;
  kind: SubmissionKind;
  /** The published posts in the latest version, one per platform; empty for an upload. */
  posts: SubmissionPost[];
  /** The creator's note with the latest version. */
  note?: string;
  views: number;
  earning: Money;
  status: SubmissionStatus;
  rejectionReason?: string;
  /** What the brand asked to change, while the submission is waiting for a revision. */
  changeRequest?: string;
  /** Fraud/risk hold on the payout for this submission (contract §1.8). */
  onHold?: boolean;
  holdReason?: string;
}

/** A creator's own submission, carrying the campaign context they need to see. */
export interface CreatorSubmission extends Submission {
  campaignTitle: string;
  brandName: string;
  /** One of several clips the creator can send to a Clipping campaign. */
  isClip: boolean;
  /** The brand's fraud review has paused new earnings on this campaign. */
  earningsPaused?: boolean;
  /** How much of the per-creator cap this submission has reached. */
  cap: Money;
  capReached: boolean;
  /** Every post's counted views are frozen, so the earnings won't change. */
  earningsFinal: boolean;
  /** When the earnings become (or became) final; missing until a post is tracked. */
  earningsFinalAt?: string;
}

/** Why some of a post's views don't count toward pay. */
export type ViewExclusionReason = 'paid_views' | 'repeat_viewers';

/** A rule in the view-risk score. */
export type ViewRiskSignal =
  | 'INTERACTIONS_EXCEED_VIEWS'
  | 'INTERACTIONS_WITHOUT_VIEWS'
  | 'SPIKE'
  | 'HOLLOW_ENGAGEMENT'
  | 'WRONG_AUDIENCE'
  | 'NO_WATCHING';

/** One of the creator's own posts: raw vs counted views and why any were left out. */
export interface PostCountedViews {
  platform: PostPlatform;
  views: number;
  countedViews: number;
  exclusions: { reason: ViewExclusionReason; views: number }[];
  capturedAt: string;
  /** When counted views stop changing on their own. */
  freezesAt?: string;
  /** Set once counted views froze (30 days after posting, or the campaign closed). */
  frozenAt?: string;
  /** When Zeyoo reads the post next; missing once frozen. */
  nextReadAt?: string;
}

/** One published post in a submission. */
export interface SubmissionPost {
  platform: PostPlatform;
  url: string;
}

/** A submission with every version the creator sent and every decision on it. */
export interface SubmissionHistory {
  id: string;
  createdAt: string;
  revisions: SubmissionRevision[];
  reviews: SubmissionReviewEntry[];
}

export interface SubmissionRevision {
  id: string;
  createdAt: string;
  kind: SubmissionKind;
  /** The uploaded video, or the first post's link. */
  url: string;
  posts: SubmissionPost[];
  note?: string;
}

export interface SubmissionReviewEntry {
  revisionId: string;
  decision: ReviewDecision;
  note?: string;
  createdAt: string;
}

/** A post's latest view reading; `url` is missing for views entered for an uploaded video. */
export interface PostViews {
  platform: PostPlatform;
  url?: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  /** Views that count toward pay. */
  countedViews: number;
  source?: 'manual' | 'platform';
  /** When the latest reading was taken; missing until one is recorded. */
  capturedAt?: string;
}

/** One channel's views as the brand sees them before approving. */
export interface PreviewPost {
  platform: PostPlatform;
  url?: string;
  /** Null when the platform couldn't be read and nothing was recorded before. */
  views: number | null;
  /** Views that count toward pay; null when there are no views to show. */
  countedViews: number | null;
  /** 'live' was read just now; otherwise how the last recorded count got in. */
  source: 'live' | 'platform' | 'manual' | null;
  capturedAt?: string;
  /** Why the platform couldn't be read live, when it couldn't. */
  unavailableMessage?: string;
}

/** What approving would pay now, worked out exactly as the payout itself. */
export interface PayoutQuote {
  rewardType: 'per_view' | 'fixed';
  /** Per 1,000 views, or per approved post for a fixed reward. */
  reward: Money;
  views: number;
  entitled: Money;
  alreadyPaid: Money;
  payNow: Money;
  /** The most one creator may earn; null when there is no limit. */
  cap: Money | null;
  budgetRemaining: Money;
  limitedBy: 'cap' | 'budget' | null;
  paused: boolean;
}

export interface PayoutPreview {
  posts: PreviewPost[];
  totalViews: number;
  /** What the quote pays on. */
  totalCountedViews: number;
  quote: PayoutQuote;
}

export interface ApprovalOutcome {
  paidNow: Money;
  views: number;
  /** Approved, but paying failed; the next views sync pays it. */
  payoutDeferred: boolean;
}

export type ReviewDecision = 'approve' | 'reject' | 'request_changes';

export interface ReviewSubmissionInput {
  submissionId: string;
  decision: ReviewDecision;
  reason?: string;
}

/** Platforms a creator authorises through the platform's own OAuth screen. */
export type ConnectablePlatform = 'instagram' | 'tiktok' | 'youtube' | 'snapchat';

export interface RecordViewsInput {
  submissionId: string;
  /** Which post the count is for; may be left out when there is one post. */
  platform?: PostPlatform;
  views: number;
}

/** What happened when views were recorded or synced for one submission. */
export interface ViewTrackingOutcome {
  status: 'recorded' | 'unavailable';
  views?: number;
  /** Why the platform could not be read, when `status` is `unavailable`. */
  message?: string;
}

/**
 * Every submission sends links to its published `posts`, which are what the brand
 * reviews and pays on. An upload also sends the original video's `videoUrl`.
 */
export type SubmissionContent =
  | { kind: 'link'; posts: SubmissionPost[] }
  | { kind: 'upload'; posts: SubmissionPost[]; videoUrl: string }
  /** A clip made in Zeyoo, on a Clipping campaign. */
  | { kind: 'clip'; posts: SubmissionPost[]; clipId: string };

export type ResubmitInput = SubmissionContent & { submissionId: string };

export type SubmitParticipationInput = SubmissionContent & {
  campaignId: string;
  /** A first submission is how a creator joins, so it carries their acceptance of the terms. */
  acceptedTerms?: boolean;
};

// -------------------------------------------------------------------------------------
// Dashboard
// -------------------------------------------------------------------------------------

export interface DashboardStat {
  value: string;
  label: string;
  caption?: string;
}

export interface BrandDashboard {
  greetingName: string;
  stats: DashboardStat[];
  activeCampaigns: Campaign[];
}

// -------------------------------------------------------------------------------------
// Wallet & payments
// -------------------------------------------------------------------------------------

export type LedgerEntryKind = 'earning' | 'withdrawal' | 'funding' | 'hold' | 'release';

export interface WalletSummary {
  available: Money;
  pending: Money;
  held: Money;
  lifetimeEarned: Money;
  /** Recent earnings still waiting out the risk-based delay before they can be withdrawn. */
  clearing?: Money;
  /** When the next clearing amount becomes available (ISO); null when nothing is clearing. */
  clearingUntil?: string | null;
  payoutConnected: boolean;
  /** Identity check run by the payment provider during payout setup (contract §1.5). */
  identityStatus?: 'not_started' | 'in_progress' | 'verified';
}

/** Brand-side wallet movement: money in from a top-up, out to fund a campaign. */
export type BrandLedgerKind = 'topup' | 'campaign';

export interface BrandLedgerEntry {
  id: string;
  kind: BrandLedgerKind;
  description: string;
  /** Positive for a top-up, negative when a campaign is funded. */
  amount: Money;
  /** ISO date. */
  date: string;
}

export interface LedgerEntry {
  id: string;
  kind: LedgerEntryKind;
  description: string;
  amount: Money;
  /** ISO date. */
  date: string;
  status: 'completed' | 'pending' | 'held';
}

/** STANDARD waits for staff approval and is free; INSTANT is paid at once for a fee (Tier 2). */
export type WithdrawalSpeed = 'STANDARD' | 'INSTANT';

export interface WithdrawInput {
  amount: Money;
  speed?: WithdrawalSpeed;
}

/** Withdrawal verification tiers: 0 Basic, 1 Verified, 2 Trusted. */
export type KycTier = 0 | 1 | 2;

export type KycRequirementKey =
  | 'EMAIL_VERIFIED'
  | 'PHONE_VERIFIED'
  | 'PAYOUT_ACCOUNT_READY'
  | 'IDENTITY_APPROVED'
  | 'ID_DOCUMENT_CHECKED'
  | 'ACCOUNT_AGE'
  | 'APPROVED_SUBMISSIONS'
  | 'NO_OPEN_FRAUD_CASE';

export type IdDocumentType = 'NATIONAL_ID' | 'PASSPORT';

/** The creator's withdrawal tier, what unlocks the next one, and what is left to withdraw. */
export interface KycStatus {
  tier: KycTier;
  nextTier: 1 | 2 | null;
  missingForNextTier: KycRequirementKey[];
  requirements: { key: KycRequirementKey; tier: 1 | 2; met: boolean }[];
  canWithdraw: boolean;
  instantAllowed: boolean;
  /** A staff member changed this creator's limits. */
  overridden: boolean;
  monthlyLimit: Money;
  monthlyUsed: Money;
  monthlyRemaining: Money;
  instantDailyLimit: Money;
  instantUsedToday: Money;
  instantRemainingToday: Money;
  /** Instant fee: basis points (150 = 1.5%) and the minimum, in the wallet currency. */
  instantFee: { bps: number; minimum: Money };
  accountAgeDays: number;
  requiredAccountDays: number;
  approvedSubmissions: number;
  requiredApprovedSubmissions: number;
  idDocument: { type: IdDocumentType; checkedAt: string } | null;
  mawthooqLicenceNumber: string | null;
}

export interface AdminKycStatus extends KycStatus {
  override: {
    /** Whole SAR; null means the tier default applies. */
    monthlyLimitSar: number | null;
    instantDailyLimitSar: number | null;
    note: string | null;
    at: string | null;
  };
}

/** The fee and what reaches the bank, shown before the creator confirms. */
export interface WithdrawalQuote {
  amount: Money;
  speed: WithdrawalSpeed;
  fee: Money;
  net: Money;
  monthlyRemaining: Money;
  instantRemainingToday: Money;
}

/**
 * The Zeyoo Perks plan: `none` until subscribed, `past_due` while Stripe retries a failed
 * renewal (Perk campaigns keep running meanwhile).
 */
export type PerksPlanState = 'none' | 'active' | 'past_due';

export interface BrandBilling {
  perksPlan: PerksPlanState;
  /** Monthly price of Zeyoo Perks (USD). */
  perksPrice: Money;
  monthlySpend: Money;
  totalFunded: Money;
  paymentMethodLast4?: string;
  paymentMethodBrand?: string;
  /** Zeyoo's fee added to each Cash campaign budget at funding, in basis points (500 = 5%). */
  cashFeeBps: number;
  /** Set once the company cancels Zeyoo Perks: the plan runs until this date. */
  planEndsAt?: string;
  /**
   * Prepaid balance brands spend on campaigns (USD). Held by Zeyoo; it can only fund
   * campaigns and cannot be withdrawn.
   */
  walletBalance?: Money;
}

/** Subscribing to Zeyoo Perks opens Stripe's hosted checkout. */
export interface PlanChange {
  checkoutUrl?: string;
}

/** A card payment into the brand wallet; settles once Stripe confirms it. */
export interface WalletTopUp {
  status: 'pending' | 'succeeded' | 'failed';
  amount: Money;
  /** Stripe's hosted payment page; absent when the payment settled without it. */
  checkoutUrl?: string;
}

export interface FundFromWalletInput {
  campaignId: string;
  /** The campaign budget; the plan fee is added on top by the backend. */
  amount: Money;
}

/** A hosted (Stripe) page the client must open to finish a flow: payout setup, card entry, checkout. */
export interface RedirectUrl {
  url: string;
}

// -------------------------------------------------------------------------------------
// Profile, verification, socials
// -------------------------------------------------------------------------------------

export interface SocialAccount {
  platform: SocialPlatform;
  handle: string;
  connected: boolean;
  /** The creator proved they own this account by signing in to the platform. */
  verified: boolean;
  followers: number;
}

export interface CreatorProfile {
  handle: string;
  /** The unique username without the leading @, as edited in the profile form. */
  username: string;
  /** Uploaded during setup or edited later; absent until the user adds one. */
  avatarUrl?: string;
  displayName: string;
  bio: string;
  categories: string[];
  verification: VerificationStatus;
  /** Why a verification request was not approved, when it was not. */
  verificationNote?: string;
  socialAccounts: SocialAccount[];
  payoutConnected: boolean;
}

export interface UpdateProfileInput {
  displayName: string;
  /** Without the leading @. */
  username?: string;
  bio?: string;
  /** A new photo's URL; omitted to leave the current one. */
  avatarUrl?: string;
}

export interface TeamMember {
  /** The membership id, used to change the role or remove the member. */
  id: string;
  userId: string;
  name: string;
  email: string;
  role: TeamRole;
}

export type TeamRole = 'Owner' | 'Member';

export interface InviteTeamMemberInput {
  email: string;
  role: TeamRole;
}

export interface BrandProfile {
  organizationName: string;
  website?: string;
  industry?: string;
  logoUrl?: string;
  /** The store where creators redeem perks; set in Business Info. */
  store?: StoreLocation;
  teamMembers: TeamMember[];
}

export interface UpdateBrandProfileInput {
  name: string;
  website?: string;
  industry?: string;
  logoUrl?: string;
}

// -------------------------------------------------------------------------------------
// Brand-side discovery & invitations
// -------------------------------------------------------------------------------------

export interface CreatorDirectoryEntry {
  id: string;
  handle: string;
  avatarUrl?: string;
  displayName: string;
  platforms: SocialPlatform[];
  categories: string[];
  followers: number;
  averageViews: number;
  /** Zeyoo-verified creator (profile review passed). */
  verified: boolean;
  /** Earned from verified, approved work; shown from Rising up. */
  level: CreatorLevel;
  /** Icon creators, shown in the featured row. */
  featured: boolean;
}

/** A creator as a brand sees them when weighing an application. */
export interface CreatorPublicProfile {
  id: string;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  /** ISO 3166-1 alpha-2, e.g. "SA". */
  country?: string;
  /** Zeyoo-verified creator (profile review passed). */
  verified: boolean;
  accounts: { platform: SocialPlatform; handle: string; verified: boolean }[];
  trackRecord: {
    /** Campaigns a brand approved them to join. */
    campaignsJoined: number;
    /** Posts brands approved. */
    approvedSubmissions: number;
    memberSince: string;
  };
}

export interface CreatorDirectoryFilter {
  platform?: SocialPlatform;
  verifiedOnly?: boolean;
}

export interface InviteCreatorInput {
  campaignId: string;
  /** Invite a creator found in the directory... */
  creatorId?: string;
  /** ...or by email: a creator on Zeyoo gets the invitation, anyone else one email invite. */
  email?: string;
  /** The brand's note in the invitation template (300 characters, no contact details or links). */
  note?: string;
}

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked';

export interface CampaignInvitation {
  id: string;
  campaignId: string;
  creatorId: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  status: InvitationStatus;
}

export interface RevokeInvitationInput {
  campaignId: string;
  invitationId: string;
}

// -------------------------------------------------------------------------------------
// Notifications
// -------------------------------------------------------------------------------------

export type NotificationType =
  | 'submission'
  | 'payout'
  | 'campaign'
  | 'participant'
  | 'perk'
  | 'deadline'
  | 'billing'
  | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  date: string;
  read: boolean;
  /** Path of the page it is about (e.g. /brand/campaigns/<id>); absent for older ones. */
  link?: string;
}

export interface NotificationPreferences {
  /** Whether notifications are also delivered as push messages to this person's devices. */
  pushEnabled: boolean;
  /** Whether notifications are also emailed (contract §1.6). */
  emailEnabled: boolean;
  submissionUpdates: boolean;
  payoutUpdates: boolean;
  campaignInvites: boolean;
  /** Perk campaigns: joins, deadlines, vouchers. */
  perkUpdates: boolean;
  productNews: boolean;
}

// -------------------------------------------------------------------------------------
// Disputes
// -------------------------------------------------------------------------------------

export type DisputeStatus = 'open' | 'in_review' | 'upheld' | 'denied';

export type DisputeSubjectType = 'submission' | 'campaign' | 'withdrawal' | 'fraud_case' | 'other';

export interface DisputeEvent {
  id: string;
  author: 'you' | 'support' | 'other';
  message: string;
  date: string;
}

export interface Dispute {
  id: string;
  /** When support has promised a first reply by. */
  responseDueAt: string;
  escalatedAt?: string;
  /** Unanswered and past the response time. */
  overdue: boolean;
  /** The person who opened it may escalate it now. */
  canEscalate: boolean;
  subjectType: DisputeSubjectType;
  subjectId?: string;
  /** What the dispute is about, in words: a campaign title, "Withdrawal", ... */
  title: string;
  status: DisputeStatus;
  reason: string;
  createdAt: string;
  openedByName: string;
  events: DisputeEvent[];
}

export interface OpenDisputeInput {
  subjectType: DisputeSubjectType;
  subjectId?: string;
  reason: string;
}

export interface DecideDisputeInput {
  disputeId: string;
  outcome: 'upheld' | 'denied';
  note: string;
}

export type RiskLevel = 'low' | 'medium' | 'high';

/** open: earnings paused · confirmed: problem confirmed, earnings stay stopped · cleared: earnings resume. */
export type FraudCaseStatus = 'open' | 'confirmed' | 'cleared';

export interface FraudCase {
  id: string;
  campaignId: string;
  campaignTitle: string;
  creatorId: string;
  creatorName: string;
  level: RiskLevel;
  status: FraudCaseStatus;
  note?: string;
  /** Zeyoo opened it on its own from a high view-risk score, not a brand member. */
  automatic?: boolean;
  /** For an automatic case: the view-risk rules behind it, to explain it in the reader's language. */
  signals?: ViewRiskSignal[];
  createdAt: string;
}

export interface FlagCreatorInput {
  campaignId: string;
  creatorId: string;
  level: RiskLevel;
  note?: string;
}

export interface CampaignReport {
  campaignId: string;
  title: string;
  currency: string;
  budget: Money;
  funded: Money;
  spent: Money;
  totalViews: number;
  /** Cost of 1,000 views so far, or absent before any views. */
  costPerThousandViews?: Money;
  applications: { total: number; approved: number };
  submissions: { total: number; approved: number };
  topCreators: { creatorId: string; name: string; views: number; earned: Money; paused: boolean }[];
}

// -------------------------------------------------------------------------------------
// AI assistants
// -------------------------------------------------------------------------------------

export type AiLanguage = 'en' | 'ar';

export interface AiBriefRequest {
  /** What the brand is promoting, in its own words. */
  idea: string;
  goal?: string;
  title?: string;
  platforms: SocialPlatform[];
  contentType: CampaignContentType;
  language: AiLanguage;
}

export interface AiBriefDraft {
  brief: string;
  goals: string;
  audience: string;
  contentRules: string[];
  hashtags: string[];
}

export interface AiIdeasRequest {
  campaignId: string;
  /** Optional steer from the creator: their niche, a style, a constraint. */
  focus?: string;
  language: AiLanguage;
}

export interface AiContentIdea {
  title: string;
  hook: string;
  talkingPoints: string[];
  format: string;
}

export interface AiIdeasResult {
  ideas: AiContentIdea[];
}

/** The ideas a creator last generated for a campaign, kept on the server. */
export interface SavedAiIdeas {
  input: AiIdeasRequest;
  result: AiIdeasResult;
  savedAt: string;
}

export interface AiResultMeta {
  provider: string;
  model: string;
  promptVersion: string;
  durationMs: number;
}

/** What the assistant is doing right now, for progress indicators. */
export type AiStage = 'thinking' | 'writing' | 'checking' | 'fixing';

/** A result still being written: any field may be missing or cut short. */
export type AiPartial<T> = T extends (infer U)[]
  ? AiPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: AiPartial<T[K]> }
    : T;

/** Server-sent events from an assistant stream; the last is `result` or `error`. */
export type AiStreamEvent<T> =
  | { type: 'status'; stage: AiStage }
  | { type: 'partial'; data: AiPartial<T> }
  | { type: 'tool_call'; id: string; name: string; label: string }
  | { type: 'tool_result'; id: string; name: string; ok: boolean }
  | { type: 'result'; data: T; meta: AiResultMeta }
  | { type: 'error'; code: string; message: string; retryable: boolean };

export interface AiStreamOptions<T> {
  signal: AbortSignal;
  onEvent: (event: AiStreamEvent<T>) => void;
}

export type AiProviderId = 'ollama' | 'anthropic';

export interface AiSettings {
  active: { provider: AiProviderId; model: string };
  /** Saved by staff, or the server's environment defaults. */
  source: 'admin' | 'environment';
  providers: { id: AiProviderId; configured: boolean; defaultModel: string }[];
}

export interface AiModel {
  name: string;
  details?: string;
}

export interface AiConnectionTest {
  ok: boolean;
  provider: string;
  model: string;
  latencyMs: number;
  reply?: string;
  error?: { code: string; message: string };
}

// -------------------------------------------------------------------------------------
// Admin console
// -------------------------------------------------------------------------------------

export interface MoneyTotal {
  currencyCode: string;
  amountMinor: number;
}

export interface AdminOverview {
  users: { creators: number; brands: number; suspended: number; joinedLast7Days: number };
  organizations: number;
  campaigns: { draft: number; published: number; closed: number };
  money: { funded: MoneyTotal[]; paidOut: MoneyTotal[]; creatorEarnings: MoneyTotal[] };
  queues: {
    withdrawalsRequested: number;
    withdrawalsHeld: number;
    disputesActive: number;
    fraudCasesOpen: number;
    verificationsPending: number;
  };
}

export type AdminUserType = 'BRAND_USER' | 'CREATOR' | 'ADMIN';
export type AdminUserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export interface AdminUser {
  id: string;
  email: string | null;
  phone: string | null;
  type: AdminUserType;
  status: AdminUserStatus;
  createdAt: string;
  displayName: string | null;
  organizationName: string | null;
}

export interface AdminUserQuery {
  search?: string;
  type?: AdminUserType;
  status?: AdminUserStatus;
}

export interface AdminOrganization {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  createdAt: string;
  ownerEmail: string | null;
  memberCount: number;
  campaignCount: number;
  funded: MoneyTotal[];
  /** Enterprise SSO switched on by staff (off by default). */
  ssoEnabled?: boolean;
}

export type AdminCampaignStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

export interface AdminPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminCampaign {
  id: string;
  title: string;
  organizationName: string;
  status: AdminCampaignStatus;
  currencyCode: string;
  budgetMinor: number;
  fundedMinor: number;
  paidToCreatorsMinor: number;
  refundedMinor: number;
  /** Unspent budget a closed or draft campaign can still return to the brand. */
  refundableMinor: number;
  submissionCount: number;
  contentType: 'UGC' | 'CLIPPING';
  createdAt: string;
  publishedAt: string | null;
}

export interface AdminFunding {
  id: string;
  campaignTitle: string;
  organizationName: string;
  amountMinor: number;
  currencyCode: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  reference: string;
  createdAt: string;
}

export type AdminWithdrawalStatus = 'REQUESTED' | 'HELD' | 'PAID' | 'REJECTED';

export interface AdminWithdrawal {
  id: string;
  creatorName: string;
  creatorEmail: string | null;
  amountMinor: number;
  currencyCode: string;
  status: AdminWithdrawalStatus;
  holdReason: string | null;
  speed?: WithdrawalSpeed;
  /** Instant withdrawal fee kept by the platform (minor units). */
  feeAmountMinor?: number;
  payoutProvider?: string | null;
  destinationAccountId: string | null;
  transferId: string | null;
  decidedByEmail: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface AdminAuditEntry {
  id: string;
  adminEmail: string | null;
  method: string;
  route: string;
  params: Record<string, string> | null;
  body: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminCategory {
  id: string;
  name: string;
}

export interface AdminVerification {
  userId: string;
  displayName: string;
  username: string;
  email: string | null;
  country: string | null;
  headline: string | null;
  bio: string | null;
  requestedAt: string;
  accounts: { platform: string; handle: string; verified: boolean }[];
}

/** Back-office roles. Super admin is the only one for now. */
export type StaffRole = 'SUPER_ADMIN' | 'ADMINISTRATOR' | 'SUPPORT' | 'FINANCE';

export type StaffStatus = 'ACTIVE' | 'DEACTIVATED';

/** The signed-in back-office account; a separate identity from an app {@link Session}. */
export interface StaffSession {
  staffId: string;
  email: string;
  role: StaffRole;
}

export interface AdminStaff {
  id: string;
  email: string;
  role: StaffRole;
  status: StaffStatus;
  lastSignInAt: string | null;
  createdAt: string;
  isYou: boolean;
}

export interface AdminUserDetail {
  user: {
    id: string;
    email: string | null;
    phone: string | null;
    type: AdminUserType;
    status: AdminUserStatus;
    emailVerified: boolean;
    createdAt: string;
  };
  creator: {
    displayName: string;
    username: string;
    country: string | null;
    headline: string | null;
    bio: string | null;
    verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
    verificationNote: string | null;
    accounts: { platform: string; handle: string; verified: boolean }[];
    payoutConnected: boolean;
    wallet: {
      available: Money;
      pending: Money;
      held: Money;
      lifetimeEarned: Money;
    } | null;
    submissions: { total: number; approved: number };
    earnings: { campaignTitle: string; accruedMinor: number; currencyCode: string; paused: boolean }[];
    withdrawals: { id: string; amountMinor: number; currencyCode: string; status: string; createdAt: string }[];
  } | null;
  organizations: {
    id: string;
    name: string;
    role: string;
    campaignCount: number;
    funded: MoneyTotal[];
    subscription: { planKey: string; status: string } | null;
  }[];
  disputes: { id: string; subjectType: string; status: string; reason: string; createdAt: string }[];
  fraudCases: { id: string; campaignTitle: string; level: string; status: string; createdAt: string }[];
}

export interface AdminBilling {
  plans: {
    key: string;
    name: string;
    priceMinor: number;
    currencyCode: string;
    connectedToStripe: boolean;
    subscribers: number;
  }[];
  subscriptions: {
    id: string;
    organizationName: string;
    planName: string;
    status: string;
    since: string;
  }[];
  summary: {
    active: number;
    pastDue: number;
    canceled: number;
    incomplete: number;
    organizationsWithCard: number;
  };
}

export interface AdminRefundOutcome {
  refundedMinor: number;
  currencyCode: string;
  refunds: number;
}

// -------------------------------------------------------------------------------------
// Applications & invitations
// -------------------------------------------------------------------------------------

export type ApplicationStatus = 'pending' | 'approved' | 'declined' | 'withdrawn';

/** A creator's own application to a campaign. */
export interface MyApplication {
  id: string;
  campaignId: string;
  campaignTitle: string;
  status: ApplicationStatus;
  fromInvitation: boolean;
  message?: string;
  createdAt: string;
}

/** An application as the brand sees it, with who applied. */
export interface CampaignApplication {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatarUrl?: string;
  status: ApplicationStatus;
  fromInvitation: boolean;
  message?: string;
  createdAt: string;
}

export interface ApplyToCampaignInput {
  campaignId: string;
  message?: string;
}

export interface ReviewApplicationInput {
  campaignId: string;
  applicationId: string;
  approve: boolean;
}

/** A private-campaign invitation waiting for the creator's answer. */
export interface CreatorInvitation {
  id: string;
  campaignId: string;
  campaignTitle: string;
  platform: Campaign['platform'];
  createdAt: string;
}

// -------------------------------------------------------------------------------------
// Video uploads (submission content, contract §1.3 "upload or link")
// -------------------------------------------------------------------------------------

export type VideoContentType = 'video/mp4' | 'video/quicktime' | 'video/webm';

/** What an upload is for: a creator's post or clip, or a brand's long source video. */
export type VideoPurpose = 'SUBMISSION' | 'SOURCE';

/** Where to PUT the video bytes, and the URL the video will have once uploaded. */
export interface VideoUploadTicket {
  id: string;
  uploadUrl: string;
  uploadHeaders: Record<string, string>;
  url: string;
}

export interface UploadedVideo {
  id: string;
  url: string;
  contentType: string;
  size: number;
}

// -------------------------------------------------------------------------------------
// Platform money settings, budget moves, fraud alerts, currencies
// -------------------------------------------------------------------------------------

/** Fees and payout timing staff edit in the admin console. */
export interface PlatformSettings {
  /** Zeyoo's fee on a Cash campaign budget, in basis points (500 = 5%). */
  cashFeeBps: number;
  /** Days a creator's new earnings wait before withdrawal, by risk level. */
  riskDelayLowDays: number;
  riskDelayMediumDays: number;
  riskDelayHighDays: number;
  /** Minutes of video each creator can run through Find clips a month. */
  clipMonthlyMinutes: number;
  /** Puts a small Zeyoo mark on clips made in Zeyoo. */
  clipWatermark: boolean;
  updatedAt: string;
}

/** A negotiated Cash campaign fee for one company, in place of the default. */
export interface FeeOverride {
  organizationId: string;
  organizationName: string;
  cashFeeBps: number;
  reason: string;
  updatedAt: string;
}

/** Unspent budget moved out of a campaign: to another campaign, or back to the wallet. */
export interface BudgetTransfer {
  id: string;
  fromCampaignId: string;
  fromCampaignTitle: string;
  /** Null when the budget went back to the wallet. */
  toCampaignId: string | null;
  toCampaignTitle: string | null;
  amount: Money;
  reason: string;
  createdAt: string;
}

/** A creator on a campaign whose engagement risk has risen above low. */
export interface CampaignRiskAlert {
  creatorUserId: string;
  creatorName: string;
  level: RiskLevel;
  /** 0 to 100 from the view-risk rules. */
  score?: number;
  signals?: ViewRiskSignal[];
  raisedAt: string;
}

export interface Currencies {
  supported: string[];
  default: string;
}

/** An approved post on a campaign, as other creators see it: no review notes or earnings. */
export interface CommunitySubmission {
  id: string;
  creatorName: string;
  creatorHandle: string;
  avatarUrl?: string;
  posts: { platform: PostPlatform; url: string }[];
  views: number;
}

// -------------------------------------------------------------------------------------
// Perks
// -------------------------------------------------------------------------------------

/** What a Perk campaign gives each approved creator. */
export interface CampaignPerk {
  /** e.g. "Free iced latte", "20% off in-store". */
  title: string;
  details?: string;
  /** How many creators can get it. */
  quantity: number;
  /** Spots in use: creators holding one plus creators rewarded. */
  claimed: number;
  spotsLeft: number;
  /** Views a post needs before the voucher is issued; absent = issued on approval. */
  minViews?: number;
  /** Last day the voucher can be used (ISO date). */
  redeemBy: string;
}

/** The company's store (one per company). */
export interface StoreLocation {
  address: string;
  city: string;
  countryCode: string;
  lat: number;
  lng: number;
  timezone: string;
}

export interface StoreLocationInput {
  address: string;
  city: string;
  countryCode: string;
  lat?: number;
  lng?: number;
}

export type PerkParticipationStatus =
  | 'holding'
  | 'submitted'
  | 'needs_changes'
  | 'awaiting_views'
  | 'rewarded'
  | 'released';

export type PerkReleaseReason =
  | 'hold_expired'
  | 'resubmit_expired'
  | 'withdrawn'
  | 'rejected'
  | 'views_not_reached';

export type PerkVoucherStatus = 'active' | 'redeemed' | 'expired' | 'void';

/** A creator's place in a Perk campaign: the 7-day hold, then the post and the perk. */
export interface PerkParticipation {
  id: string;
  status: PerkParticipationStatus;
  /** 1, or 2 after the one allowed rejoin. */
  attempt: number;
  /** The creator may join again (their hold lapsed and spots are open). */
  canRejoin: boolean;
  joinedAt: string;
  /** When the post (7 days) or the resubmission (3 days) is due. */
  deadlineAt?: string;
  daysLeft?: number;
  releaseReason?: PerkReleaseReason;
  submissionId?: string;
  voucher?: { id: string; status: PerkVoucherStatus };
  campaign: Campaign;
}

/** A one-time in-store voucher (Wallet › Perks). */
export interface PerkVoucher {
  id: string;
  code: string;
  perkTitle: string;
  status: PerkVoucherStatus;
  issuedAt: string;
  expiresAt: string;
  redeemedAt?: string;
  campaignId: string;
  campaignTitle: string;
  brandName: string;
  store?: StoreLocation;
}

/** A creator in a Perk campaign, as the company sees them. */
export interface PerkParticipant {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatarUrl?: string;
  status: PerkParticipationStatus;
  joinedAt: string;
  deadlineAt?: string;
  daysLeft?: number;
  submissionId?: string;
  voucherStatus?: PerkVoucherStatus;
}

export interface CampaignParticipants {
  quantity: number;
  claimed: number;
  rewarded: number;
  redeemed: number;
  participants: PerkParticipant[];
}

/** The Perks tab of the company dashboard. */
export interface PerksSummary {
  activeCampaigns: number;
  perksClaimed: number;
  perksAvailable: number;
  redeemedInStore: number;
  totalVerifiedViews: number;
}

/**
 * Subscribe & Publish: the plan was paid and the campaign is live; the bank wants the
 * cardholder to confirm on Stripe's page; or there is no saved card, so Stripe Checkout.
 * In the last two the campaign goes live once Stripe reports the payment.
 */
export type SubscribeAndPublishResult =
  | { status: 'published' }
  | { status: 'confirm'; url: string }
  | { status: 'checkout'; url: string };

export interface CreatePerkCampaignInput {
  title: string;
  platforms: SocialPlatform[];
  categoryId?: string;
  endDate: string;
  coverImageUrl?: string;
  brief: string;
  requirements: CampaignRequirements;
  referenceMaterials?: ReferenceMaterial[];
  perk: {
    title: string;
    quantity: number;
    redeemBy: string;
    minViews?: number;
  };
}

export type DiscoverKind = 'all' | 'cash' | 'perk';
export type DiscoverSort = 'newest' | 'nearest';

export interface DiscoverOptions {
  kind: DiscoverKind;
  sort: DiscoverSort;
  /** The creator's position, for "Nearest to me"; used for the request only. */
  location?: { lat: number; lng: number };
}
