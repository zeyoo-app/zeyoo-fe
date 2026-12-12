'use client';

import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { CreatePerkCampaignInput, DiscoverOptions, StoreLocationInput } from '@/shared/api';

/** Discover, filtered to All / Cash / Perks and sorted newest or nearest. */
export function useDiscoverFeed(options: DiscoverOptions) {
  const api = useApi();
  const near = options.location ? `${options.location.lat},${options.location.lng}` : '';
  return useQuery({
    queryKey: queryKeys.discoverFeed(options.kind, options.sort, near),
    queryFn: () => api.getDiscoverCampaigns(options),
  });
}

/** The creator's own place in a Perk campaign; null until they join. */
export function useMyParticipation(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.myParticipation(campaignId),
    queryFn: () => api.getMyParticipation(campaignId),
    enabled,
  });
}

export function useMyParticipations() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.myParticipations, queryFn: () => api.getMyParticipations() });
}

/** Join, or leave: either way the campaign's spot count and the creator's lists change. */
function useParticipationMutation<TResult>(run: (campaignId: string) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (_result, campaignId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myParticipation(campaignId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myParticipations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.campaign(campaignId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.discoverCampaigns });
    },
  });
}

export function useParticipate() {
  const api = useApi();
  return useParticipationMutation((campaignId) => api.participate(campaignId));
}

export function useLeaveParticipation() {
  const api = useApi();
  return useParticipationMutation((campaignId) => api.leaveParticipation(campaignId));
}

export function useMyVouchers() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.myVouchers, queryFn: () => api.getMyVouchers() });
}

export function useVoucher(voucherId: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.voucher(voucherId), queryFn: () => api.getVoucher(voucherId) });
}

export function useRedeemVoucher(voucherId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.redeemVoucher(voucherId),
    onSuccess: (voucher) => {
      queryClient.setQueryData(queryKeys.voucher(voucherId), voucher);
      void queryClient.invalidateQueries({ queryKey: queryKeys.myVouchers });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myParticipations });
    },
  });
}

export function useCampaignParticipants(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.campaignParticipants(campaignId),
    queryFn: () => api.getCampaignParticipants(campaignId),
    enabled,
  });
}

export function usePerksSummary(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.perksSummary, queryFn: () => api.getPerksSummary(), enabled });
}

export function useCreatePerkCampaign() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePerkCampaignInput) => api.createPerkCampaign(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandCampaigns });
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandDashboard });
    },
  });
}

/**
 * Subscribe & Publish (or just Publish, when the company already has the plan). When
 * Stripe needs the brand — no saved card, or the bank wants a confirmation — the browser
 * goes there and comes back to the campaign page once it is paid.
 */
export function useSubscribeAndPublish() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (campaignId: string) => api.subscribeAndPublish(campaignId),
    onSuccess: (result, campaignId) => {
      if (result.status !== 'published') {
        window.location.assign(result.url);
        return;
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.campaign(campaignId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandCampaigns });
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandDashboard });
      void queryClient.invalidateQueries({ queryKey: queryKeys.brandBilling });
      void queryClient.invalidateQueries({ queryKey: queryKeys.perksSummary });
    },
  });
}

export function useUpdateStoreLocation() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StoreLocationInput) => api.updateStoreLocation(input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.brandProfile }),
  });
}

export interface BrowserLocation {
  lat: number;
  lng: number;
}

/**
 * The browser's rough position for "Nearest to me": asked for only when the creator picks
 * that sort, rounded to about 100 m, kept in memory and never stored.
 */
export function useBrowserLocation() {
  const [location, setLocation] = useState<BrowserLocation | null>(null);
  const [denied, setDenied] = useState(false);
  const [locating, setLocating] = useState(false);

  const locate = useCallback(
    () =>
      new Promise<BrowserLocation | null>((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          setDenied(true);
          resolve(null);
          return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const round = (value: number) => Math.round(value * 1000) / 1000;
            const found = { lat: round(position.coords.latitude), lng: round(position.coords.longitude) };
            setDenied(false);
            setLocation(found);
            setLocating(false);
            resolve(found);
          },
          () => {
            setDenied(true);
            setLocating(false);
            resolve(null);
          },
          { maximumAge: 10 * 60_000, timeout: 15_000 },
        );
      }),
    [],
  );

  return { location, denied, locating, locate };
}
