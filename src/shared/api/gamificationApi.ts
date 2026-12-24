import type {
  AdminBadge,
  AdminBadgeInput,
  AdminChallenge,
  AdminCreatorXp,
  CampaignChallengeInput,
  Challenge,
  CreatorAchievements,
  CreatorProgress,
  FundingQuote,
  GameBadge,
  Leaderboard,
  LeaderboardFilter,
  PlatformChallengeInput,
  ProgramMember,
} from './gamificationTypes';

/** Levels, badges, leaderboards and challenges (backend: the gamification module). */
export interface GamificationApi {
  getMyProgress(): Promise<CreatorProgress>;
  /** An Icon creator joins or leaves Zeyoo's creator programme. */
  replyToCreatorProgram(join: boolean): Promise<CreatorProgress>;
  getLeaderboard(filter: LeaderboardFilter): Promise<Leaderboard>;
  /** Zeyoo's challenges: running, and ended in the last 30 days. */
  getChallenges(): Promise<Challenge[]>;
  getChallenge(challengeId: string): Promise<Challenge>;
  /** A campaign's challenge; null when it has none. */
  getCampaignChallenge(campaignId: string): Promise<Challenge | null>;
  saveCampaignChallenge(campaignId: string, input: CampaignChallengeInput): Promise<Challenge | null>;
  removeCampaignChallenge(campaignId: string): Promise<void>;
  getFundingQuote(campaignId: string): Promise<FundingQuote>;
  getCreatorAchievements(creatorId: string): Promise<CreatorAchievements>;

  getAdminChallenges(): Promise<AdminChallenge[]>;
  getAdminChallenge(challengeId: string): Promise<Challenge>;
  createPlatformChallenge(input: PlatformChallengeInput): Promise<Challenge>;
  cancelChallenge(challengeId: string): Promise<void>;
  getAdminBadges(): Promise<AdminBadge[]>;
  createBadge(input: AdminBadgeInput): Promise<GameBadge>;
  setBadgeActive(badgeId: string, active: boolean): Promise<GameBadge>;
  giveBadge(badgeId: string, creatorId: string): Promise<void>;
  takeBadge(badgeId: string, creatorId: string): Promise<void>;
  getAdminCreatorXp(creatorId: string): Promise<AdminCreatorXp>;
  getProgramMembers(): Promise<ProgramMember[]>;
}

type Request = <T>(method: string, path: string, body?: unknown) => Promise<T>;

export function gamificationApi(request: Request): GamificationApi {
  const admin = '/admin/gamification';
  return {
    getMyProgress: () => request('GET', '/me/progress'),
    replyToCreatorProgram: (join) => request('PUT', '/me/progress/program', { join }),
    getLeaderboard({ period, country, categoryId }) {
      const query = new URLSearchParams({ period });
      if (country) query.set('country', country);
      if (categoryId) query.set('categoryId', categoryId);
      return request('GET', `/leaderboards?${query}`);
    },
    getChallenges: () => request('GET', '/challenges'),
    getChallenge: (challengeId) => request('GET', `/challenges/${challengeId}`),
    async getCampaignChallenge(campaignId) {
      return (await request<{ challenge: Challenge | null }>('GET', `/campaigns/${campaignId}/challenge`)).challenge;
    },
    async saveCampaignChallenge(campaignId, input) {
      return (await request<{ challenge: Challenge | null }>('PUT', `/campaigns/${campaignId}/challenge`, input)).challenge;
    },
    removeCampaignChallenge: (campaignId) => request('DELETE', `/campaigns/${campaignId}/challenge`),
    getFundingQuote: (campaignId) => request('GET', `/campaigns/${campaignId}/funding/quote`),
    getCreatorAchievements: (creatorId) => request('GET', `/creators/${creatorId}/achievements`),

    getAdminChallenges: () => request('GET', `${admin}/challenges`),
    getAdminChallenge: (challengeId) => request('GET', `${admin}/challenges/${challengeId}`),
    createPlatformChallenge: (input) => request('POST', `${admin}/challenges`, input),
    cancelChallenge: (challengeId) => request('POST', `${admin}/challenges/${challengeId}/cancel`),
    getAdminBadges: () => request('GET', `${admin}/badges`),
    createBadge: (input) => request('POST', `${admin}/badges`, input),
    setBadgeActive: (badgeId, active) => request('PATCH', `${admin}/badges/${badgeId}`, { active }),
    giveBadge: (badgeId, creatorId) => request('PUT', `${admin}/badges/${badgeId}/creators/${creatorId}`),
    takeBadge: (badgeId, creatorId) => request('DELETE', `${admin}/badges/${badgeId}/creators/${creatorId}`),
    getAdminCreatorXp: (creatorId) => request('GET', `${admin}/creators/${creatorId}`),
    getProgramMembers: () => request('GET', `${admin}/program`),
  };
}
