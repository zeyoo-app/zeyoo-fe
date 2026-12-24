import type {
  AdminOutreachFilter,
  AdminOutreachMessage,
  InviteOutcome,
  MutedBrand,
  OfferResponseInput,
  OutreachQuota,
  OutreachSettings,
  OutreachThread,
} from './outreach';
import type { Money } from '../money/money';
import type { OrganizationSso, SaveSsoConnectionInput, SsoDiscovery, SsoOrgRole } from './ssoTypes';
import type {
  AreaMatch,
  AreaResults,
  CampaignPlace,
  CampaignPlaces,
  City,
  LocalCheckResult,
  MyLocation,
  NearbyFeed,
  NearbyRangeKm,
} from './nearbyTypes';
import type { ClippingApi } from './clippingApi';
import type { GamificationApi } from './gamificationApi';
import type {
  AdminApiKey,
  ApiAccessOverview,
  ApiKeyItem,
  ApiRequestLogEntry,
  ApiScopeName,
  CreatedApiKey,
  OpenApiPage,
  OrganizationApiAccess,
  WebhookDelivery,
  WebhookDeliveryStatus,
  WebhookEndpoint,
  WebhookEndpointWithSecret,
  WebhookEventName,
} from './openApiTypes';
import type {
  CampaignParticipants,
  CreatePerkCampaignInput,
  DiscoverKind,
  DiscoverOptions,
  PerkParticipation,
  PerksSummary,
  PerkVoucher,
  StoreLocationInput,
  SubscribeAndPublishResult,
  CommunitySubmission,
  PlatformSettings,
  FeeOverride,
  BudgetTransfer,
  CampaignRiskAlert,
  PostCountedViews,
  Currencies,
  StaffRole,
  ApprovalOutcome,
  PayoutPreview,
  PlanChange,
  FundFromWalletInput,
  WalletTopUp,
  CreatorPublicProfile,
  CodeSent,
  RedirectUrl,
  AiBriefDraft,
  AiBriefRequest,
  AiConnectionTest,
  AiIdeasRequest,
  AiIdeasResult,
  SavedAiIdeas,
  AiModel,
  AiProviderId,
  AiSettings,
  AiStreamOptions,
  AppNotification,
  BrandBilling,
  BrandDashboard,
  BrandLedgerEntry,
  BrandProfile,
  BrandSetupInput,
  Campaign,
  CampaignCategory,
  CampaignFunding,
  CreateCampaignInput,
  CreatorDirectoryEntry,
  CreatorProfile,
  CreatorSetupInput,
  CreatorSubmission,
  AdminAuditEntry,
  AdminBilling,
  AdminPage,
  AdminRefundOutcome,
  AdminStaff,
  StaffSession,
  AdminUserDetail,
  AdminVerification,
  AdminCampaign,
  AdminCampaignStatus,
  AdminCategory,
  AdminFunding,
  AdminOrganization,
  AdminOverview,
  AdminUser,
  AdminUserQuery,
  AdminWithdrawal,
  CampaignReport,
  DecideDisputeInput,
  Dispute,
  FlagCreatorInput,
  FraudCase,
  FundCampaignInput,
  CampaignInvitation,
  InviteCreatorInput,
  RevokeInvitationInput,
  LedgerEntry,
  NotificationPreferences,
  OAuthSignInInput,
  SignInIntent,
  OpenDisputeInput,
  ConnectablePlatform,
  RecordViewsInput,
  ReviewSubmissionInput,
  ViewTrackingOutcome,
  Role,
  Session,
  Submission,
  SubmissionHistory,
  PostViews,
  SubmitParticipationInput,
  ResubmitInput,
  MyApplication,
  CampaignApplication,
  ApplyToCampaignInput,
  ReviewApplicationInput,
  CreatorInvitation,
  CreatorDirectoryFilter,
  UpdateCampaignInput,
  InviteTeamMemberInput,
  TeamRole,
  VideoContentType,
  VideoPurpose,
  VideoUploadTicket,
  UploadedVideo,
  UpdateBrandProfileInput,
  UpdateProfileInput,
  WalletSummary,
  WithdrawInput,
  KycStatus,
  AdminKycStatus,
  IdDocumentType,
  WithdrawalQuote,
} from './types';

/**
 * The single backend interface every feature talks to. The HTTP adapter implements
 * this contract, while features receive it through `useApi()` and never construct
 * their own transport.
 */
