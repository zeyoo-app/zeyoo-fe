'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { AdminCampaignStatus, AdminUserQuery, AiProviderId, StaffRole } from '@/shared/api';

const ROOT = ['admin'] as const;

export function useAdminOverview() {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'overview'],
    queryFn: () => api.getAdminOverview(),
    refetchInterval: 30_000,
  });
}

export function useAdminUsers(query: AdminUserQuery & { page?: number }) {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'users', query], queryFn: () => api.getAdminUsers(query) });
}

export function useAdminUserDetail(userId: string) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'user', userId],
    queryFn: () => api.getAdminUserDetail(userId),
  });
}

export function useAdminOrganizations(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'organizations', page],
    queryFn: () => api.getAdminOrganizations(page),
  });
}

/** Switches enterprise SSO on or off for an organization (a paid feature, off by default). */
export function useSetOrganizationSso() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { organizationId: string; enabled: boolean }) => api.setAdminOrganizationSso(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...ROOT, 'organizations'] }),
  });
}

export function useAdminCampaigns(query: { status?: AdminCampaignStatus; search?: string; page?: number }) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'campaigns', query],
    queryFn: () => api.getAdminCampaigns(query),
  });
}

export function useAdminFundings(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'fundings', page],
    queryFn: () => api.getAdminFundings(page),
  });
}

export function useAdminWithdrawals(scope: 'open' | 'history', page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'withdrawals', scope, page],
    queryFn: () => api.getAdminWithdrawals(scope, page),
  });
}

export function useAdminVerifications(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'verifications', page],
    queryFn: () => api.getAdminVerifications(page),
  });
}

export function useAdminStaff() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'staff'], queryFn: () => api.getAdminStaff() });
}

export function useAdminBilling() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'billing'], queryFn: () => api.getAdminBilling() });
}

export function useAdminCategories() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'categories'], queryFn: () => api.getAdminCategories() });
}

export function useAdminAuditLog(page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'audit', page],
    queryFn: () => api.getAdminAuditLog(page),
  });
}

/** Any admin write can change counts and lists across screens, so refresh them all. */
function useRefreshAdmin() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ROOT });
}

export function useSetUserSuspended() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { userId: string; suspended: boolean }) => api.setAdminUserSuspended(input),
    onSuccess: refresh,
  });
}

/** A Clipping campaign's source videos, blocked ones included. */
export function useAdminClipSources(campaignId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminClipSources(campaignId),
    queryFn: () => api.getAdminClipSources(campaignId),
  });
}

export function useBlockClipSource(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, reason }: { sourceId: string; reason: string }) =>
      api.blockClipSource(sourceId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminClipSources(campaignId) }),
  });
}

export function useUnblockClipSource(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) => api.unblockClipSource(sourceId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminClipSources(campaignId) }),
  });
}

export function useCloseCampaign() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (campaignId: string) => api.closeAdminCampaign(campaignId),
    onSuccess: refresh,
  });
}

export function useRefundCampaign() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (campaignId: string) => api.refundAdminCampaign(campaignId),
    onSuccess: refresh,
  });
}

export function useDecideWithdrawal() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: {
      withdrawalId: string;
      action: 'approve' | 'reject' | 'hold' | 'release';
      reason?: string;
    }) => api.decideAdminWithdrawal(input),
    onSuccess: refresh,
  });
}

export function useCreateCategory() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (name: string) => api.createAdminCategory(name),
    onSuccess: refresh,
  });
}

export function useReviewVerification() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { userId: string; approve: boolean; note?: string }) =>
      api.reviewAdminVerification(input),
    onSuccess: refresh,
  });
}

export function useAddStaff() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { email: string; role: StaffRole }) => api.addAdminStaff(input),
    onSuccess: refresh,
  });
}

export function useSetStaffRole() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { staffId: string; role: StaffRole }) => api.setAdminStaffRole(input),
    onSuccess: refresh,
  });
}

export function useSetStaffActive() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { staffId: string; active: boolean }) => api.setAdminStaffActive(input),
    onSuccess: refresh,
  });
}

export function useAiSettings() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'ai', 'settings'], queryFn: () => api.getAiSettings() });
}

export function useAiModels(provider: AiProviderId | null) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'ai', 'models', provider],
    queryFn: () => api.getAiModels(provider as AiProviderId),
    enabled: provider !== null,
    retry: false,
  });
}

export function useUpdateAiSettings() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { provider: AiProviderId; model: string }) => api.updateAiSettings(input),
    onSuccess: refresh,
  });
}

export function useResetAiSettings() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({ mutationFn: () => api.resetAiSettings(), onSuccess: refresh });
}

export function useTestAiConnection() {
  const api = useApi();
  return useMutation({ mutationFn: () => api.testAiConnection() });
}

export function usePlatformSettings() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'platform-settings'], queryFn: () => api.getPlatformSettings() });
}

export function useUpdatePlatformSettings() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: Parameters<typeof api.updatePlatformSettings>[0]) => api.updatePlatformSettings(input),
    onSuccess: refresh,
  });
}

export function useFeeOverrides() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'fee-overrides'], queryFn: () => api.getFeeOverrides() });
}

export function useSetFeeOverride() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: { organizationId: string; cashFeeBps: number; reason: string }) => api.setFeeOverride(input),
    onSuccess: refresh,
  });
}

export function useClearFeeOverride() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (organizationId: string) => api.clearFeeOverride(organizationId),
    onSuccess: refresh,
  });
}

export function useAdminCreatorKyc(userId: string) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'user', userId, 'kyc'],
    queryFn: () => api.getAdminCreatorKyc(userId),
  });
}

export function useRecordKycDocumentCheck() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: Parameters<typeof api.recordAdminKycDocumentCheck>[0]) =>
      api.recordAdminKycDocumentCheck(input),
    onSuccess: refresh,
  });
}

export function useClearKycDocumentCheck() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (userId: string) => api.clearAdminKycDocumentCheck(userId),
    onSuccess: refresh,
  });
}

export function useSetKycLimits() {
  const api = useApi();
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: (input: Parameters<typeof api.setAdminKycLimits>[0]) => api.setAdminKycLimits(input),
    onSuccess: refresh,
  });
}
