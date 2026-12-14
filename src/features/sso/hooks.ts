'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApi } from '@/shared/api';
import type { OrganizationSso, SaveSsoConnectionInput, SsoOrgRole } from '@/shared/api';

const SSO_KEY = ['brand', 'sso'] as const;

export function useOrganizationSso() {
  const api = useApi();
  return useQuery({ queryKey: SSO_KEY, queryFn: () => api.getOrganizationSso(), retry: false });
}

/** Every SSO mutation answers with the whole view, which replaces the cache. */
function useSsoMutation<T>(run: (input: T) => Promise<OrganizationSso>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (view) => queryClient.setQueryData(SSO_KEY, view),
  });
}

export function useAddSsoDomain() {
  const api = useApi();
  return useSsoMutation((domain: string) => api.addSsoDomain(domain));
}

export function useVerifySsoDomain() {
  const api = useApi();
  return useSsoMutation((domainId: string) => api.verifySsoDomain(domainId));
}

export function useRemoveSsoDomain() {
  const api = useApi();
  return useSsoMutation((domainId: string) => api.removeSsoDomain(domainId));
}

export function useSaveSsoConnection() {
  const api = useApi();
  return useSsoMutation((input: SaveSsoConnectionInput) => api.saveSsoConnection(input));
}

export function useRemoveSsoConnection() {
  const api = useApi();
  return useSsoMutation(() => api.removeSsoConnection());
}

export function useUpdateSsoPolicy() {
  const api = useApi();
  return useSsoMutation((input: { enforced?: boolean; defaultRole?: SsoOrgRole }) => api.updateSsoPolicy(input));
}
