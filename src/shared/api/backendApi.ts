import { SESSION_EXPIRED_EVENT, STAFF_SESSION_EXPIRED_EVENT } from '../auth/sessionEvents';
import { formatCount, formatMoney, type Money } from '../money/money';
import type { ZeyooApi } from './ZeyooApi';
import { clippingApi } from './clippingApi';
import type { ClipTermsUpdate } from './clippingTypes';
import { gamificationApi } from './gamificationApi';
import type { CreatorLevel } from './gamificationTypes';
import type { AdminOutreachMessage, InviteOutcome, MutedBrand, OutreachQuota, OutreachSettings, OutreachThread } from './outreach';
import { readServerSentEvents } from '../ai/sse';
import { ApiError } from './errors';
import type { AreaMatch, CampaignPlace, CampaignPlaces, City, LocalCheckResult, MyLocation, NearbyRangeKm } from './nearbyTypes';
import type { OrganizationSso, SsoDiscovery } from './ssoTypes';
import type {
  AdminApiKey,
  ApiAccessOverview,
  ApiKeyItem,
  ApiRequestLogEntry,
  CreatedApiKey,
  OpenApiPage,
  OrganizationApiAccess,
  WebhookDelivery,
  WebhookEndpoint,
  WebhookEndpointWithSecret,
} from './openApiTypes';
import type {
  AiIdeasResult,
  PlatformSettings,
  FeeOverride,
  BudgetTransfer,
  CampaignRiskAlert,
  PostCountedViews,
  ViewRiskSignal,
  Currencies,
  ApprovalOutcome,
  PayoutPreview,
  PreviewPost,
  AiConnectionTest,
  AiModel,
  AiSettings,
  AiStreamEvent,
  AiStreamOptions,
  CampaignParticipants,
  NotificationType,
  PerkParticipant,
  PerkParticipation,
  PerkVoucher,
  PerksSummary,
  StoreLocation,
  Role,
  TeamMember,
  CampaignApplication,
  CreatorInvitation,
  MyApplication,
  UploadedVideo,
  VideoUploadTicket,
  CodeSent,
  Campaign,
  CampaignCategory,
  CampaignFunding,
  CampaignRequirements,
  CampaignInvitation,
  AdminAuditEntry,
  AdminBilling,
  AdminPage,
  AdminRefundOutcome,
  AdminStaff,
  AdminUserDetail,
  AdminVerification,
  AdminCampaign,
  AdminCategory,
  AdminFunding,
  AdminOrganization,
  AdminOverview,
  AdminUser,
  AdminWithdrawal,
  CampaignReport,
  CreatorProfile,
  Dispute,
  DisputeEvent,
  FraudCase,
  CreatorSubmission,
  NotificationPreferences,
  Session,
  SocialAccount,
  StaffSession,
  Submission,
  SubmissionContent,
  SubmissionHistory,
  SubmissionPost,
  PostPlatform,
  PostViews,
  ReviewDecision,
  ViewTrackingOutcome,
  AdminKycStatus,
  KycStatus,
  WithdrawalQuote,
} from './types';
import { tr } from '@/shared/i18n/translate';

/** The KYC endpoints send money as { amountMinor, currencyCode }; screens use Money. */
interface BackendMoney { amountMinor: number; currencyCode: string }

function toMoney(value: BackendMoney): Money {
  return { minorUnits: value.amountMinor, currency: value.currencyCode };
}

type BackendKycStatus = Omit<
  KycStatus,
  'monthlyLimit' | 'monthlyUsed' | 'monthlyRemaining' | 'instantDailyLimit' | 'instantUsedToday' | 'instantRemainingToday' | 'instantFee'
> & {
  monthlyLimit: BackendMoney;
  monthlyUsed: BackendMoney;
  monthlyRemaining: BackendMoney;
  instantDailyLimit: BackendMoney;
  instantUsedToday: BackendMoney;
  instantRemainingToday: BackendMoney;
  instantFee: { bps: number; minimum: BackendMoney };
};

function mapKycStatus(status: BackendKycStatus): KycStatus {
  return {
    ...status,
    monthlyLimit: toMoney(status.monthlyLimit),
    monthlyUsed: toMoney(status.monthlyUsed),
    monthlyRemaining: toMoney(status.monthlyRemaining),
    instantDailyLimit: toMoney(status.instantDailyLimit),
    instantUsedToday: toMoney(status.instantUsedToday),
    instantRemainingToday: toMoney(status.instantRemainingToday),
    instantFee: { bps: status.instantFee.bps, minimum: toMoney(status.instantFee.minimum) },
  };
}

interface BackendWithdrawalQuote {
  amount: BackendMoney;
  speed: WithdrawalQuote['speed'];
  fee: BackendMoney;
  net: BackendMoney;
  monthlyRemaining: BackendMoney;
  instantRemainingToday: BackendMoney;
}

interface BackendTokens { accessToken: string; refreshToken: string }
interface BackendAccount { id: string; email: string | null; phone?: string | null; type: string; emailVerifiedAt?: string | null; phoneVerifiedAt?: string | null; organizations?: { organizationId: string; name: string }[]; hasCreatorProfile?: boolean }
interface BackendOrganization { id: string; name: string; website?: string | null; industry?: string | null; logoUrl?: string | null; storeAddress?: string | null; storeCity?: string | null; storeCountryCode?: string | null; storeLat?: number | null; storeLng?: number | null; storeTimezone?: string | null }
interface BackendCampaign { id: string; submissionCount?: number; pendingSubmissionCount?: number; title: string; description: string; guidelines?: string | null; platform: string; platforms?: string[]; maxRewardPerCreatorAmount?: number | null; hashtags?: string[]; mentions?: string[]; referenceMaterials?: { name: string; url: string }[]; status: string; currencyCode: string; budgetAmount: number | null; rewardAmount: number | null; kind?: 'CASH' | 'PERK'; perk?: BackendCampaignPerk | null; store?: StoreLocation | null; distanceKm?: number | null; spotsLeft?: number | null; localOnly?: boolean; organization?: { name?: string }; organizationId: string; categoryId?: string | null; startDate?: string; endDate?: string; rewardType?: string; goals?: string | null; audience?: string | null; contentType?: string; coverImageUrl?: string | null; minViewsPerClip?: number | null; maxRewardPerClipAmount?: number | null; requiredCaption?: string | null; autoApproveClips?: boolean; postingOpensAt?: string | null; postingClosesAt?: string | null }
interface BackendFunding { fundingId: string; checkoutUrl?: string | null; amountMinor: number; feeMinor?: number; currencyCode: string; status?: 'PENDING' | 'SUCCEEDED' | 'FAILED' }
interface RequestOptions {
  headers?: Record<string, string>;
  /** Answer null instead of failing when the thing asked for doesn't exist (yet). */
  nullOn404?: boolean;
}
interface BackendCampaignPerk { title: string; details?: string | null; quantity: number; reservedCount: number; minViews?: number | null; redeemBy: string }
interface BackendParticipation {
  id: string; status: string; attempt: number; canRejoin: boolean; joinedAt: string; deadlineAt: string | null; daysLeft: number | null;
  releaseReason: string | null; submissionId: string | null; voucher: { id: string; status: string } | null; campaign: BackendCampaign;
}
interface BackendVoucher {
  id: string; code: string; perkTitle: string; status: string; issuedAt: string; expiresAt: string; redeemedAt: string | null;
  campaign: { id: string; title: string }; brand: { name: string; logoUrl: string | null }; store: StoreLocation | null;
}
interface BackendParticipants {
  quantity: number; claimed: number; rewarded: number; redeemed: number;
  participants: {
    id: string; creatorUserId: string; creator: { displayName: string; username: string; avatarUrl: string | null } | null; status: string;
    joinedAt: string; deadlineAt: string | null; daysLeft: number | null; submissionId: string | null; voucherStatus: string | null;
  }[];
}
interface BackendBilling {
  perksPlan: 'NONE' | 'ACTIVE' | 'PAST_DUE'; perksPrice: Money; monthlySpend: Money; totalFunded: Money;
  paymentMethodLast4?: string; paymentMethodBrand?: string; planEndsAt?: string; walletBalance: Money; cashFeeBps: number;
}
interface BackendProfile { displayName: string; username?: string; avatarUrl?: string | null; headline?: string | null; bio?: string | null; verificationStatus?: string; verificationNote?: string | null }
interface BackendSubmission {
  id: string; campaignId: string; status: string; creatorUserId: string; createdAt?: string;
  revisions?: BackendRevision[];
  reviews?: { revisionId?: string; decision: string; note: string | null; createdAt: string }[];
  creator?: { displayName: string; username: string; avatarUrl: string | null } | null;
  accountVerified?: boolean;
  verifiedPlatforms?: string[];
  /** Only on the creator's own list (/me/submissions). */
  campaign?: { title: string; minViewsPerClip?: number | null; organization?: { name: string } | null } | null;
}
interface BackendRevision {
  id?: string; contentType: string; contentUrl: string; note?: string | null; createdAt?: string;
  /** Missing from servers older than per-platform posts. */
  posts?: { platform: string; url: string }[];
}
interface BackendPayoutPreview {
  posts: {
    platform: string;
    url: string | null;
    views: number | null;
    /** Missing from servers older than counted views. */
    countedViews?: number | null;
    source: 'LIVE' | 'MANUAL' | 'PLATFORM_API' | null;
    capturedAt: string | null;
    unavailableMessage: string | null;
  }[];
  totalViews: number;
  totalCountedViews?: number;
  quote: {
    currencyCode: string;
    rewardType: 'PER_VIEW' | 'FIXED_PER_ITEM';
    rewardMinor: number;
    views: number;
    entitledMinor: number;
    alreadyPaidMinor: number;
    payNowMinor: number;
    capMinor: number | null;
    budgetRemainingMinor: number;
    limitedBy: 'cap' | 'budget' | null;
    paused: boolean;
  };
}

interface BackendApprovalResult {
  currencyCode: string;
  paidNowMinor: number;
  views: number;
  payoutDeferred: boolean;
}

interface BackendSubmissionViews {
  posts: {
    platform: string; url: string | null; views: number; countedViews?: number; likes: number; comments: number; shares: number;
    source: 'MANUAL' | 'PLATFORM_API' | null; capturedAt: string | null;
  }[];
}
interface BackendInvitation {
  id: string; campaignId: string; creatorUserId: string; status: string;
  creator?: { displayName: string; username: string; avatarUrl: string | null } | null;
}
interface BackendSocialAccount { platform: string; handle: string; status: string; verifiedAt?: string | null }
interface BackendCreatorCampaignEarnings {
  campaignId: string; campaignTitle: string; currencyCode: string; views: number; accruedMinor: number; capMinor: number | null; paused: boolean;
  /** Missing from servers older than counted views. */
  countedViews?: number; final?: boolean; finalAt?: string | null;
}
interface BackendPostCountedViews {
  platform: string; views: number; countedViews: number;
  exclusions: { reason: 'PAID_VIEWS' | 'REPEAT_VIEWERS'; views: number }[];
  capturedAt: string; freezesAt: string | null; frozenAt: string | null; nextReadAt: string | null;
}

const ZERO_USD: Money = { minorUnits: 0, currency: 'USD' };

/** Platforms the backend only connects through the platform's own sign-in, never a typed handle. */
const VERIFIED_ONLY_PLATFORMS: readonly string[] = ['instagram', 'tiktok', 'youtube', 'snapchat'];

interface BackendStaff { id: string; email: string; role: StaffSession['role'] }