export interface ZeyooApi extends GamificationApi, ClippingApi {
  /** Drop in-memory credentials and account context when the session changes. */
  resetSession?(): void;
  /** Email a back-office sign-in code to a staff address (backend: POST /admin/auth/code). */
  requestStaffCode(email: string): Promise<CodeSent>;
  /** Exchange a back-office code for a staff session (backend: POST /admin/auth/code/verify). */
  verifyStaffCode(input: { email: string; code: string }): Promise<StaffSession>;
  /** Email a one-time code for sign-in or sign-up (backend: POST /auth/email/code). */
  requestEmailCode(input: { email: string; intent?: SignInIntent }): Promise<CodeSent>;
  /** Verify an emailed code, creating the account when the address is new (backend: POST /auth/email/code/verify). */
  verifyEmailCode(input: { email: string; code: string; role?: Role }): Promise<Session>;
  /** Text a one-time code (backend: POST /auth/phone/code). */
  requestPhoneCode(input: { phone: string; intent?: SignInIntent }): Promise<CodeSent>;
  /** Verify a texted code, creating the account when the number is new. */
  verifyPhoneCode(input: { phone: string; code: string; role?: Role }): Promise<Session>;
  /** Sign in (or sign up) with a Google/Apple ID token (backend: POST /auth/oauth/:provider). */
  oauthSignIn(input: OAuthSignInInput): Promise<Session>;

  // Enterprise SSO (brand organizations)
  /** Does this work email's domain sign in through SSO? (backend: POST /auth/sso/discover). */
  discoverSso(email: string): Promise<SsoDiscovery>;
  /** Starts SSO; returns the identity-provider address to open (backend: POST /auth/sso/start). */
  startSso(input: { email: string; redirectUri: string; codeChallenge: string }): Promise<{ authorizeUrl: string }>;
  /** Trades the single-use code from the SSO redirect for a session (backend: POST /auth/sso/exchange). */
  exchangeSso(input: { code: string; codeVerifier: string }): Promise<Session>;
  /** Owner view of the organization's SSO setup. */
  getOrganizationSso(): Promise<OrganizationSso>;
  addSsoDomain(domain: string): Promise<OrganizationSso>;
  /** Checks DNS for the domain's TXT record now. */
  verifySsoDomain(domainId: string): Promise<OrganizationSso>;
  removeSsoDomain(domainId: string): Promise<OrganizationSso>;
  saveSsoConnection(input: SaveSsoConnectionInput): Promise<OrganizationSso>;
  removeSsoConnection(): Promise<OrganizationSso>;
  updateSsoPolicy(input: { enforced?: boolean; defaultRole?: SsoOrgRole }): Promise<OrganizationSso>;
  /** Back office: switch SSO on or off for an organization. */
  setAdminOrganizationSso(input: { organizationId: string; enabled: boolean }): Promise<void>;

  /** First-run brand setup, completed as step 3 of sign-up (backend: POST /organizations). */
  setupBrand(input: BrandSetupInput): Promise<Session>;
  /** First-run creator setup, completed as step 3 of sign-up. */
  setupCreator(input: CreatorSetupInput): Promise<Session>;

  // Campaigns (shared reads; brand writes)
  getBrandDashboard(): Promise<BrandDashboard>;
  getBrandCampaigns(): Promise<Campaign[]>;
  getCampaign(campaignId: string): Promise<Campaign>;
  getCampaignCategories(): Promise<CampaignCategory[]>;
  createCampaign(input: CreateCampaignInput): Promise<Campaign>;
  /** The latest funding attempt for a campaign, for waiting on a payment made elsewhere. */
  getCampaignFunding(campaignId: string): Promise<CampaignFunding | null>;
  fundCampaign(input: FundCampaignInput): Promise<CampaignFunding>;
  /** Pays a campaign's budget and plan fee from the brand wallet; settles at once. */
  fundCampaignFromWallet(input: FundFromWalletInput): Promise<CampaignFunding>;
  /** How much unspent budget can move out of the campaign right now. */
  getMovableBudget(campaignId: string): Promise<Money>;
  /** Moves unspent budget to another Cash campaign, or (no target) back to the wallet. Owner only. */
  moveCampaignBudget(input: { campaignId: string; amount: Money; toCampaignId?: string; reason: string }): Promise<BudgetTransfer>;
  getBudgetTransfers(campaignId: string): Promise<BudgetTransfer[]>;
  getCampaignRiskAlerts(campaignId: string): Promise<CampaignRiskAlert[]>;
  getCurrencies(): Promise<Currencies>;
  setCampaignStatus(input: { campaignId: string; status: Campaign['status'] }): Promise<Campaign>;
  /** All / Cash / Perks, newest or nearest (the position is used for that request only). */
  getDiscoverCampaigns(options?: DiscoverOptions): Promise<Campaign[]>;
  /**
   * Creates a Perk campaign as a draft. It goes live through {@link subscribeAndPublish},
   * which subscribes the company to Zeyoo Perks first when it has no plan.
   */
  createPerkCampaign(input: CreatePerkCampaignInput): Promise<Campaign>;
  subscribeAndPublish(campaignId: string): Promise<SubscribeAndPublishResult>;

