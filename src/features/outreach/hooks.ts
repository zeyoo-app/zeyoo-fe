'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  useApi,
  type AdminOutreachFilter,
  type OfferResponseInput,
  type OutreachSettings,
} from '@/shared/api';
import { useI18n } from '@/shared/i18n';

export const outreachKeys = {
  campaign: (campaignId: string) => ['outreach', 'campaign', campaignId] as const,
  brandThread: (campaignId: string, invitationId: string) =>
    ['outreach', 'campaign', campaignId, invitationId] as const,
  quota: ['outreach', 'quota'] as const,
  mine: ['outreach', 'mine'] as const,
  myThread: (invitationId: string) => ['outreach', 'mine', invitationId] as const,
  settings: ['outreach', 'settings'] as const,
  mutes: ['outreach', 'mutes'] as const,
  admin: (filter: AdminOutreachFilter) => ['admin', 'outreach', filter] as const,
  adminThread: (invitationId: string) => ['admin', 'outreach', 'thread', invitationId] as const,
};

// --- Brand ------------------------------------------------------------------------

export function useCampaignOutreach(campaignId: string) {
  const api = useApi();
  return useQuery({
    queryKey: outreachKeys.campaign(campaignId),
    queryFn: () => api.getCampaignOutreach(campaignId),
  });
}

export function useBrandOutreachThread(campaignId: string, invitationId: string) {
  const api = useApi();
  return useQuery({
    queryKey: outreachKeys.brandThread(campaignId, invitationId),
    queryFn: () => api.getBrandOutreachThread(campaignId, invitationId),
  });
}

export function useOutreachQuota(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: outreachKeys.quota, queryFn: () => api.getOutreachQuota(), enabled });
}

export function useSendFollowUp(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => api.sendOutreachFollowUp(campaignId, invitationId),
    onSuccess: (thread) => {
      queryClient.setQueryData(outreachKeys.brandThread(campaignId, thread.invitationId), thread);
      queryClient.invalidateQueries({ queryKey: outreachKeys.campaign(campaignId) });
    },
  });
}

export function useRespondAsBrand(campaignId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OfferResponseInput) => api.respondToOfferAsBrand({ ...input, campaignId }),
    onSuccess: (thread) => {
      queryClient.setQueryData(outreachKeys.brandThread(campaignId, thread.invitationId), thread);
      queryClient.invalidateQueries({ queryKey: outreachKeys.campaign(campaignId) });
    },
  });
}

// --- Creator ----------------------------------------------------------------------

export function useMyOffers() {
  const api = useApi();
  return useQuery({ queryKey: outreachKeys.mine, queryFn: () => api.getMyOffers() });
}

export function useMyOffer(invitationId: string) {
  const api = useApi();
  return useQuery({
    queryKey: outreachKeys.myThread(invitationId),
    queryFn: () => api.getMyOffer(invitationId),
  });
}

export function useRespondToOffer() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OfferResponseInput) => api.respondToOffer(input),
    onSuccess: (thread) => {
      queryClient.setQueryData(outreachKeys.myThread(thread.invitationId), thread);
      queryClient.invalidateQueries({ queryKey: outreachKeys.mine });
      queryClient.invalidateQueries({ queryKey: ['creator', 'invitations'] });
    },
  });
}

export function useOutreachSettings() {
  const api = useApi();
  return useQuery({ queryKey: outreachKeys.settings, queryFn: () => api.getOutreachSettings() });
}

export function useUpdateOutreachSettings() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<OutreachSettings>) => api.updateOutreachSettings(input),
    onSuccess: (settings) => queryClient.setQueryData(outreachKeys.settings, settings),
  });
}

export function useMutedBrands() {
  const api = useApi();
  return useQuery({ queryKey: outreachKeys.mutes, queryFn: () => api.getMutedBrands() });
}

export function useMuteBrand() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ organizationId, mute }: { organizationId: string; mute: boolean }) =>
      mute ? api.muteBrand(organizationId) : api.unmuteBrand(organizationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: outreachKeys.mutes }),
  });
}

/**
 * Tells the API the creator's time zone and language, so outreach pushes respect their
 * quiet hours (22:00–08:00) and templates arrive in their language. Runs once per change.
 */
export function useSyncOutreachDelivery(enabled: boolean) {
  const api = useApi();
  const { locale } = useI18n();
  useEffect(() => {
    if (!enabled) return;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const key = `zeyoo.outreach-delivery:${timeZone}:${locale}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
    } catch {
      // Storage may be blocked; syncing again is harmless.
    }
    api
      .updateOutreachSettings({ timeZone, locale })
      .then(() => {
        try {
          window.sessionStorage.setItem(key, '1');
        } catch {
          // ignore
        }
      })
      .catch(() => undefined);
  }, [api, enabled, locale]);
}

// --- Staff ------------------------------------------------------------------------

export function useAdminOutreachMessages(filter: AdminOutreachFilter) {
  const api = useApi();
  return useQuery({
    queryKey: outreachKeys.admin(filter),
    queryFn: () => api.getAdminOutreachMessages(filter),
  });
}

export function useAdminOutreachThread(invitationId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: outreachKeys.adminThread(invitationId ?? ''),
    queryFn: () => api.getAdminOutreachThread(invitationId as string),
    enabled: Boolean(invitationId),
  });
}