/**
 * Where a client keeps its session. The app and the back office each have their own
 * refresh cookie (behind `sessionRoutes`) and their own expiry event, so signing out
 * of one never touches the other.
 */
export interface SessionChannel {
  /** The Next route folder holding `refresh` and `session`, e.g. `/api/auth`. */
  routes: string;
  /** Window event fired when this session cannot be renewed. */
  expiredEvent: string;
}

export const APP_SESSION_CHANNEL: SessionChannel = { routes: '/api/auth', expiredEvent: SESSION_EXPIRED_EVENT };

export const STAFF_SESSION_CHANNEL: SessionChannel = {
  routes: '/api/admin-auth',
  expiredEvent: STAFF_SESSION_EXPIRED_EVENT,
};

export function createBackendApi(baseUrl: string, channel: SessionChannel = APP_SESSION_CHANNEL): ZeyooApi {
  const root = baseUrl.replace(/\/$/, '');

  /** The creator's profile together with their connected accounts, which live on their own endpoint. */
  async function readCreatorProfile(): Promise<CreatorProfile> {
    const [profile, accounts] = await Promise.all([
      request<BackendProfile>('GET', '/creator-profile'),
      request<BackendSocialAccount[]>('GET', '/creator-profile/social-accounts'),
    ]);
    return mapCreatorProfile(profile, accounts);
  }
  let accessToken: string | null = null;
  let refreshRequest: Promise<string | null> | null = null;
  let organizationId: string | null = null;
  let organizationName = tr("Your organization");

  function resetSessionContext(): void {
    accessToken = null;
    refreshRequest = null;
    organizationId = null;
    organizationName = tr("Your organization");
  }

  async function refreshAccessToken() {
    const response = await fetch(`${channel.routes}/refresh`, { method: 'POST', cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { accessToken: string };
    accessToken = body.accessToken;
    return accessToken;
  }

  async function token() {
    if (accessToken) return accessToken;
    refreshRequest ??= refreshAccessToken().finally(() => { refreshRequest = null; });
    return refreshRequest;
  }

  /**
   * Pickers hand back a local `data:` URL. Inlining that in a JSON body blows past
   * the API's request-size limit, so it is uploaded as a real file first and the
   * hosted URL is stored instead. Already-hosted URLs pass through untouched.
   */
  async function hostedImageUrl(url: string | undefined): Promise<string | undefined> {
    if (!url?.startsWith('data:')) return url;
    const blob = await (await fetch(url)).blob();
    const form = new FormData();
    form.append('file', blob, 'upload');
    const current = await token();
    const response = await fetch(`${root}/media/uploads/images`, {
      method: 'POST',
      headers: current ? { Authorization: `Bearer ${current}` } : {},
      body: form,
    });
    if (!response.ok) throw await apiError(response);
    return ((await response.json()) as { url: string }).url;
  }

  async function request<T>(method: string, path: string, body?: unknown, authenticate = true, allowRetry = true, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
    if (authenticate) {
      const current = await token();
      if (current) headers.Authorization = `Bearer ${current}`;
    }
    const response = await fetch(`${root}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
    if (response.status === 401 && authenticate && accessToken && allowRetry) {
      accessToken = null;
      const renewed = await refreshAccessToken();
      if (renewed) return request<T>(method, path, body, true, false, options);
    }
    if (response.status === 401 && authenticate && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(channel.expiredEvent));
    }
    if (response.status === 404 && options.nullOn404) return null as T;
    if (!response.ok) throw await apiError(response);
    // Actions that return nothing may still answer 200/201 with an empty body.
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  /**
   * Opens an assistant's server-sent-event stream and forwards each event. Errors
   * before the stream opens (validation, access) throw like any request; failures
   * after it opens arrive as an `error` event. Aborting the signal cancels the run.
   */
  async function streamAssistant<T>(path: string, body: unknown, options: AiStreamOptions<T>, allowRetry = true): Promise<void> {
    const current = await token();
    const response = await fetch(`${root}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...(current ? { Authorization: `Bearer ${current}` } : {}) },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: options.signal,
    });
    if (response.status === 401 && accessToken && allowRetry) {
      accessToken = null;
      if (await refreshAccessToken()) return streamAssistant(path, body, options, false);
    }
    if (response.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event(channel.expiredEvent));
    if (!response.ok) throw await apiError(response);
    if (!response.body) throw new ApiError(tr("The assistant sent no reply."));
    await readServerSentEvents(response.body, (event) => options.onEvent(event as AiStreamEvent<T>));
  }

  async function storeTokens(tokens: BackendTokens): Promise<void> {
    resetSessionContext();
    accessToken = tokens.accessToken;
    await fetch(`${channel.routes}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
  }

  async function establishSession(tokens: BackendTokens): Promise<Session> {
    await storeTokens(tokens);
    const account = await request<BackendAccount>('GET', '/me');
    rememberOrganization(account);
    return mapSession(account);
  }

  async function currentOrganizationId() {
    if (organizationId) return organizationId;
    const account = await request<BackendAccount>('GET', '/me');
    rememberOrganization(account);
    if (!organizationId) throw new Error(tr("Your account is not connected to an organization."));
    return organizationId;
  }

  function rememberOrganization(account: BackendAccount) {
    organizationId = account.organizations?.[0]?.organizationId ?? null;
    organizationName = account.organizations?.[0]?.name ?? organizationName;
  }

  async function listBrandCampaigns() {
    const id = await currentOrganizationId();
    const data = await request<BackendCampaign[]>('GET', `/organizations/${id}/campaigns`);
    return data.map((campaign) => mapCampaign(campaign, organizationName));
  }

  return {
    ...gamificationApi(request),
    ...clippingApi(request),
    resetSession: resetSessionContext,
    async requestStaffCode(email) { return request<CodeSent>('POST', '/admin/auth/code', { email }, false); },
    async verifyStaffCode({ email, code }) {
      await storeTokens(await request<BackendTokens>('POST', '/admin/auth/code/verify', { email, code }, false));
      const staff = await request<BackendStaff>('GET', '/admin/auth/me');
      return { staffId: staff.id, email: staff.email, role: staff.role };
    },
    async requestEmailCode({ email, intent }) { return request<CodeSent>('POST', '/auth/email/code', { email, intent }, false); },
    async verifyEmailCode({ email, code, role }) {
      return establishSession(await request<BackendTokens>('POST', '/auth/email/code/verify', {
        email, code, userType: userTypeOf(role),
      }, false));
    },
    async requestPhoneCode({ phone, intent }) { return request<CodeSent>('POST', '/auth/phone/code', { phone, intent }, false); },
    async verifyPhoneCode({ phone, code, role }) {
      return establishSession(await request<BackendTokens>('POST', '/auth/phone/code/verify', {
        phone, code, userType: userTypeOf(role),
      }, false));
    },
    async oauthSignIn({ provider, idToken, role }) {
      return establishSession(await request<BackendTokens>('POST', `/auth/oauth/${provider}`, {
        idToken, userType: userTypeOf(role),
      }, false));
    },
    async discoverSso(email) { return request<SsoDiscovery>('POST', '/auth/sso/discover', { email }, false); },
    async startSso(input) { return request<{ authorizeUrl: string }>('POST', '/auth/sso/start', input, false); },
    async exchangeSso({ code, codeVerifier }) {
      return establishSession(await request<BackendTokens>('POST', '/auth/sso/exchange', { code, codeVerifier }, false));
    },
    async getOrganizationSso() { return request<OrganizationSso>('GET', `/organizations/${await currentOrganizationId()}/sso`); },
    async addSsoDomain(domain) { return request<OrganizationSso>('POST', `/organizations/${await currentOrganizationId()}/sso/domains`, { domain }); },
    async verifySsoDomain(domainId) { return request<OrganizationSso>('POST', `/organizations/${await currentOrganizationId()}/sso/domains/${domainId}/verify`); },
    async removeSsoDomain(domainId) { return request<OrganizationSso>('DELETE', `/organizations/${await currentOrganizationId()}/sso/domains/${domainId}`); },
    async saveSsoConnection(input) { return request<OrganizationSso>('PUT', `/organizations/${await currentOrganizationId()}/sso/connection`, input); },
    async removeSsoConnection() { return request<OrganizationSso>('DELETE', `/organizations/${await currentOrganizationId()}/sso/connection`); },
    async updateSsoPolicy(input) { return request<OrganizationSso>('PATCH', `/organizations/${await currentOrganizationId()}/sso`, input); },
    async setAdminOrganizationSso({ organizationId, enabled }) { await request('PUT', `/admin/organizations/${organizationId}/sso`, { enabled }); },
    async setupBrand(input) {
      const organization = await request<BackendOrganization>('POST', '/organizations', { ...input, logoUrl: await hostedImageUrl(input.logoUrl) });
      organizationId = organization.id;
      organizationName = organization.name;
      return mapSession(await request<BackendAccount>('GET', '/me'));
    },
    async setupCreator(input) {
      await request('POST', '/creator-profile', { displayName: input.displayName, username: input.username, avatarUrl: await hostedImageUrl(input.avatarUrl) });
      await Promise.all(input.platforms.filter((platform) => !VERIFIED_ONLY_PLATFORMS.includes(platform)).map((platform) => request('POST', '/creator-profile/social-accounts', { platform: platform.toUpperCase(), handle: `@${input.username}` })));
      return mapSession(await request<BackendAccount>('GET', '/me'));
    },
    async getBrandDashboard() {
      // The two totals are extra: if they fail, the dashboard still loads and shows a dash.
      const organization = await currentOrganizationId();
      const [campaigns, performance] = await Promise.all([
        listBrandCampaigns(),
        request<{ totalViews: number; paid: { currencyCode: string; amountMinor: number }[] }>('GET', `/organizations/${organization}/performance`).catch(() => null),
      ]);
      // The dashboard's Cash tab: Perk campaigns have their own tab and figures.
      const cash = campaigns.filter((campaign) => campaign.kind !== 'perk');
      const active = cash.filter((campaign) => campaign.status === 'live');
      return { greetingName: organizationName, stats: [
        { value: String(active.length), label: 'Active Campaigns' },
        { value: String(cash.reduce((sum, campaign) => sum + campaign.pendingSubmissionCount, 0)), label: 'Pending Submissions' },
        { value: performance ? formatCount(performance.totalViews) : '—', label: 'Total Verified Views' },
        { value: performance ? formatPaid(performance.paid) : '—', label: 'Creator Rewards Paid' },
      ], activeCampaigns: active };
    },
    getBrandCampaigns: listBrandCampaigns,
    async getCampaign(campaignId) { return mapCampaign(await request<BackendCampaign>('GET', `/campaigns/${campaignId}`), organizationName); },
    async getCampaignCategories() { return request<CampaignCategory[]>('GET', '/campaign-categories'); },
    async createCampaign(input) {
      const id = await currentOrganizationId();
      const value = await request<BackendCampaign>('POST', `/organizations/${id}/campaigns`, {
        title: input.title, description: describeCampaign(input), guidelines: serializeGuidelines(input.requirements),
        platforms: input.platforms.map((item) => item.toUpperCase()), hashtags: input.requirements.hashtags, mentions: input.requirements.mentions, referenceMaterials: (input.referenceMaterials ?? []).map(({ name, url }) => ({ name, url })), maxRewardPerCreatorAmount: input.perCreatorCap.minorUnits > 0 && input.perCreatorCap.minorUnits < input.budget.minorUnits ? input.perCreatorCap.minorUnits : undefined, contentType: input.contentType.toUpperCase(), categoryId: input.categoryId,
        coverImageUrl: await hostedImageUrl(input.coverImageUrl), visibility: input.visibility === 'private' ? 'PRIVATE' : 'PUBLIC', localOnly: input.localOnly || undefined, startDate: input.startDate ?? new Date().toISOString(), endDate: input.endDate, goals: input.goals?.trim() || undefined, audience: input.audience?.trim() || undefined,
        currencyCode: input.budget.currency, budgetAmount: input.budget.minorUnits, rewardType: input.rewardType === 'per_item' ? 'FIXED_PER_ITEM' : 'PER_VIEW', rewardAmount: input.ratePerThousandViews.minorUnits,
        ...(input.clipTerms ? toClipTermsBody(input.clipTerms) : {}),
      });
      return mapCampaign(value, organizationName);
    },
    async getCampaignFunding(campaignId) {
      const value = await request<BackendFunding | null>('GET', `/campaigns/${campaignId}/funding`);
      return value ? mapFunding(value) : null;
    },
    async fundCampaign({ campaignId, amount, client }) {
      return mapFunding(await request<BackendFunding>('POST', `/campaigns/${campaignId}/funding`, { amountMinor: amount.minorUnits, client }));
    },
    async fundCampaignFromWallet({ campaignId, amount }) {
      return mapFunding(await request<BackendFunding>('POST', `/campaigns/${campaignId}/funding/wallet`, { amountMinor: amount.minorUnits }));
    },
    async getMovableBudget(campaignId) {
      const [{ movableMinor }, campaign] = await Promise.all([
        request<{ movableMinor: number }>('GET', `/campaigns/${campaignId}/budget-transfers/movable`),
        request<BackendCampaign>('GET', `/campaigns/${campaignId}`),
      ]);
      return { minorUnits: movableMinor, currency: campaign.currencyCode };
    },
    async moveCampaignBudget({ campaignId, amount, toCampaignId, reason }) {
      return mapBudgetTransfer(await request<BackendBudgetTransfer>('POST', `/campaigns/${campaignId}/budget-transfers`, { amountMinor: amount.minorUnits, toCampaignId, reason }));
    },
    async getBudgetTransfers(campaignId) {
      return (await request<BackendBudgetTransfer[]>('GET', `/campaigns/${campaignId}/budget-transfers`)).map(mapBudgetTransfer);
    },
    async getCampaignRiskAlerts(campaignId) {
      const alerts = await request<(Omit<CampaignRiskAlert, 'level'> & { level: 'LOW' | 'MEDIUM' | 'HIGH' })[]>('GET', `/campaigns/${campaignId}/risk-alerts`);
      return alerts.map((alert) => ({ ...alert, level: alert.level.toLowerCase() as CampaignRiskAlert['level'] }));
    },
    async getCurrencies() { return request<Currencies>('GET', '/currencies'); },
    async setCampaignStatus({ campaignId, status }) {
      if (status === 'draft') throw new Error(tr("Published campaigns cannot be returned to draft."));
      return mapCampaign(await request<BackendCampaign>('POST', `/campaigns/${campaignId}/${status === 'live' ? 'publish' : 'close'}`), organizationName);
    },
    async getDiscoverCampaigns(options) {
      const query = new URLSearchParams({ kind: (options?.kind ?? 'all').toUpperCase(), sort: (options?.sort ?? 'newest').toUpperCase() });
      // The position goes in a header, not the URL, so it never lands in access logs.
      const headers = options?.location ? { 'X-Client-Location': `${options.location.lat},${options.location.lng}` } : undefined;
      const campaigns = await request<BackendCampaign[]>('GET', `/campaigns/discover?${query}`, undefined, true, true, { headers });
      return campaigns.map((item) => mapCampaign(item, item.organization?.name ?? 'Brand'));
    },
    async createPerkCampaign(input) {
      const id = await currentOrganizationId();
      const value = await request<BackendCampaign>('POST', `/organizations/${id}/campaigns`, {
        kind: 'PERK',
        title: input.title,
        description: input.brief,
        guidelines: serializeGuidelines(input.requirements),
        platforms: input.platforms.map((item) => item.toUpperCase()),
        hashtags: input.requirements.hashtags,
        mentions: input.requirements.mentions,
        referenceMaterials: (input.referenceMaterials ?? []).map(({ name, url }) => ({ name, url })),
        contentType: 'UGC',
        categoryId: input.categoryId,
        coverImageUrl: await hostedImageUrl(input.coverImageUrl),
        endDate: input.endDate,
        perk: { title: input.perk.title, quantity: input.perk.quantity, redeemBy: input.perk.redeemBy, minViews: input.perk.minViews },
      });
      return mapCampaign(value, organizationName);
    },
    async subscribeAndPublish(campaignId) {
      const result = await request<
        | { status: 'PUBLISHED' }
        | { status: 'REQUIRES_ACTION'; confirmUrl: string | null }
        | { status: 'CHECKOUT'; checkoutUrl: string }
      >('POST', `/campaigns/${campaignId}/subscribe-and-publish`, { client: 'web' });
      if (result.status === 'PUBLISHED') return { status: 'published' };
      if (result.status === 'CHECKOUT') return { status: 'checkout', url: result.checkoutUrl };
      if (!result.confirmUrl) throw new ApiError(tr("Your bank needs to confirm this payment. Try again in a moment."));
      return { status: 'confirm', url: result.confirmUrl };
    },
    async getCities() { return request<City[]>('GET', '/nearby/cities'); },
    async searchAreas(query, language, session) {
      const found = await request<{ provider: 'GOOGLE' | 'LIST'; results: AreaMatch[] }>('GET', `/nearby/areas?${new URLSearchParams({ q: query, lang: language, session })}`);
      return { provider: found.provider === 'GOOGLE' ? 'google' : 'list', results: found.results };
    },
    async getMyLocation() { return mapMyLocation(await request<BackendMyLocation>('GET', '/me/location')); },
    async setHomeArea({ cityId, placeId }, session, settings) { return mapMyLocation(await request<BackendMyLocation>('PUT', '/me/location', { source: 'CITY', ...(placeId ? { placeId, session } : { cityId }), ...settings })); },
    async updateLocationSettings(settings) { return mapMyLocation(await request<BackendMyLocation>('PATCH', '/me/location', settings)); },
    async forgetMyLocation() { await request<void>('DELETE', '/me/location'); },
    async getNearbyCampaigns({ rangeKm, kind }) {
      const query = new URLSearchParams({ kind: kind.toUpperCase(), ...(rangeKm ? { rangeKm: String(rangeKm) } : {}) });
      const feed = await request<BackendNearbyFeed>('GET', `/nearby/campaigns?${query}`);
      return {
        rangeKm: feed.rangeKm as NearbyRangeKm,
        source: feed.source === 'DEVICE' ? 'device' : 'city',
        city: feed.city,
        campaigns: feed.campaigns.map((item) => ({
          ...mapCampaign(item, item.organization?.name ?? 'Brand'),
          approxDistanceKm: item.approxDistanceKm,
          inArea: item.inArea,
        })),
      };
    },
    async getCampaignPlaces(campaignId) { return mapPlaces(await request<BackendCampaignPlaces>('GET', `/campaigns/${campaignId}/places`)); },
    async replaceCampaignPlaces(campaignId, places) {
      const body = { places: places.map(({ label, address, lat, lng, radiusMeters, googlePlaceId }) => ({ label, address, lat, lng, radiusMeters, googlePlaceId })) };
      return mapPlaces(await request<BackendCampaignPlaces>('PUT', `/campaigns/${campaignId}/places`, body));
    },
    async checkLocalAccess(campaignId) {
      const result = await request<BackendLocalCheck>('POST', `/campaigns/${campaignId}/local-check`, {});
      return { passed: result.passed, reason: result.reason.toLowerCase() as LocalCheckResult['reason'], attemptsLeft: result.attemptsLeft, validUntil: result.validUntil ?? undefined };
    },
    async participate(campaignId) { return mapParticipation(await request<BackendParticipation>('POST', `/campaigns/${campaignId}/participation`)); },
    async getMyParticipation(campaignId) {
      // Not joined yet is an ordinary answer here, not an error.
      const value = await request<BackendParticipation | null>('GET', `/campaigns/${campaignId}/participation`, undefined, true, true, { nullOn404: true });
      return value ? mapParticipation(value) : null;
    },
    async leaveParticipation(campaignId) { await request<void>('DELETE', `/campaigns/${campaignId}/participation`); },
    async getMyParticipations() { return (await request<BackendParticipation[]>('GET', '/me/participations')).map(mapParticipation); },
    async getMyVouchers() { return (await request<BackendVoucher[]>('GET', '/me/vouchers')).map(mapVoucher); },
    async getVoucher(voucherId) { return mapVoucher(await request<BackendVoucher>('GET', `/vouchers/${voucherId}`)); },
    async redeemVoucher(voucherId) { return mapVoucher(await request<BackendVoucher>('POST', `/vouchers/${voucherId}/redeem`)); },
    async getCampaignParticipants(campaignId) { return mapParticipants(await request<BackendParticipants>('GET', `/campaigns/${campaignId}/participants`)); },
    async getPerksSummary() { const id = await currentOrganizationId(); return request<PerksSummary>('GET', `/organizations/${id}/perks/summary`); },
    async updateStoreLocation(input) { const id = await currentOrganizationId(); await request('PUT', `/organizations/${id}/store`, input); },
    async getCampaignSubmissions(campaignId) {
      const [submissions, earnings] = await Promise.all([
        request<BackendSubmission[]>('GET', `/campaigns/${campaignId}/submissions`),
        request<BackendCampaignEarnings>('GET', `/campaigns/${campaignId}/earnings`),
      ]);
      return submissions.map((submission) => withEarnings(mapSubmission(submission), submission.creatorUserId, earnings));
    },
    async deleteAccount() { await request<void>('DELETE', '/me/account', { confirmation: 'DELETE' }); },
    async getCommunitySubmissions(campaignId) {
      const data = await request<BackendCommunitySubmission[]>('GET', `/campaigns/${campaignId}/community-submissions`);
      return data.map((item) => ({
        id: item.id,
        creatorName: item.creator?.displayName ?? 'Creator',
        creatorHandle: item.creator?.username ? `@${item.creator.username}` : (item.creator?.displayName ?? 'Creator'),
        avatarUrl: item.creator?.avatarUrl ?? undefined,
        posts: item.posts.map((post) => ({ platform: postPlatform(post.platform), url: post.url })),
        views: item.views,
      }));
    },
    async getSubmissionHistory(submissionId) {
      return mapSubmissionHistory(await request<BackendSubmission>('GET', `/submissions/${submissionId}`));
    },
    async getSubmissionViews(submissionId) {
      const data = await request<BackendSubmissionViews>('GET', `/submissions/${submissionId}/views`);
      return data.posts.map((item): PostViews => ({
        platform: postPlatform(item.platform),
        url: item.url ?? undefined,
        views: item.views,
        countedViews: item.countedViews ?? item.views,
        likes: item.likes,
        comments: item.comments,
        shares: item.shares,
        source: item.source === 'MANUAL' ? 'manual' : item.source === 'PLATFORM_API' ? 'platform' : undefined,
        capturedAt: item.capturedAt ?? undefined,
      }));
    },
    async recordSubmissionViews({ submissionId, platform, views }) {
      return toTrackingOutcome(
        await request<BackendTrackingResult>('POST', `/submissions/${submissionId}/views`, { views, platform: platform?.toUpperCase() }),
      );
    },
    async syncSubmissionViews(submissionId) {
      return toTrackingOutcome(await request<BackendTrackingResult>('POST', `/submissions/${submissionId}/views/sync`));
    },
    async getPayoutPreview(submissionId) {
      return mapPayoutPreview(
        await request<BackendPayoutPreview>('GET', `/submissions/${submissionId}/payout-preview`),
      );
    },
    async approveSubmission(submissionId) {
      return toApprovalOutcome(
        await request<BackendApprovalResult>('POST', `/submissions/${submissionId}/approve`, {}),
      );
    },
    async payForNewViews(submissionId) {
      return toApprovalOutcome(await request<BackendApprovalResult>('POST', `/submissions/${submissionId}/pay`));
    },
    async reviewSubmission({ submissionId, decision, reason }) { return mapSubmission(await request<BackendSubmission>('POST', `/submissions/${submissionId}/review`, { decision: REVIEW_DECISION[decision], note: reason })); },
    async getMySubmissions() {
      const [submissions, earnings] = await Promise.all([
        request<BackendSubmission[]>('GET', '/me/submissions'),
        request<BackendCreatorCampaignEarnings[]>('GET', '/me/campaign-earnings'),
      ]);
      return submissions.map((submission) => {
        const mine = withCreatorEarnings(mapSubmission(submission), earnings);
        const campaign = submission.campaign;
        return {
          ...mine,
          campaignTitle: campaign?.title ?? mine.campaignTitle,
          brandName: campaign?.organization?.name ?? mine.brandName,
          isClip: campaign?.minViewsPerClip != null,
        };
      });
    },
    async getMyCountedViews(campaignId) {
      const posts = await request<BackendPostCountedViews[]>('GET', `/me/campaigns/${campaignId}/counted-views`);
      return posts.map((post): PostCountedViews => ({
        platform: postPlatform(post.platform),
        views: post.views,
        countedViews: post.countedViews,
        exclusions: post.exclusions.map((item) => ({
          reason: item.reason === 'PAID_VIEWS' ? 'paid_views' : 'repeat_viewers',
          views: item.views,
        })),
        capturedAt: post.capturedAt,
        freezesAt: post.freezesAt ?? undefined,
        frozenAt: post.frozenAt ?? undefined,
        nextReadAt: post.nextReadAt ?? undefined,
      }));
    },
    async submitParticipation({ campaignId, acceptedTerms, ...content }) { return { ...mapSubmission(await request<BackendSubmission>('POST', `/campaigns/${campaignId}/submissions`, { ...toContentBody(content), acceptedTerms })), campaignTitle: 'Campaign', brandName: 'Brand', cap: ZERO_USD, capReached: false, earningsFinal: false, isClip: false }; },
    async resubmitSubmission({ submissionId, ...content }) { return { ...mapSubmission(await request<BackendSubmission>('POST', `/submissions/${submissionId}/revisions`, toContentBody(content))), campaignTitle: 'Campaign', brandName: 'Brand', cap: ZERO_USD, capReached: false, earningsFinal: false, isClip: false }; },
    async startVideoUpload({ contentType, size, purpose }) { return request<VideoUploadTicket>('POST', '/media/uploads/videos', { contentType, size, purpose }); },
    async completeVideoUpload(uploadId) { return request<UploadedVideo>('POST', `/media/uploads/videos/${uploadId}/complete`); },
    async updateCampaign({ campaignId, title, brief, goals, audience, contentRules, hashtags, mentions, endDate, localOnly, clipTerms }) {
      const value = await request<BackendCampaign>('PATCH', `/campaigns/${campaignId}`, {
        title: title?.trim(), description: brief?.trim(), goals: goals?.trim(), audience: audience?.trim(),
        guidelines: contentRules ? serializeGuidelines({ contentRules, hashtags: [], mentions: [] }) : undefined,
        hashtags, mentions, endDate, localOnly,
        ...(clipTerms ? toClipTermsBody(clipTerms) : {}),
      });
      return mapCampaign(value, value.organization?.name ?? 'Brand');
    },
    async getCampaignReportCsv(campaignId) {
      const current = await token();
      const response = await fetch(`${root}/campaigns/${campaignId}/report/csv`, {
        headers: current ? { Authorization: `Bearer ${current}` } : {},
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(tr("Could not export the report (status {status}).", { status: response.status }));
      return response.text();
    },
    async inviteTeamMember({ email, role }) {
      await request('POST', `/organizations/${await currentOrganizationId()}/members`, { email: email.trim(), role: role === 'Owner' ? 'OWNER' : 'MEMBER' });
    },
    async updateTeamMemberRole({ memberId, role }) {
      await request('PATCH', `/organizations/${await currentOrganizationId()}/members/${memberId}`, { role: role === 'Owner' ? 'OWNER' : 'MEMBER' });
    },
    async removeTeamMember(memberId) {
      await request('DELETE', `/organizations/${await currentOrganizationId()}/members/${memberId}`);
    },
    async getMyApplications() { return (await request<BackendApplication[]>('GET', '/me/applications')).map(mapMyApplication); },
    async applyToCampaign({ campaignId, message }) { return mapMyApplication(await request<BackendApplication>('POST', `/campaigns/${campaignId}/applications`, { acceptedTerms: true, message: message?.trim() || undefined })); },
    async withdrawApplication(applicationId) { await request('POST', `/applications/${applicationId}/withdraw`); },
    async getCampaignApplications(campaignId) { return (await request<BackendApplication[]>('GET', `/campaigns/${campaignId}/applications`)).map(mapCampaignApplication); },
    async reviewApplication({ applicationId, approve }) { await request('POST', `/applications/${applicationId}/${approve ? 'approve' : 'decline'}`); },
    async getMyInvitations() { return (await request<BackendCreatorInvitation[]>('GET', '/me/invitations')).map(mapCreatorInvitation); },
    async declineInvitation(invitationId) { await request('POST', `/me/invitations/${invitationId}/decline`); },
    async getBrandProfile() {
      const id = await currentOrganizationId();
      const [organization, team] = await Promise.all([
        request<BackendOrganization>('GET', `/organizations/${id}`),
        request<BackendMember[]>('GET', `/organizations/${id}/members`),
      ]);
      return { organizationName: organization.name, website: organization.website ?? undefined, industry: organization.industry ?? undefined, logoUrl: organization.logoUrl ?? undefined, store: storeOf(organization), teamMembers: team.map(mapMember) };
    },
    async updateBrandProfile(input) {
      const id = await currentOrganizationId();
      const organization = await request<BackendOrganization>('PATCH', `/organizations/${id}`, { ...input, logoUrl: await hostedImageUrl(input.logoUrl) });
      organizationName = organization.name;
      return { organizationName: organization.name, website: organization.website ?? undefined, industry: organization.industry ?? undefined, logoUrl: organization.logoUrl ?? undefined, store: storeOf(organization), teamMembers: [] };
    },
    getCreatorProfile: readCreatorProfile,
    async updateProfile(input) { await request('PATCH', '/creator-profile', { displayName: input.displayName, username: input.username, bio: input.bio, avatarUrl: await hostedImageUrl(input.avatarUrl) }); return readCreatorProfile(); },
    async startVerification() { await request('POST', '/creator-profile/verification'); return readCreatorProfile(); },
    async startPlatformConnection({ platform, client }) {
      return request<{ authorizationUrl: string }>('POST', `/me/social-connections/${platform}/start`, { client });
    },
    async completePlatformConnection({ code, state }) {
      await request('POST', '/me/social-connections/complete', { code, state });
      return await readCreatorProfile();
    },
    async connectSocial(platform) { await request('POST', '/creator-profile/social-accounts', { platform: platform.toUpperCase(), handle: platform }); return await readCreatorProfile(); },
    async getCreatorPublicProfile(creatorId) {
      const creator = await request<BackendProfile & { userId: string; country?: string | null; socialAccounts?: BackendSocialAccount[]; trackRecord: { campaignsJoined: number; approvedSubmissions: number; memberSince: string } }>('GET', `/creators/${creatorId}`);
      return {
        id: creator.userId,
        displayName: creator.displayName,
        handle: creator.username ? `@${creator.username}` : '',
        avatarUrl: creator.avatarUrl ?? undefined,
        headline: creator.headline ?? undefined,
        bio: creator.bio ?? undefined,
        country: creator.country ?? undefined,
        verified: creator.verificationStatus === 'VERIFIED',
        accounts: (creator.socialAccounts ?? []).map((account) => ({ platform: platform(account.platform), handle: account.handle, verified: Boolean(account.verifiedAt) })),
        trackRecord: creator.trackRecord,
      };
    },
    async getCreatorDirectory(filter) {
      const query = new URLSearchParams();
      if (filter?.platform) query.set('platform', filter.platform.toUpperCase());
      if (filter?.verifiedOnly) query.set('verifiedOnly', 'true');
      const path = query.size ? `/creators?${query}` : '/creators';
      return (await request<(BackendProfile & { userId: string; level?: CreatorLevel; featured?: boolean; socialAccounts?: BackendSocialAccount[] })[]>('GET', path)).map((creator) => ({ id: creator.userId, handle: creator.username ? `@${creator.username}` : creator.headline ?? creator.displayName, displayName: creator.displayName, avatarUrl: creator.avatarUrl ?? undefined, platforms: (creator.socialAccounts ?? []).map((account) => platform(account.platform)), categories: [], followers: 0, averageViews: 0, verified: creator.verificationStatus === 'VERIFIED', level: creator.level ?? 'STARTER', featured: creator.featured ?? false })); },
    async inviteCreator({ campaignId, creatorId, email, note }) {
      const target = creatorId ? { creatorUserId: creatorId } : { creatorEmail: email };
      return request<InviteOutcome>('POST', `/campaigns/${campaignId}/invitations`, note ? { ...target, note } : target);
    },
    async getCampaignOutreach(campaignId) { return request<OutreachThread[]>('GET', `/campaigns/${campaignId}/outreach`); },
    async getBrandOutreachThread(campaignId, invitationId) { return request<OutreachThread>('GET', `/campaigns/${campaignId}/outreach/${invitationId}`); },
    async sendOutreachFollowUp(campaignId, invitationId) { return request<OutreachThread>('POST', `/campaigns/${campaignId}/outreach/${invitationId}/follow-up`); },
    async respondToOfferAsBrand({ campaignId, invitationId, offerId, ...body }) {
      return request<OutreachThread>('POST', `/campaigns/${campaignId}/outreach/${invitationId}/offers/${offerId}/respond`, body);
    },
    async getOutreachQuota() { return request<OutreachQuota>('GET', `/organizations/${await currentOrganizationId()}/outreach/quota`); },
    async getMyOffers() { return request<OutreachThread[]>('GET', '/me/outreach'); },
    async getMyOffer(invitationId) { return request<OutreachThread>('GET', `/me/outreach/${invitationId}`); },
    async respondToOffer({ invitationId, offerId, ...body }) {
      return request<OutreachThread>('POST', `/me/outreach/${invitationId}/offers/${offerId}/respond`, body);
    },
    async getOutreachSettings() { return request<OutreachSettings>('GET', '/me/outreach-settings'); },
    async updateOutreachSettings(input) { return request<OutreachSettings>('PATCH', '/me/outreach-settings', input); },
    async getMutedBrands() { return request<MutedBrand[]>('GET', '/me/outreach-mutes'); },
    async muteBrand(organizationId) { await request('POST', '/me/outreach-mutes', { organizationId }); },
    async unmuteBrand(organizationId) { await request('DELETE', `/me/outreach-mutes/${organizationId}`); },
    async getAdminOutreachMessages(filter) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filter)) if (value) params.set(key, String(value));
      return request<AdminPage<AdminOutreachMessage>>('GET', `/admin/outreach/messages?${params.toString()}`);
    },
    async getAdminOutreachThread(invitationId) { return request<OutreachThread>('GET', `/admin/outreach/threads/${invitationId}`); },
    async getCampaignInvitations(campaignId) {
      return (await request<BackendInvitation[]>('GET', `/campaigns/${campaignId}/invitations`)).map(mapInvitation);
    },
    async revokeInvitation({ campaignId, invitationId }) {
      await request('DELETE', `/campaigns/${campaignId}/invitations/${invitationId}`);
    },
    async getNotifications() { return (await request<{ id: string; type: string; title: string; body: string; createdAt: string; readAt?: string | null; link?: string | null }[]>('GET', '/me/notifications')).map((item) => ({ id: item.id, type: notificationType(item.type), title: item.title, body: item.body, date: item.createdAt, read: Boolean(item.readAt), link: item.link ?? undefined })); },
    async markNotificationsRead() { await request('POST', '/me/notifications/read-all'); return this.getNotifications(); },
    async getNotificationPreferences() {
      return pickNotificationPreferences(await request<NotificationPreferences>('GET', '/me/notification-preferences'));
    },
    async updateNotificationPreferences(prefs) {
      const saved = await request<NotificationPreferences>('PATCH', '/me/notification-preferences', pickNotificationPreferences(prefs));
      return pickNotificationPreferences(saved);
    },
    async getWallet() { return request('GET', '/me/wallet'); },
    async getLedger() { return request('GET', '/me/ledger'); },
    async connectPayout() { return request('POST', '/me/payout/connect'); },
    async requestWithdrawal({ amount, speed = 'STANDARD' }) { await request('POST', '/me/withdrawals', { amountMinor: amount.minorUnits, currencyCode: amount.currency, speed }); return this.getWallet(); },
    async getKycStatus() { return mapKycStatus(await request<BackendKycStatus>('GET', '/me/kyc')); },
    async quoteWithdrawal({ amount, speed = 'STANDARD' }) {
      const query = new URLSearchParams({ amountMinor: String(amount.minorUnits), currencyCode: amount.currency, speed });
      const quote = await request<BackendWithdrawalQuote>('GET', `/me/withdrawals/quote?${query.toString()}`);
      return {
        amount: toMoney(quote.amount),
        speed: quote.speed,
        fee: toMoney(quote.fee),
        net: toMoney(quote.net),
        monthlyRemaining: toMoney(quote.monthlyRemaining),
        instantRemainingToday: toMoney(quote.instantRemainingToday),
      };
    },
    async getBrandLedger() { const id = await currentOrganizationId(); return request('GET', `/organizations/${id}/ledger`); },
    async getBrandBilling() {
      const id = await currentOrganizationId();
      const billing = await request<BackendBilling>('GET', `/organizations/${id}/billing`);
      return {
        perksPlan: billing.perksPlan === 'ACTIVE' ? 'active' : billing.perksPlan === 'PAST_DUE' ? 'past_due' : 'none',
        perksPrice: billing.perksPrice,
        monthlySpend: billing.monthlySpend,
        totalFunded: billing.totalFunded,
        paymentMethodLast4: billing.paymentMethodLast4,
        paymentMethodBrand: billing.paymentMethodBrand,
        cashFeeBps: billing.cashFeeBps,
        planEndsAt: billing.planEndsAt,
        walletBalance: billing.walletBalance,
      };
    },
    async topUpWallet(amount) {
      const id = await currentOrganizationId();
      const topUp = await request<{ amountMinor: number; currencyCode: string; status: 'PENDING' | 'SUCCEEDED' | 'FAILED'; checkoutUrl: string | null }>('POST', `/organizations/${id}/wallet/top-ups`, { amountMinor: amount.minorUnits, client: 'web' });
      return {
        status: topUp.status === 'SUCCEEDED' ? 'succeeded' : topUp.status === 'FAILED' ? 'failed' : 'pending',
        amount: { minorUnits: topUp.amountMinor, currency: topUp.currencyCode },
        checkoutUrl: topUp.checkoutUrl ?? undefined,
      };
    },
    async subscribeToPerks() {
      const id = await currentOrganizationId();
      const result = await request<{ url: string }>('POST', `/organizations/${id}/subscription/checkout`, { client: 'web' });
      return { checkoutUrl: result.url };
    },
    async cancelBillingPlan() { const id = await currentOrganizationId(); return request<{ planEndsAt: string }>('POST', `/organizations/${id}/subscription/cancel`); },
    async resumeBillingPlan() { const id = await currentOrganizationId(); await request('POST', `/organizations/${id}/subscription/resume`); },
    async setBrandPaymentMethod() { const id = await currentOrganizationId(); return request('POST', `/organizations/${id}/payment-methods`); },
    async getDisputes() { return (await request<BackendDispute[]>('GET', '/disputes')).map(mapDispute); },
    async escalateDispute(disputeId) { return mapDispute(await request<BackendDispute>('POST', `/disputes/${disputeId}/escalate`)); },
    async getDispute(disputeId) { return mapDispute(await request<BackendDispute>('GET', `/disputes/${disputeId}`)); },
    async openDispute(input) {
      return mapDispute(await request<BackendDispute>('POST', '/disputes', { subjectType: input.subjectType.toUpperCase(), subjectId: input.subjectId, reason: input.reason }));
    },
    async sendDisputeMessage({ disputeId, message }) {
      return mapDispute(await request<BackendDispute>('POST', `/disputes/${disputeId}/messages`, { message }));
    },
    async getCampaignFraudCases(campaignId) {
      return (await request<BackendFraudCase[]>('GET', `/campaigns/${campaignId}/fraud-cases`)).map(mapFraudCase);
    },
    async getMyFraudCases() { return (await request<BackendFraudCase[]>('GET', '/me/fraud-cases')).map(mapFraudCase); },
    async flagCreator({ campaignId, creatorId, level, note }) {
      return mapFraudCase(await request<BackendFraudCase>('POST', `/campaigns/${campaignId}/fraud-cases`, { creatorUserId: creatorId, level: level.toUpperCase(), note }));
    },
    async closeFraudCase({ caseId, action }) {
      return mapFraudCase(await request<BackendFraudCase>('POST', `/fraud-cases/${caseId}/${action === 'confirm' ? 'resolve' : 'dismiss'}`));
    },
    async getCampaignReport(campaignId) { return mapReport(await request<BackendReport>('GET', `/campaigns/${campaignId}/report`)); },
    async getAdminOverview() { return request<AdminOverview>('GET', '/admin/overview'); },
    async getAdminUsers(query) {
      const params = new URLSearchParams();
      if (query.search) params.set('search', query.search);
      if (query.type) params.set('type', query.type);
      if (query.status) params.set('status', query.status);
      if (query.page) params.set('page', String(query.page));
      return request<AdminPage<AdminUser>>('GET', `/admin/users?${params.toString()}`);
    },
    async getAdminUserDetail(userId) { return request<AdminUserDetail>('GET', `/admin/users/${userId}`); },
    async getAdminVerifications(page = 1) { return request<AdminPage<AdminVerification>>('GET', `/admin/verifications?page=${page}`); },
    async reviewAdminVerification({ userId, approve, note }) {
      await request('POST', `/admin/verifications/${userId}/${approve ? 'approve' : 'reject'}`, approve ? undefined : { note });
    },
    async getAdminStaff() { return request<AdminStaff[]>('GET', '/admin/staff'); },
    async addAdminStaff({ email, role }) { await request('POST', '/admin/staff', { email, role }); },
    async setAdminStaffRole({ staffId, role }) { await request('POST', `/admin/staff/${staffId}/role`, { role }); },
    async setAdminStaffActive({ staffId, active }) {
      await request('POST', `/admin/staff/${staffId}/${active ? 'reactivate' : 'deactivate'}`);
    },
    async getAdminBilling() { return request<AdminBilling>('GET', '/admin/billing'); },
    async refundAdminCampaign(campaignId) { return request<AdminRefundOutcome>('POST', `/admin/campaigns/${campaignId}/refund`); },
    async setAdminUserSuspended({ userId, suspended }) {
      await request('POST', `/admin/users/${userId}/${suspended ? 'suspend' : 'reactivate'}`);
    },
    async getAdminOrganizations(page = 1) { return request<AdminPage<AdminOrganization>>('GET', `/admin/organizations?page=${page}`); },
    async getAdminCampaigns(query) {
      const params = new URLSearchParams();
      if (query.status) params.set('status', query.status);
      if (query.search) params.set('search', query.search);
      if (query.page) params.set('page', String(query.page));
      return request<AdminPage<AdminCampaign>>('GET', `/admin/campaigns?${params.toString()}`);
    },
    async closeAdminCampaign(campaignId) { await request('POST', `/admin/campaigns/${campaignId}/close`); },
    async getAdminFundings(page = 1) { return request<AdminPage<AdminFunding>>('GET', `/admin/fundings?page=${page}`); },
    async getAdminCreatorKyc(userId) {
      const status = await request<BackendKycStatus & { override: AdminKycStatus['override'] }>('GET', `/admin/creators/${userId}/kyc`);
      return { ...mapKycStatus(status), override: status.override };
    },
    async recordAdminKycDocumentCheck({ userId, documentType, mawthooqLicenceNumber }) {
      await request('PUT', `/admin/creators/${userId}/kyc/document-check`, { documentType, mawthooqLicenceNumber });
    },
    async clearAdminKycDocumentCheck(userId) { await request('DELETE', `/admin/creators/${userId}/kyc/document-check`); },
    async setAdminKycLimits({ userId, monthlyLimitSar, instantDailyLimitSar, note }) {
      await request('PUT', `/admin/creators/${userId}/kyc/limits`, { monthlyLimitSar, instantDailyLimitSar, note });
    },
    async getAdminWithdrawals(scope, page = 1) { return request<AdminPage<AdminWithdrawal>>('GET', `/admin/withdrawals?scope=${scope}&page=${page}`); },
    async decideAdminWithdrawal({ withdrawalId, action, reason }) {
      await request('POST', `/admin/withdrawals/${withdrawalId}/${action}`, action === 'hold' ? { reason } : undefined);
    },
    async getAdminCategories() { return request<AdminCategory[]>('GET', '/admin/categories'); },
    async getPlatformSettings() { return request<PlatformSettings>('GET', '/admin/settings/platform'); },
    async updatePlatformSettings(input) { return request<PlatformSettings>('PUT', '/admin/settings/platform', input); },
    // Open API (Settings → API).
    openApiDocsUrl() { return `${root.replace(/\/v1$/, '')}/public/v1/docs`; },
    async getApiAccess() { return request<ApiAccessOverview>('GET', `/organizations/${await currentOrganizationId()}/api-access`); },
    async getApiKeys() { return request<ApiKeyItem[]>('GET', `/organizations/${await currentOrganizationId()}/api-keys`); },
    async createApiKey({ name, scopes }) {
      return request<CreatedApiKey>('POST', `/organizations/${await currentOrganizationId()}/api-keys`, { name: name.trim(), scopes });
    },
    async revokeApiKey(apiKeyId) { await request('DELETE', `/organizations/${await currentOrganizationId()}/api-keys/${apiKeyId}`); },
    async getWebhookEndpoints() { return request<WebhookEndpoint[]>('GET', `/organizations/${await currentOrganizationId()}/webhooks`); },
    async createWebhookEndpoint({ url, description, events }) {
      return request<WebhookEndpointWithSecret>('POST', `/organizations/${await currentOrganizationId()}/webhooks`, {
        url: url.trim(), description: description?.trim() || undefined, events,
      });
    },
    async updateWebhookEndpoint({ endpointId, ...change }) {
      return request<WebhookEndpoint>('PATCH', `/organizations/${await currentOrganizationId()}/webhooks/${endpointId}`, change);
    },
    async deleteWebhookEndpoint(endpointId) { await request('DELETE', `/organizations/${await currentOrganizationId()}/webhooks/${endpointId}`); },
    async rotateWebhookSecret(endpointId) {
      return request<WebhookEndpointWithSecret>('POST', `/organizations/${await currentOrganizationId()}/webhooks/${endpointId}/rotate-secret`);
    },
    async sendWebhookTest(endpointId) { await request('POST', `/organizations/${await currentOrganizationId()}/webhooks/${endpointId}/test`); },
    async getWebhookDeliveries({ endpointId, status, page }) {
      const params = new URLSearchParams();
      if (endpointId) params.set('endpointId', endpointId);
      if (status) params.set('status', status);
      if (page) params.set('page', String(page));
      const query = params.toString();
      return request<OpenApiPage<WebhookDelivery>>('GET', `/organizations/${await currentOrganizationId()}/webhooks/deliveries${query ? `?${query}` : ''}`);
    },
    async retryWebhookDelivery(deliveryId) {
      await request('POST', `/organizations/${await currentOrganizationId()}/webhooks/deliveries/${deliveryId}/retry`);
    },
    async getAdminApiKeys({ status, search, page }) {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (search?.trim()) params.set('search', search.trim());
      if (page) params.set('page', String(page));
      const query = params.toString();
      return request<OpenApiPage<AdminApiKey>>('GET', `/admin/api-keys${query ? `?${query}` : ''}`);
    },
    async getAdminApiKeyRequests(apiKeyId, page = 1) {
      return request<OpenApiPage<ApiRequestLogEntry>>('GET', `/admin/api-keys/${apiKeyId}/requests?page=${page}`);
    },
    async revokeAdminApiKey(apiKeyId) { await request('POST', `/admin/api-keys/${apiKeyId}/revoke`); },
    async getOrganizationApiAccess(organizationId) {
      return request<OrganizationApiAccess>('GET', `/admin/organizations/${organizationId}/api-access`);
    },
    async setOrganizationApiAccess({ organizationId, ...change }) {
      return request<OrganizationApiAccess>('PUT', `/admin/organizations/${organizationId}/api-access`, change);
    },
    async getFeeOverrides() { return request<FeeOverride[]>('GET', '/admin/settings/fee-overrides'); },
    async setFeeOverride({ organizationId, cashFeeBps, reason }) {
      await request('PUT', `/admin/settings/fee-overrides/${organizationId}`, { cashFeeBps, reason });
    },
    async clearFeeOverride(organizationId) { await request('DELETE', `/admin/settings/fee-overrides/${organizationId}`); },
    async createAdminCategory(name) { await request('POST', '/admin/campaign-categories', { name }); },
    async getAdminAuditLog(page = 1) { return request<AdminPage<AdminAuditEntry>>('GET', `/admin/audit-log?page=${page}`); },
    async getAdminDisputes(scope) { return (await request<BackendDispute[]>('GET', `/admin/disputes?scope=${scope}`)).map(mapDispute); },
    async reviewDispute(disputeId) { return mapDispute(await request<BackendDispute>('POST', `/admin/disputes/${disputeId}/review`)); },
    async decideDispute({ disputeId, outcome, note }) {
      return mapDispute(await request<BackendDispute>('POST', `/admin/disputes/${disputeId}/decision`, { outcome: outcome.toUpperCase(), note }));
    },
    async getAdminFraudCases(status) {
      const query = status ? `?status=${{ open: 'OPEN', confirmed: 'RESOLVED', cleared: 'DISMISSED' }[status]}` : '';
      return (await request<BackendFraudCase[]>('GET', `/admin/fraud-cases${query}`)).map(mapFraudCase);
    },
    async adminCloseFraudCase({ caseId, action }) {
      return mapFraudCase(await request<BackendFraudCase>('POST', `/admin/fraud-cases/${caseId}/${action}`));
    },
    streamCampaignBrief(input, options) {
      return streamAssistant('/ai/campaign-brief/stream', {
        idea: input.idea, goal: input.goal || undefined, title: input.title || undefined,
        platforms: input.platforms.map((item) => item.toUpperCase()), contentType: input.contentType.toUpperCase(), language: input.language,
      }, options);
    },
    streamContentIdeas(input, options) {
      return streamAssistant('/ai/content-ideas/stream', { campaignId: input.campaignId, focus: input.focus || undefined, language: input.language }, options);
    },
    async getSavedContentIdeas(campaignId) {
      const { data } = await request<{ data: { data: AiIdeasResult; focus: string | null; language: string; savedAt: string } | null }>('GET', `/ai/content-ideas/${campaignId}`);
      if (!data) return null;
      return {
        input: { campaignId, focus: data.focus ?? undefined, language: data.language === 'ar' ? 'ar' : 'en' },
        result: data.data,
        savedAt: data.savedAt,
      };
    },
    async getAiSettings() { return request<AiSettings>('GET', '/admin/ai/settings'); },
    async getAiModels(provider) { return request<AiModel[]>('GET', `/admin/ai/providers/${provider}/models`); },
    async updateAiSettings(input) { return request<AiSettings>('POST', '/admin/ai/settings', input); },
    async resetAiSettings() { return request<AiSettings>('POST', '/admin/ai/settings/reset'); },
    async testAiConnection() { return request<AiConnectionTest>('POST', '/admin/ai/test'); },
  };
}

export async function clearBackendSession(channel: SessionChannel = APP_SESSION_CHANNEL) {
  // Session state is also reset by the client request path on next sign-in.
  await fetch(`${channel.routes}/session`, { method: 'DELETE' });
}

async function apiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as { message?: string | string[]; code?: string };
    const message = Array.isArray(body.message) ? body.message[0] ?? tr("The request failed.") : body.message ?? tr("The request failed.");
    return new ApiError(tr(message), body.code);
  } catch { return new ApiError(tr("The request failed ({status}).", { status: response.status })); }
}

/** No role means "sign in only": the backend then refuses to create an account. */
function userTypeOf(role?: Role) {
  return role ? (role === 'brand' ? 'BRAND_USER' : 'CREATOR') : undefined;
}

function mapSession(account: BackendAccount): Session {
  return {
    userId: account.id,
    role: account.type === 'BRAND_USER' ? 'brand' : 'creator',
    displayName: account.organizations?.[0]?.name ?? account.email?.split('@')[0] ?? account.phone ?? tr("Zeyoo user"),
    email: account.email ?? '',
    emailVerified: account.emailVerifiedAt != null || account.phoneVerifiedAt != null,
    hasOrganization: account.type !== 'BRAND_USER' || Boolean(account.organizations?.length),
    hasCreatorProfile: account.type !== 'CREATOR' || Boolean(account.hasCreatorProfile),
  };
}

function mapCampaign(value: BackendCampaign, brandName: string): Campaign {
  const currency = value.currencyCode || 'USD';
  // Perk campaigns have no money terms, so these come back null.
  const budgetAmount = value.budgetAmount ?? 0;
  const perk = value.kind === 'PERK' && value.perk ? value.perk : null;
  return {
    id: value.id,
    kind: value.kind === 'PERK' ? 'perk' : 'cash',
    perk: perk
      ? {
          title: perk.title,
          details: perk.details ?? undefined,
          quantity: perk.quantity,
          claimed: perk.reservedCount,
          spotsLeft: value.spotsLeft ?? Math.max(0, perk.quantity - perk.reservedCount),
          minViews: perk.minViews ?? undefined,
          redeemBy: perk.redeemBy,
        }
      : undefined,
    store: value.store ?? undefined,
    distanceKm: value.distanceKm ?? undefined,
    localOnly: value.localOnly ?? false,
    title: value.title,
    brandName: value.organization?.name ?? brandName,
    platform: platform(value.platform),
    platforms: (value.platforms?.length ? value.platforms : [value.platform]).map(platform),
    contentType: value.contentType === 'CLIPPING' ? 'clipping' : 'ugc',
    endDate: value.endDate,
    coverImageUrl: value.coverImageUrl ?? undefined,
    rewardType: value.rewardType === 'FIXED_PER_ITEM' ? 'per_item' : 'per_view',
    ratePerThousandViews: { minorUnits: value.rewardAmount ?? 0, currency },
    goals: value.goals ?? undefined,
    audience: value.audience ?? undefined,
    startDate: value.startDate,
    budget: { minorUnits: budgetAmount, currency },
    budgetSpent: { minorUnits: 0, currency },
    perCreatorCap: { minorUnits: value.maxRewardPerCreatorAmount ?? budgetAmount, currency },
    status: value.status === 'PUBLISHED' ? 'live' : value.status === 'PAUSED' ? 'paused' : value.status === 'CLOSED' ? 'closed' : 'draft',
    brief: value.description,
    requirements: { hashtags: value.hashtags ?? [], mentions: value.mentions ?? [], contentRules: parseGuidelines(value.guidelines) },
    clipTerms:
      value.contentType === 'CLIPPING' && value.minViewsPerClip != null
        ? {
            minViewsPerClip: value.minViewsPerClip,
            maxPerClip: value.maxRewardPerClipAmount ? { minorUnits: value.maxRewardPerClipAmount, currency } : undefined,
            requiredCaption: value.requiredCaption ?? undefined,
            autoApprove: value.autoApproveClips ?? false,
            postingOpensAt: value.postingOpensAt ?? undefined,
            postingClosesAt: value.postingClosesAt ?? undefined,
          }
        : undefined,
    submissionCount: value.submissionCount ?? 0,
    pendingSubmissionCount: value.pendingSubmissionCount ?? 0,
    referenceMaterials: (value.referenceMaterials ?? []).map((material, index) => ({ id: `${value.id}-${index}`, name: material.name, url: material.url })),
  };
}

function storeOf(organization: BackendOrganization): StoreLocation | undefined {
  const { storeAddress, storeCity, storeCountryCode, storeLat, storeLng, storeTimezone } = organization;
  if (!storeAddress || !storeCity || !storeCountryCode || storeLat == null || storeLng == null) return undefined;
  return { address: storeAddress, city: storeCity, countryCode: storeCountryCode, lat: storeLat, lng: storeLng, timezone: storeTimezone ?? 'UTC' };
}

interface BackendMyLocation { saved: boolean; source: 'DEVICE' | 'CITY' | null; city: City | null; rangeKm: number; alertsEnabled: boolean; updatedAt: string | null }
interface BackendNearbyFeed { rangeKm: number; source: 'DEVICE' | 'CITY'; city: City | null; campaigns: (BackendCampaign & { approxDistanceKm: number; inArea: boolean | null })[] }
interface BackendCampaignPlaces { localOnly: boolean; places: (CampaignPlace & { id: string; googlePlaceId: string | null })[]; inArea: boolean | null }
interface BackendLocalCheck { passed: boolean; reason: string; attemptsLeft: number; validUntil: string | null }

function mapMyLocation(value: BackendMyLocation): MyLocation {
  return {
    saved: value.saved,
    source: value.source === 'DEVICE' ? 'device' : value.source === 'CITY' ? 'city' : null,
    city: value.city,
    rangeKm: value.rangeKm as NearbyRangeKm,
    alertsEnabled: value.alertsEnabled,
    updatedAt: value.updatedAt ?? undefined,
  };
}

function mapPlaces(value: BackendCampaignPlaces): CampaignPlaces {
  return {
    localOnly: value.localOnly,
    inArea: value.inArea,
    places: value.places.map((place) => ({ ...place, googlePlaceId: place.googlePlaceId ?? undefined })),
  };
}

function mapParticipation(value: BackendParticipation): PerkParticipation {
  return {
    id: value.id,
    status: value.status.toLowerCase() as PerkParticipation['status'],
    attempt: value.attempt,
    canRejoin: value.canRejoin,
    joinedAt: value.joinedAt,
    deadlineAt: value.deadlineAt ?? undefined,
    daysLeft: value.daysLeft ?? undefined,
    releaseReason: (value.releaseReason?.toLowerCase() ?? undefined) as PerkParticipation['releaseReason'],
    submissionId: value.submissionId ?? undefined,
    voucher: value.voucher ? { id: value.voucher.id, status: value.voucher.status.toLowerCase() as PerkVoucher['status'] } : undefined,
    campaign: mapCampaign(value.campaign, value.campaign.organization?.name ?? 'Brand'),
  };
}

function mapVoucher(value: BackendVoucher): PerkVoucher {
  return {
    id: value.id,
    code: value.code,
    perkTitle: value.perkTitle,
    status: value.status.toLowerCase() as PerkVoucher['status'],
    issuedAt: value.issuedAt,
    expiresAt: value.expiresAt,
    redeemedAt: value.redeemedAt ?? undefined,
    campaignId: value.campaign.id,
    campaignTitle: value.campaign.title,
    brandName: value.brand.name,
    store: value.store ?? undefined,
  };
}

function mapParticipants(value: BackendParticipants): CampaignParticipants {
  return {
    quantity: value.quantity,
    claimed: value.claimed,
    rewarded: value.rewarded,
    redeemed: value.redeemed,
    participants: value.participants.map((item) => ({
      id: item.id,
      creatorId: item.creatorUserId,
      creatorName: item.creator?.displayName ?? 'Creator',
      creatorHandle: item.creator ? `@${item.creator.username}` : '',
      creatorAvatarUrl: item.creator?.avatarUrl ?? undefined,
      status: item.status.toLowerCase() as PerkParticipant['status'],
      joinedAt: item.joinedAt,
      deadlineAt: item.deadlineAt ?? undefined,
      daysLeft: item.daysLeft ?? undefined,
      submissionId: item.submissionId ?? undefined,
      voucherStatus: (item.voucherStatus?.toLowerCase() ?? undefined) as PerkParticipant['voucherStatus'],
    })),
  };
}

interface BackendCampaignEarnings {
  currencyCode: string;
  creators: {
    creatorUserId: string; views: number; accruedMinor: number; paused: boolean; risk: string;
    /** Missing from servers older than counted views. */
    countedViews?: number; riskScore?: number; riskSignals?: string[];
  }[];
}
interface BackendTrackingResult {
  results: {
    platform?: string | null;
    outcome: { status: 'RECORDED' | 'UNAVAILABLE'; views?: number; reason?: string; message?: string };
  }[];
}

function withCreatorEarnings(submission: Submission, earnings: BackendCreatorCampaignEarnings[]): CreatorSubmission {
  const entry = earnings.find((item) => item.campaignId === submission.campaignId);
  const currency = entry?.currencyCode ?? 'USD';
  const accrued = entry?.accruedMinor ?? 0;
  const cap = entry?.capMinor ?? null;
  return {
    ...submission,
    isClip: false,
    views: entry?.views ?? 0,
    countedViews: entry?.countedViews ?? entry?.views ?? 0,
    earningsFinal: entry?.final ?? false,
    earningsFinalAt: entry?.finalAt ?? undefined,
    earning: { minorUnits: accrued, currency },
    campaignTitle: entry?.campaignTitle ?? 'Campaign',
    brandName: 'Brand',
    cap: { minorUnits: cap ?? 0, currency },
    capReached: cap !== null && accrued >= cap,
    earningsPaused: entry?.paused ?? false,
  };
}

function withEarnings(submission: Submission, creatorUserId: string, earnings: BackendCampaignEarnings): Submission {
  const entry = earnings.creators.find((creator) => creator.creatorUserId === creatorUserId);
  if (!entry) return submission;
  return {
    ...submission,
    views: entry.views,
    countedViews: entry.countedViews ?? entry.views,
    earning: { minorUnits: entry.accruedMinor, currency: earnings.currencyCode },
    earningsPaused: entry.paused,
    risk: entry.risk.toLowerCase() as Submission['risk'],
    riskScore: entry.riskScore,
    riskSignals: entry.riskSignals as ViewRiskSignal[] | undefined,
  };
}

/**
 * One outcome for a whole sync: recorded when any post was read. Platforms Zeyoo can't read
 * automatically share one sentence; other reasons (the creator must connect their account,
 * the post wasn't found) are shown as given, named by platform.
 */
function toTrackingOutcome(result: BackendTrackingResult): ViewTrackingOutcome {
  const recorded = result.results.filter((item) => item.outcome.status === 'RECORDED');
  const failed = result.results.filter((item) => item.outcome.status !== 'RECORDED');
  const cannotRead = (item: BackendTrackingResult['results'][number]) =>
    Boolean(item.platform) &&
    (item.outcome.reason === 'UNSUPPORTED_PLATFORM' || item.outcome.reason === 'NOT_CONFIGURED');
  const unsupported = failed.filter(cannotRead).map((item) => postPlatformLabel(item.platform as string));
  const reasons = [
    ...(unsupported.length > 0 ? [tr("{and} views can't be read automatically yet.", { and: unsupported.join(' and ') })] : []),
    ...failed
      .filter((item) => !cannotRead(item))
      .map((item) => {
        const message = item.outcome.message ?? tr("Views could not be read.");
        return item.platform ? `${postPlatformLabel(item.platform)}: ${message}` : message;
      }),
  ];
  if (recorded.length === 0) {
    return { status: 'unavailable', message: reasons.join(' ') || tr("Views could not be read.") };
  }
  return {
    status: 'recorded',
    views: recorded.reduce((total, item) => total + (item.outcome.views ?? 0), 0),
    message: reasons.length > 0 ? reasons.join(' ') : undefined,
  };
}

/** Only what was given is sent, so an edit leaves the other terms alone. */
function toClipTermsBody(terms: ClipTermsUpdate) {
  return {
    minViewsPerClip: terms.minViewsPerClip,
    maxRewardPerClipAmount: terms.maxPerClip === null ? null : terms.maxPerClip?.minorUnits,
    requiredCaption: terms.requiredCaption,
    autoApproveClips: terms.autoApprove,
    postingOpensAt: terms.postingOpensAt,
    postingClosesAt: terms.postingClosesAt,
  };
}

function toContentBody(content: SubmissionContent) {
  const posts = content.posts.map((item) => ({ platform: item.platform.toUpperCase(), url: item.url.trim() }));
  if (content.kind === 'clip') return { contentType: 'LINK', clipId: content.clipId, posts };
  return content.kind === 'link'
    ? { contentType: 'LINK', posts }
    : { contentType: 'UPLOAD', contentUrl: content.videoUrl, posts };
}

function toApprovalOutcome(data: BackendApprovalResult): ApprovalOutcome {
  return {
    paidNow: { minorUnits: data.paidNowMinor, currency: data.currencyCode },
    views: data.views,
    payoutDeferred: data.payoutDeferred,
  };
}

function mapPayoutPreview(data: BackendPayoutPreview): PayoutPreview {
  const { quote } = data;
  const money = (minorUnits: number): Money => ({ minorUnits, currency: quote.currencyCode });
  return {
    posts: data.posts.map(
      (item): PreviewPost => ({
        platform: postPlatform(item.platform),
        url: item.url ?? undefined,
        views: item.views,
        countedViews: item.countedViews ?? item.views,
        source:
          item.source === 'LIVE'
            ? 'live'
            : item.source === 'MANUAL'
              ? 'manual'
              : item.source === 'PLATFORM_API'
                ? 'platform'
                : null,
        capturedAt: item.capturedAt ?? undefined,
        unavailableMessage: item.unavailableMessage ?? undefined,
      }),
    ),
    totalViews: data.totalViews,
    totalCountedViews: data.totalCountedViews ?? data.totalViews,
    quote: {
      rewardType: quote.rewardType === 'FIXED_PER_ITEM' ? 'fixed' : 'per_view',
      reward: money(quote.rewardMinor),
      views: quote.views,
      entitled: money(quote.entitledMinor),
      alreadyPaid: money(quote.alreadyPaidMinor),
      payNow: money(quote.payNowMinor),
      cap: quote.capMinor === null ? null : money(quote.capMinor),
      budgetRemaining: money(quote.budgetRemainingMinor),
      limitedBy: quote.limitedBy,
      paused: quote.paused,
    },
  };
}

function postPlatform(value: string): PostPlatform {
  return value === 'X' ? 'x' : platform(value);
}

const POST_PLATFORM_LABELS: Record<PostPlatform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  snapchat: 'Snapchat',
  youtube: 'YouTube',
  x: 'X',
  facebook: 'Facebook',
};

function postPlatformLabel(value: string): string {
  return POST_PLATFORM_LABELS[postPlatform(value)];
}

/** A version's posts; one from an older server is read from its single link. */
function revisionPosts(revision: BackendRevision | undefined): SubmissionPost[] {
  if (!revision) return [];
  // An upload carries its post links too; older uploads had only the video.
  if (revision.posts?.length) {
    return revision.posts.map((item) => ({ platform: postPlatform(item.platform), url: item.url }));
  }
  if (revision.contentType === 'UPLOAD') return [];
  return [{ platform: platformOfUrl(revision.contentUrl), url: revision.contentUrl }];
}

function platformOfUrl(url: string): PostPlatform {
  const host = url.replace(/^https?:\/\//, '').split(/[/?#]/)[0]?.toLowerCase() ?? '';
  if (host.endsWith('instagram.com')) return 'instagram';
  if (host.endsWith('youtube.com') || host === 'youtu.be') return 'youtube';
  if (host.endsWith('snapchat.com')) return 'snapchat';
  if (host.endsWith('x.com') || host.endsWith('twitter.com')) return 'x';
  if (host.endsWith('facebook.com') || host === 'fb.watch') return 'facebook';
  return 'tiktok';
}

const REVIEW_DECISION_FROM_BACKEND: Record<string, ReviewDecision> = {
  APPROVED: 'approve',
  CHANGES_REQUESTED: 'request_changes',
  REJECTED: 'reject',
};

function mapSubmissionHistory(value: BackendSubmission): SubmissionHistory {
  return {
    id: value.id,
    createdAt: value.createdAt ?? '',
    revisions: (value.revisions ?? []).map((revision, index) => ({
      id: revision.id ?? String(index),
      createdAt: revision.createdAt ?? '',
      kind: revision.contentType === 'UPLOAD' ? 'upload' : 'link',
      url: revision.contentUrl,
      posts: revisionPosts(revision),
      note: revision.note ?? undefined,
    })),
    reviews: (value.reviews ?? []).map((review) => ({
      revisionId: review.revisionId ?? '',
      decision: REVIEW_DECISION_FROM_BACKEND[review.decision] ?? 'approve',
      note: review.note ?? undefined,
      createdAt: review.createdAt,
    })),
  };
}

function mapSubmission(value: BackendSubmission): Submission {
  const latest = value.revisions?.at(-1);
  const creator = value.creator;
  return { id: value.id, campaignId: value.campaignId, creatorId: value.creatorUserId, creatorHandle: creator ? `@${creator.username}` : 'Creator', creatorName: creator?.displayName, creatorAvatarUrl: creator?.avatarUrl ?? undefined, accountVerified: value.accountVerified, verifiedPlatforms: value.verifiedPlatforms?.map(postPlatform), postUrl: latest?.contentUrl ?? '', kind: latest?.contentType === 'UPLOAD' ? 'upload' : 'link', posts: revisionPosts(latest), note: latest?.note ?? undefined, views: 0, earning: ZERO_USD, status: value.status === 'APPROVED' ? 'approved' : value.status === 'REJECTED' ? 'rejected' : value.status === 'NEEDS_CHANGES' ? 'needs_changes' : 'pending', ...reviewNotes(value) };
}

/** The brand's note on the latest review, shown to the creator as the reason or the change request. */
function reviewNotes(value: BackendSubmission): Pick<Submission, 'rejectionReason' | 'changeRequest'> {
  const note = value.reviews?.at(-1)?.note ?? undefined;
  if (value.status === 'REJECTED') return { rejectionReason: note };
  if (value.status === 'NEEDS_CHANGES') return { changeRequest: note };
  return {};
}

function mapCreatorProfile(value: BackendProfile, accounts: BackendSocialAccount[] = []): CreatorProfile {
  return { username: value.username ?? '', handle: value.username ? `@${value.username}` : value.headline ?? value.displayName, avatarUrl: value.avatarUrl ?? undefined, displayName: value.displayName, bio: value.bio ?? '', categories: [], verification: value.verificationStatus === 'VERIFIED' ? 'verified' : value.verificationStatus === 'PENDING' ? 'pending' : value.verificationStatus === 'REJECTED' ? 'rejected' : 'unverified', verificationNote: value.verificationNote ?? undefined, socialAccounts: accounts.map(mapSocialAccount), payoutConnected: false };
}

function pickNotificationPreferences(value: NotificationPreferences): NotificationPreferences {
  return {
    pushEnabled: value.pushEnabled,
    emailEnabled: value.emailEnabled,
    submissionUpdates: value.submissionUpdates,
    payoutUpdates: value.payoutUpdates,
    campaignInvites: value.campaignInvites,
    perkUpdates: value.perkUpdates ?? true,
    productNews: value.productNews,
  };
}

interface BackendDispute {
  id: string; subjectType: string; subjectId: string | null; subjectTitle: string; reason: string;
  status: string; createdAt: string; openedByName: string;
  responseDueAt: string; escalatedAt: string | null; overdue: boolean; canEscalate: boolean;
  events: { id: string; message: string; createdAt: string; author: 'YOU' | 'SUPPORT' | 'OTHER' }[];
}
interface BackendApplication {
  id: string; campaignId: string; creatorUserId: string; status: string; source: string;
  message: string | null; createdAt: string;
  campaign?: { title: string };
  creator?: { displayName: string; username: string; avatarUrl: string | null } | null;
}
interface BackendCreatorInvitation {
  id: string; campaignId: string; createdAt: string;
  campaign: { title: string; platform: string };
}
interface BackendFraudCase {
  id: string; campaignId: string; campaignTitle: string; creatorUserId: string; creatorName: string;
  level: string; status: string; note: string | null; createdAt: string;
  /** Null when Zeyoo opened the case on its own from a high view-risk score. */
  createdByUserId?: string | null;
  /** The view-risk rules behind an automatic case. */
  signals?: string[];
}
interface BackendReport {
  campaignId: string; title: string; currencyCode: string; budgetMinor: number; fundedMinor: number;
  spentMinor: number; totalViews: number; costPerThousandViewsMinor: number | null;
  applications: { total: number; approved: number }; submissions: { total: number; approved: number };
  topCreators: { creatorUserId: string; name: string; views: number; accruedMinor: number; paused: boolean }[];
}

const REVIEW_DECISION = { approve: 'APPROVED', reject: 'REJECTED', request_changes: 'CHANGES_REQUESTED' } as const;

const DISPUTE_STATUS: Record<string, Dispute['status']> = {
  OPEN: 'open',
  UNDER_REVIEW: 'in_review',
  RESOLVED: 'upheld',
  REJECTED: 'denied',
};
const FRAUD_STATUS: Record<string, FraudCase['status']> = {
  OPEN: 'open',
  RESOLVED: 'confirmed',
  DISMISSED: 'cleared',
};

function mapDispute(value: BackendDispute): Dispute {
  return {
    id: value.id,
    subjectType: value.subjectType.toLowerCase() as Dispute['subjectType'],
    subjectId: value.subjectId ?? undefined,
    title: value.subjectTitle,
    status: DISPUTE_STATUS[value.status] ?? 'open',
    reason: value.reason,
    createdAt: value.createdAt,
    openedByName: value.openedByName,
    responseDueAt: value.responseDueAt,
    escalatedAt: value.escalatedAt ?? undefined,
    overdue: value.overdue,
    canEscalate: value.canEscalate,
    events: value.events.map((event) => ({
      id: event.id,
      author: event.author.toLowerCase() as DisputeEvent['author'],
      message: event.message,
      date: event.createdAt,
    })),
  };
}

function mapFraudCase(value: BackendFraudCase): FraudCase {
  return {
    id: value.id,
    campaignId: value.campaignId,
    campaignTitle: value.campaignTitle,
    creatorId: value.creatorUserId,
    creatorName: value.creatorName,
    level: value.level.toLowerCase() as FraudCase['level'],
    status: FRAUD_STATUS[value.status] ?? 'open',
    note: value.note ?? undefined,
    automatic: value.createdByUserId === null,
    signals: (value.signals ?? []) as ViewRiskSignal[],
    createdAt: value.createdAt,
  };
}

function mapReport(value: BackendReport): CampaignReport {
  const money = (minorUnits: number): Money => ({ minorUnits, currency: value.currencyCode });
  return {
    campaignId: value.campaignId,
    title: value.title,
    currency: value.currencyCode,
    budget: money(value.budgetMinor),
    funded: money(value.fundedMinor),
    spent: money(value.spentMinor),
    totalViews: value.totalViews,
    costPerThousandViews:
      value.costPerThousandViewsMinor === null ? undefined : money(value.costPerThousandViewsMinor),
    applications: value.applications,
    submissions: value.submissions,
    topCreators: value.topCreators.map((creator) => ({
      creatorId: creator.creatorUserId,
      name: creator.name,
      views: creator.views,
      earned: money(creator.accruedMinor),
      paused: creator.paused,
    })),
  };
}

function mapFunding(value: BackendFunding): CampaignFunding {
  return {
    fundingId: value.fundingId,
    status: value.status === 'SUCCEEDED' ? 'succeeded' : value.status === 'FAILED' ? 'failed' : 'pending',
    amount: { minorUnits: value.amountMinor, currency: value.currencyCode },
    fee: { minorUnits: value.feeMinor ?? 0, currency: value.currencyCode },
    checkoutUrl: value.checkoutUrl ?? undefined,
  };
}

interface BackendBudgetTransfer {
  id: string;
  fromCampaignId: string;
  fromCampaignTitle: string;
  toCampaignId: string | null;
  toCampaignTitle: string | null;
  amount: number;
  currencyCode: string;
  reason: string;
  createdAt: string;
}

function mapBudgetTransfer(value: BackendBudgetTransfer): BudgetTransfer {
  return {
    id: value.id,
    fromCampaignId: value.fromCampaignId,
    fromCampaignTitle: value.fromCampaignTitle,
    toCampaignId: value.toCampaignId,
    toCampaignTitle: value.toCampaignTitle,
    amount: { minorUnits: value.amount, currency: value.currencyCode },
    reason: value.reason,
    createdAt: value.createdAt,
  };
}

interface BackendMember { id: string; userId: string; role: string; user?: { email: string | null } | null }

function mapMember(member: BackendMember): TeamMember {
  const email = member.user?.email ?? '';
  return { id: member.id, userId: member.userId, name: email ? email.split('@')[0] ?? email : tr("Teammate"), email, role: member.role === 'OWNER' ? 'Owner' : 'Member' };
}

function mapMyApplication(value: BackendApplication): MyApplication {
  return {
    id: value.id,
    campaignId: value.campaignId,
    campaignTitle: value.campaign?.title ?? 'Campaign',
    status: value.status.toLowerCase() as MyApplication['status'],
    fromInvitation: value.source === 'INVITATION',
    message: value.message ?? undefined,
    createdAt: value.createdAt,
  };
}

function mapCampaignApplication(value: BackendApplication): CampaignApplication {
  return {
    id: value.id,
    creatorId: value.creatorUserId,
    creatorName: value.creator?.displayName ?? 'Creator',
    creatorHandle: value.creator ? `@${value.creator.username}` : '',
    creatorAvatarUrl: value.creator?.avatarUrl ?? undefined,
    status: value.status.toLowerCase() as CampaignApplication['status'],
    fromInvitation: value.source === 'INVITATION',
    message: value.message ?? undefined,
    createdAt: value.createdAt,
  };
}

function mapCreatorInvitation(value: BackendCreatorInvitation): CreatorInvitation {
  return {
    id: value.id,
    campaignId: value.campaignId,
    campaignTitle: value.campaign.title,
    platform: value.campaign.platform.toLowerCase() as CreatorInvitation['platform'],
    createdAt: value.createdAt,
  };
}

function mapInvitation(value: BackendInvitation): CampaignInvitation {
  return {
    id: value.id,
    campaignId: value.campaignId,
    creatorId: value.creatorUserId,
    name: value.creator?.displayName ?? 'Creator',
    handle: value.creator ? `@${value.creator.username}` : '',
    avatarUrl: value.creator?.avatarUrl ?? undefined,
    status: value.status.toLowerCase() as CampaignInvitation['status'],
  };
}

function mapSocialAccount(account: BackendSocialAccount): SocialAccount {
  return { platform: platform(account.platform), handle: account.handle, connected: account.status === 'CONNECTED', verified: Boolean(account.verifiedAt), followers: 0 };
}

function platform(value: string): Campaign['platform'] { return value === 'INSTAGRAM' ? 'instagram' : value === 'SNAPCHAT' ? 'snapchat' : value === 'YOUTUBE' ? 'youtube' : value === 'X' ? 'x' : value === 'FACEBOOK' ? 'facebook' : 'tiktok'; }
function describeCampaign(input: { brief: string; title: string }) { return input.brief || input.title; }
function serializeGuidelines(requirements: CampaignRequirements) { return requirements.contentRules.join('\n'); }
function parseGuidelines(value?: string | null) { return value?.split('\n').map((item) => item.trim()).filter(Boolean) ?? []; }
function notificationType(value: string): NotificationType {
  if (value === 'PERK_PARTICIPANT_JOINED') return 'participant';
  if (/PERK_DEADLINE|PERK_SPOT/.test(value)) return 'deadline';
  if (value.startsWith('PERK_')) return 'perk';
  if (/SUBSCRIPTION|BILLING|PLAN/.test(value)) return 'billing';
  return value.includes('SUBMISSION') ? 'submission' : /PAYOUT|EARNING|WITHDRAWAL|REFUND/.test(value) ? 'payout' : /CAMPAIGN|INVITE|APPLICATION|FRAUD/.test(value) ? 'campaign' : 'system'; }

interface BackendCommunitySubmission {
  id: string;
  creator: { displayName: string; username: string | null; avatarUrl: string | null } | null;
  posts: { platform: string; url: string }[];
  views: number;
}

/** Paid totals, one amount per currency in use. */
function formatPaid(paid: { currencyCode: string; amountMinor: number }[]): string {
  if (paid.length === 0) return formatMoney({ minorUnits: 0, currency: 'USD' });
  return paid.map((item) => formatMoney({ minorUnits: item.amountMinor, currency: item.currencyCode })).join(' + ');
}
