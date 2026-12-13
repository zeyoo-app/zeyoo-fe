'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApi } from '@/shared/api';
import type { ApiScopeName, WebhookDeliveryStatus, WebhookEventName } from '@/shared/api';

const ROOT = ['open-api'] as const;
const KEYS = [...ROOT, 'keys'] as const;
const ENDPOINTS = [...ROOT, 'webhooks'] as const;
const DELIVERIES = [...ROOT, 'deliveries'] as const;

export function useApiAccess() {
  const api = useApi();
  return useQuery({ queryKey: [...ROOT, 'access'], queryFn: () => api.getApiAccess() });
}

export function useApiKeys() {
  const api = useApi();
  return useQuery({ queryKey: KEYS, queryFn: () => api.getApiKeys() });
}

export function useCreateApiKey() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; scopes: ApiScopeName[] }) => api.createApiKey(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS }),
  });
}

export function useRevokeApiKey() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (apiKeyId: string) => api.revokeApiKey(apiKeyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS }),
  });
}

export function useWebhookEndpoints() {
  const api = useApi();
  return useQuery({ queryKey: ENDPOINTS, queryFn: () => api.getWebhookEndpoints() });
}

export function useCreateWebhookEndpoint() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { url: string; description?: string; events: WebhookEventName[] }) =>
      api.createWebhookEndpoint(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ENDPOINTS }),
  });
}

export function useUpdateWebhookEndpoint() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { endpointId: string; events?: WebhookEventName[]; enabled?: boolean }) =>
      api.updateWebhookEndpoint(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ENDPOINTS }),
  });
}

export function useDeleteWebhookEndpoint() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (endpointId: string) => api.deleteWebhookEndpoint(endpointId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROOT }),
  });
}

export function useRotateWebhookSecret() {
  const api = useApi();
  return useMutation({ mutationFn: (endpointId: string) => api.rotateWebhookSecret(endpointId) });
}

export function useSendWebhookTest() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (endpointId: string) => api.sendWebhookTest(endpointId),
    // The ping is sent in the background; show it in the log a moment later.
    onSuccess: () => {
      setTimeout(() => void queryClient.invalidateQueries({ queryKey: DELIVERIES }), 1500);
    },
  });
}

export function useWebhookDeliveries(query: { status?: WebhookDeliveryStatus; page: number }) {
  const api = useApi();
  return useQuery({
    queryKey: [...DELIVERIES, query],
    queryFn: () => api.getWebhookDeliveries(query),
    refetchInterval: 30_000,
  });
}

export function useRetryWebhookDelivery() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deliveryId: string) => api.retryWebhookDelivery(deliveryId),
    onSuccess: () => {
      setTimeout(() => void queryClient.invalidateQueries({ queryKey: DELIVERIES }), 1500);
    },
  });
}