  // Nearby campaigns
  /** Home cities a creator can pick (backend: GET /nearby/cities). */
  getCities(): Promise<City[]>;
  /** Cities and districts by name; `session` is one UUID per choice (Google billing). */
  searchAreas(query: string, language: 'en' | 'ar', session: string): Promise<AreaResults>;
  getMyLocation(): Promise<MyLocation>;
  /** Saves a home city or district; the web never sends a device location. */
  setHomeArea(area: Pick<AreaMatch, 'cityId' | 'placeId'>, session: string, settings?: { rangeKm?: NearbyRangeKm; alertsEnabled?: boolean }): Promise<MyLocation>;
  updateLocationSettings(settings: { rangeKm?: NearbyRangeKm; alertsEnabled?: boolean }): Promise<MyLocation>;
  /** "Forget my location" (backend: DELETE /me/location). */
  forgetMyLocation(): Promise<void>;
  getNearbyCampaigns(options: { rangeKm?: NearbyRangeKm; kind: DiscoverKind }): Promise<NearbyFeed>;
  getCampaignPlaces(campaignId: string): Promise<CampaignPlaces>;
  replaceCampaignPlaces(campaignId: string, places: CampaignPlace[]): Promise<CampaignPlaces>;
  /** Local-only join check against the creator's home city or district. */
  checkLocalAccess(campaignId: string): Promise<LocalCheckResult>;

  // Perks: creators
  /** Holds a spot for 7 days (or rejoins once after a lapsed hold). */
  participate(campaignId: string): Promise<PerkParticipation>;
  /** The creator's place in a Perk campaign; null before they join. */
  getMyParticipation(campaignId: string): Promise<PerkParticipation | null>;
  leaveParticipation(campaignId: string): Promise<void>;
  getMyParticipations(): Promise<PerkParticipation[]>;
  getMyVouchers(): Promise<PerkVoucher[]>;
  getVoucher(voucherId: string): Promise<PerkVoucher>;
  /** Marks the voucher used; done at the counter in front of the staff. */
  redeemVoucher(voucherId: string): Promise<PerkVoucher>;

  // Perks: companies
  getCampaignParticipants(campaignId: string): Promise<CampaignParticipants>;
  getPerksSummary(): Promise<PerksSummary>;
  /** Saves the store address; the backend places it on the map when no position is given. */
  updateStoreLocation(input: StoreLocationInput): Promise<void>;

  // Submissions
  getCampaignSubmissions(campaignId: string): Promise<Submission[]>;
  /** Approved posts on a campaign, safe to show any creator who may see it. */
  getCommunitySubmissions(campaignId: string): Promise<CommunitySubmission[]>;
  reviewSubmission(input: ReviewSubmissionInput): Promise<Submission>;
  /** Current views on every channel and what approving would pay now. */
  getPayoutPreview(submissionId: string): Promise<PayoutPreview>;
  /** Approves and pays the creator for the views so far. */
  approveSubmission(submissionId: string): Promise<ApprovalOutcome>;
  /** Pays an approved creator for views gained since they were last paid. */
  payForNewViews(submissionId: string): Promise<ApprovalOutcome>;
  deleteAccount(): Promise<void>;
  /** Every version of a submission and every review decision on it. */
  getSubmissionHistory(submissionId: string): Promise<SubmissionHistory>;
  /** The latest view reading of each post in a submission. */
  getSubmissionViews(submissionId: string): Promise<PostViews[]>;
  recordSubmissionViews(input: RecordViewsInput): Promise<ViewTrackingOutcome>;
  /** Reads every post's views from its platform. */
  syncSubmissionViews(submissionId: string): Promise<ViewTrackingOutcome>;
  getMySubmissions(): Promise<CreatorSubmission[]>;
  /** The creator's own posts on a campaign: raw vs counted views and why any were left out. */
  getMyCountedViews(campaignId: string): Promise<PostCountedViews[]>;
  submitParticipation(input: SubmitParticipationInput): Promise<CreatorSubmission>;
  /** Sends a revised post after the brand asked for changes. */
  resubmitSubmission(input: ResubmitInput): Promise<CreatorSubmission>;
  /** Reserves a direct-to-storage video upload; the bytes are PUT to `uploadUrl`. */
  startVideoUpload(input: { contentType: VideoContentType; size: number; purpose?: VideoPurpose }): Promise<VideoUploadTicket>;
  /** Confirms the bytes arrived; the returned URL can then be submitted as an upload. */
  completeVideoUpload(uploadId: string): Promise<UploadedVideo>;

