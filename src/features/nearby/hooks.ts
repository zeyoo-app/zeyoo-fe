'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, useApi } from '@/shared/api';
import type { CampaignPlace, DiscoverKind, NearbyRangeKm } from '@/shared/api';

export function useCities() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.cities, queryFn: () => api.getCities(), staleTime: Infinity });
}

export function useMyLocation() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.myLocation, queryFn: () => api.getMyLocation() });
}

/** After the location changes, everything measured from it is stale. */
function useLocationMutation<TInput>(run: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['nearby'] });
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useSetHomeCity() {
  const api = useApi();
  return useLocationMutation((cityId: string) => api.setHomeCity(cityId));
}

export function useUpdateLocationSettings() {
  const api = useApi();
  return useLocationMutation((settings: { rangeKm?: NearbyRangeKm; alertsEnabled?: boolean }) =>
    api.updateLocationSettings(settings),
  );
}

export function useForgetMyLocation() {
  const api = useApi();
  return useLocationMutation(() => api.forgetMyLocation());
}

export function useNearbyCampaigns(rangeKm: NearbyRangeKm | undefined, kind: DiscoverKind, enabled: boolean) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.nearbyCampaigns(rangeKm ?? 0, kind),
    queryFn: () => api.getNearbyCampaigns({ rangeKm, kind }),
    enabled,
  });
}

export function useCampaignPlaces(campaignId: string, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.campaignPlaces(campaignId),
    queryFn: () => api.getCampaignPlaces(campaignId),
    enabled,
  });
}

export function useReplaceCampaignPlaces() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ campaignId, places }: { campaignId: string; places: CampaignPlace[] }) =>
      api.replaceCampaignPlaces(campaignId, places),
    onSuccess: (_result, { campaignId }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.campaignPlaces(campaignId) });
    },
  });
}

export function useCheckLocalAccess() {
  const api = useApi();
  return useMutation({ mutationFn: (campaignId: string) => api.checkLocalAccess(campaignId) });
}
