'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApi } from '@/shared/api';

const ROOT = ['admin', 'open-api'] as const;

export function useAdminApiKeys(query: { status?: 'active' | 'revoked'; search?: string; page: number }) {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'keys', query], queryFn: () => api.getAdminApiKeys(query) });
}

export function useAdminApiKeyRequests(apiKeyId: string | null, page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'requests', apiKeyId, page],
    queryFn: () => api.getAdminApiKeyRequests(apiKeyId as string, page),
    enabled: apiKeyId !== null,
  });
}

export function useRevokeAdminApiKey() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (apiKeyId: string) => api.revokeAdminApiKey(apiKeyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...ROOT, 'keys'] }),
  });
}

export function useOrganizationApiAccess(organizationId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: [...ROOT, 'access', organizationId],
    queryFn: () => api.getOrganizationApiAccess(organizationId as string),
    enabled: organizationId !== null,
  });
}

export function useSetOrganizationApiAccess() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { organizationId: string; writeAccess?: boolean; enterpriseLimits?: boolean }) =>
      api.setOrganizationApiAccess(input),
    onSuccess: (access) =>
      queryClient.setQueryData([...ROOT, 'access', access.organizationId], access),
  });
}