  /** Edits a campaign; a live one keeps its money and reward terms. */
  updateCampaign(input: UpdateCampaignInput): Promise<Campaign>;
  /** The campaign summary report as CSV text (contract §1.2). */
  getCampaignReportCsv(campaignId: string): Promise<string>;

  // Team
  inviteTeamMember(input: InviteTeamMemberInput): Promise<void>;
  updateTeamMemberRole(input: { memberId: string; role: TeamRole }): Promise<void>;
  removeTeamMember(memberId: string): Promise<void>;

  // Applications & invitations
  getMyApplications(): Promise<MyApplication[]>;
  applyToCampaign(input: ApplyToCampaignInput): Promise<MyApplication>;
  withdrawApplication(applicationId: string): Promise<void>;
  getCampaignApplications(campaignId: string): Promise<CampaignApplication[]>;
  reviewApplication(input: ReviewApplicationInput): Promise<void>;
  getMyInvitations(): Promise<CreatorInvitation[]>;
  declineInvitation(invitationId: string): Promise<void>;

  // Wallet & payments
  getWallet(): Promise<WalletSummary>;
  getLedger(): Promise<LedgerEntry[]>;
  connectPayout(): Promise<RedirectUrl>;
  requestWithdrawal(input: WithdrawInput): Promise<WalletSummary>;
  /** The creator's withdrawal tier (KYC), next-tier steps and remaining limits. */
  getKycStatus(): Promise<KycStatus>;
  /** Checks a withdrawal against the limits and prices it (instant fee) without creating it. */
  quoteWithdrawal(input: WithdrawInput): Promise<WithdrawalQuote>;

  // Brand billing
  getBrandBilling(): Promise<BrandBilling>;
  /** Opens Stripe Checkout to add money to the brand wallet (USD, minimum $50). */
  topUpWallet(amount: Money): Promise<WalletTopUp>;
  /** Money movements on the brand wallet: top-ups in, campaign funding out. */
  getBrandLedger(): Promise<BrandLedgerEntry[]>;
  /** Subscribes to Zeyoo Perks through Stripe's hosted checkout. */
  subscribeToPerks(): Promise<PlanChange>;
  /** Ends Zeyoo Perks when the paid period runs out; Perk campaigns pause then. */
  cancelBillingPlan(): Promise<{ planEndsAt: string }>;
  /** Keeps a plan that was set to end. */
  resumeBillingPlan(): Promise<void>;
  setBrandPaymentMethod(): Promise<RedirectUrl>;

  // Profile, verification, socials
  getBrandProfile(): Promise<BrandProfile>;
  updateBrandProfile(input: UpdateBrandProfileInput): Promise<BrandProfile>;
  getCreatorProfile(): Promise<CreatorProfile>;
  updateProfile(input: UpdateProfileInput): Promise<CreatorProfile>;
  startVerification(): Promise<CreatorProfile>;
  /** Starts the OAuth connection of an Instagram or TikTok account; returns the platform's sign-in URL. */
  startPlatformConnection(input: { platform: ConnectablePlatform; client: 'web' | 'app' }): Promise<{ authorizationUrl: string }>;
  /** Finishes the connection with the code the platform returned, and records the account on the profile. */
  completePlatformConnection(input: { code: string; state: string }): Promise<CreatorProfile>;
  connectSocial(platform: CreatorProfile['socialAccounts'][number]['platform']): Promise<CreatorProfile>;

