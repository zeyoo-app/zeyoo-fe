'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { AdminBadgeInput, CampaignChallengeInput, LeaderboardFilter, PlatformChallengeInput } from '@/shared/api';

export function useMyProgress() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.myProgress, queryFn: () => api.getMyProgress() });
}

export function useReplyToCreatorProgram() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (join: boolean) => api.replyToCreatorProgram(join),
    onSuccess: (progress) => queryClient.setQueryData(queryKeys.myProgress, progress),
  });
}

export function useLeaderboard(filter: LeaderboardFilter) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.leaderboard(filter), queryFn: () => api.getLeaderboard(filter) });
}

export function useChallenges() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.challenges, queryFn: () => api.getChallenges() });
}

export function useChallenge(challengeId: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.challenge(challengeId), queryFn: () => api.getChallenge(challengeId) });
}

export function useCampaignChallenge(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.campaignChallenge(campaignId),
    queryFn: () => api.getCampaignChallenge(campaignId),
    enabled,
  });
}

export function useFundingQuote(campaignId: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.fundingQuote(campaignId ?? ''),
    queryFn: () => api.getFundingQuote(campaignId as string),
    enabled: Boolean(campaignId),
  });
}

/** Saves the challenge, or removes it with null; the campaign's price changes with it. */
export function useSetCampaignChallenge(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CampaignChallengeInput | null) => {
      if (input) return api.saveCampaignChallenge(campaignId, input);
      await api.removeCampaignChallenge(campaignId);
      return null;
    },
    onSuccess: (challenge) => {
      queryClient.setQueryData(queryKeys.campaignChallenge(campaignId), challenge);
      return queryClient.invalidateQueries({ queryKey: queryKeys.fundingQuote(campaignId) });
    },
  });
}

export function useCreatorAchievements(creatorId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.creatorAchievements(creatorId ?? ''),
    queryFn: () => api.getCreatorAchievements(creatorId as string),
    enabled: creatorId !== null,
  });
}

// --- Back office -------------------------------------------------------------------

const ADMIN = ['admin', 'gamification'] as const;

export function useAdminChallenges() {
  const api = useApi();
  return useQuery({ queryKey: [...ADMIN, 'challenges'], queryFn: () => api.getAdminChallenges() });
}

export function useAdminChallenge(challengeId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: [...ADMIN, 'challenge', challengeId],
    queryFn: () => api.getAdminChallenge(challengeId as string),
    enabled: challengeId !== null,
  });
}

export function useAdminBadges() {
  const api = useApi();
  return useQuery({ queryKey: [...ADMIN, 'badges'], queryFn: () => api.getAdminBadges() });
}

export function useProgramMembers() {
  const api = useApi();
  return useQuery({ queryKey: [...ADMIN, 'program'], queryFn: () => api.getProgramMembers() });
}

export function useAdminCreatorXp(creatorId: string) {
  const api = useApi();
  return useQuery({
    queryKey: [...ADMIN, 'creator', creatorId],
    queryFn: () => api.getAdminCreatorXp(creatorId),
  });
}

function useAdminMutation<TInput, TResult>(run: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADMIN }),
  });
}

export function useCreatePlatformChallenge() {
  const api = useApi();
  return useAdminMutation((input: PlatformChallengeInput) => api.createPlatformChallenge(input));
}

export function useCancelChallenge() {
  const api = useApi();
  return useAdminMutation((challengeId: string) => api.cancelChallenge(challengeId));
}

export function useCreateBadge() {
  const api = useApi();
  return useAdminMutation((input: AdminBadgeInput) => api.createBadge(input));
}

export function useSetBadgeActive() {
  const api = useApi();
  return useAdminMutation(({ badgeId, active }: { badgeId: string; active: boolean }) =>
    api.setBadgeActive(badgeId, active),
  );
}

export function useChangeCreatorBadge() {
  const api = useApi();
  return useAdminMutation(
    ({ badgeId, creatorId, give }: { badgeId: string; creatorId: string; give: boolean }) =>
      give ? api.giveBadge(badgeId, creatorId) : api.takeBadge(badgeId, creatorId),
  );
}