  // Brand discovery & invitations
  getCreatorDirectory(filter?: CreatorDirectoryFilter): Promise<CreatorDirectoryEntry[]>;
  getCreatorPublicProfile(creatorId: string): Promise<CreatorPublicProfile>;
  inviteCreator(input: InviteCreatorInput): Promise<InviteOutcome>;
  getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]>;
  revokeInvitation(input: RevokeInvitationInput): Promise<void>;

  // Notifications
  getNotifications(): Promise<AppNotification[]>;
  markNotificationsRead(): Promise<AppNotification[]>;
  getNotificationPreferences(): Promise<NotificationPreferences>;
  updateNotificationPreferences(prefs: NotificationPreferences): Promise<NotificationPreferences>;

  // Disputes
  getDisputes(): Promise<Dispute[]>;
  getDispute(disputeId: string): Promise<Dispute>;
  openDispute(input: OpenDisputeInput): Promise<Dispute>;
  escalateDispute(disputeId: string): Promise<Dispute>;
  sendDisputeMessage(input: { disputeId: string; message: string }): Promise<Dispute>;

  // Fraud review
  getCampaignFraudCases(campaignId: string): Promise<FraudCase[]>;
  getMyFraudCases(): Promise<FraudCase[]>;
  flagCreator(input: FlagCreatorInput): Promise<FraudCase>;
  closeFraudCase(input: { caseId: string; action: 'confirm' | 'clear' }): Promise<FraudCase>;

  // Reporting
  getCampaignReport(campaignId: string): Promise<CampaignReport>;

  // Admin
  getAdminOverview(): Promise<AdminOverview>;
  getAdminUsers(query: AdminUserQuery & { page?: number }): Promise<AdminPage<AdminUser>>;
  getAdminUserDetail(userId: string): Promise<AdminUserDetail>;
  getAdminVerifications(page?: number): Promise<AdminPage<AdminVerification>>;
  getAdminCreatorKyc(userId: string): Promise<AdminKycStatus>;
  recordAdminKycDocumentCheck(input: {
    userId: string;
    documentType: IdDocumentType;
    mawthooqLicenceNumber: string | null;
  }): Promise<void>;
  clearAdminKycDocumentCheck(userId: string): Promise<void>;
  /** Whole SAR; null restores the tier default. Recorded in the audit log. */
  setAdminKycLimits(input: {
    userId: string;
    monthlyLimitSar: number | null;
    instantDailyLimitSar: number | null;
    note: string;
  }): Promise<void>;
  reviewAdminVerification(input: { userId: string; approve: boolean; note?: string }): Promise<void>;
  getAdminStaff(): Promise<AdminStaff[]>;
  addAdminStaff(input: { email: string; role: StaffRole }): Promise<void>;
  setAdminStaffRole(input: { staffId: string; role: StaffRole }): Promise<void>;
  setAdminStaffActive(input: { staffId: string; active: boolean }): Promise<void>;
  getAdminBilling(): Promise<AdminBilling>;
  refundAdminCampaign(campaignId: string): Promise<AdminRefundOutcome>;
  setAdminUserSuspended(input: { userId: string; suspended: boolean }): Promise<void>;
  getAdminOrganizations(page?: number): Promise<AdminPage<AdminOrganization>>;
  getAdminCampaigns(query: { status?: AdminCampaignStatus; search?: string; page?: number }): Promise<AdminPage<AdminCampaign>>;
  closeAdminCampaign(campaignId: string): Promise<void>;
  getAdminFundings(page?: number): Promise<AdminPage<AdminFunding>>;
  getAdminWithdrawals(scope: 'open' | 'history', page?: number): Promise<AdminPage<AdminWithdrawal>>;
  decideAdminWithdrawal(input: {
    withdrawalId: string;
    action: 'approve' | 'reject' | 'hold' | 'release';
    reason?: string;
  }): Promise<void>;
  getAdminCategories(): Promise<AdminCategory[]>;
  getPlatformSettings(): Promise<PlatformSettings>;
  updatePlatformSettings(input: Partial<Omit<PlatformSettings, 'updatedAt'>>): Promise<PlatformSettings>;
  getFeeOverrides(): Promise<FeeOverride[]>;
  setFeeOverride(input: { organizationId: string; cashFeeBps: number; reason: string }): Promise<void>;
  clearFeeOverride(organizationId: string): Promise<void>;
  createAdminCategory(name: string): Promise<void>;
  getAdminAuditLog(page?: number): Promise<AdminPage<AdminAuditEntry>>;
  getAdminDisputes(scope: 'active' | 'closed'): Promise<Dispute[]>;
  reviewDispute(disputeId: string): Promise<Dispute>;
  decideDispute(input: DecideDisputeInput): Promise<Dispute>;
  getAdminFraudCases(status?: FraudCase['status']): Promise<FraudCase[]>;
  adminCloseFraudCase(input: { caseId: string; action: 'confirm' | 'clear' }): Promise<FraudCase>;

  // Open API (Settings → API). Owners only; the organization is the signed-in brand's.
  /** Where the public Open API reference is served. */
  openApiDocsUrl(): string;
  getApiAccess(): Promise<ApiAccessOverview>;
  getApiKeys(): Promise<ApiKeyItem[]>;
  createApiKey(input: { name: string; scopes: ApiScopeName[] }): Promise<CreatedApiKey>;
  revokeApiKey(apiKeyId: string): Promise<void>;
  getWebhookEndpoints(): Promise<WebhookEndpoint[]>;
  createWebhookEndpoint(input: {
    url: string;
    description?: string;
    events: WebhookEventName[];
  }): Promise<WebhookEndpointWithSecret>;
  updateWebhookEndpoint(input: {
    endpointId: string;
    url?: string;
    events?: WebhookEventName[];
    enabled?: boolean;
  }): Promise<WebhookEndpoint>;
  deleteWebhookEndpoint(endpointId: string): Promise<void>;
  rotateWebhookSecret(endpointId: string): Promise<WebhookEndpointWithSecret>;
  sendWebhookTest(endpointId: string): Promise<void>;
  getWebhookDeliveries(query: {
    endpointId?: string;
    status?: WebhookDeliveryStatus;
    page?: number;
  }): Promise<OpenApiPage<WebhookDelivery>>;
  retryWebhookDelivery(deliveryId: string): Promise<void>;
  // Open API, back office.
  getAdminApiKeys(query: {
    status?: 'active' | 'revoked';
    search?: string;
    page?: number;
  }): Promise<OpenApiPage<AdminApiKey>>;
  getAdminApiKeyRequests(apiKeyId: string, page?: number): Promise<OpenApiPage<ApiRequestLogEntry>>;
  revokeAdminApiKey(apiKeyId: string): Promise<void>;
  getOrganizationApiAccess(organizationId: string): Promise<OrganizationApiAccess>;
  setOrganizationApiAccess(input: {
    organizationId: string;
    writeAccess?: boolean;
    enterpriseLimits?: boolean;
  }): Promise<OrganizationApiAccess>;

  // AI assistants — streamed; resolves once the stream has ended.
  streamCampaignBrief(input: AiBriefRequest, options: AiStreamOptions<AiBriefDraft>): Promise<void>;
  streamContentIdeas(input: AiIdeasRequest, options: AiStreamOptions<AiIdeasResult>): Promise<void>;
  /** The creator's last ideas for the campaign, or null when they have none. */
  getSavedContentIdeas(campaignId: string): Promise<SavedAiIdeas | null>;
  getAiSettings(): Promise<AiSettings>;
  getAiModels(provider: AiProviderId): Promise<AiModel[]>;
  updateAiSettings(input: { provider: AiProviderId; model: string }): Promise<AiSettings>;
  resetAiSettings(): Promise<AiSettings>;
  testAiConnection(): Promise<AiConnectionTest>;

  // Templated outreach and negotiation (spec §9)
  getCampaignOutreach(campaignId: string): Promise<OutreachThread[]>;
  getBrandOutreachThread(campaignId: string, invitationId: string): Promise<OutreachThread>;
  sendOutreachFollowUp(campaignId: string, invitationId: string): Promise<OutreachThread>;
  respondToOfferAsBrand(input: OfferResponseInput & { campaignId: string }): Promise<OutreachThread>;
  getOutreachQuota(): Promise<OutreachQuota>;
  getMyOffers(): Promise<OutreachThread[]>;
  getMyOffer(invitationId: string): Promise<OutreachThread>;
  respondToOffer(input: OfferResponseInput): Promise<OutreachThread>;
  getOutreachSettings(): Promise<OutreachSettings>;
  updateOutreachSettings(input: Partial<OutreachSettings>): Promise<OutreachSettings>;
  getMutedBrands(): Promise<MutedBrand[]>;
  muteBrand(organizationId: string): Promise<void>;
  unmuteBrand(organizationId: string): Promise<void>;
  getAdminOutreachMessages(filter: AdminOutreachFilter): Promise<AdminPage<AdminOutreachMessage>>;
  getAdminOutreachThread(invitationId: string): Promise<OutreachThread>;
}
