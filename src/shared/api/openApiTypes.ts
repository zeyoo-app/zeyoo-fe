/** Open API (Settings → API): keys, scopes, webhooks, and the staff view of them. */

export type ApiScopeName =
  | 'campaigns:read'
  | 'campaigns:write'
  | 'submissions:read'
  | 'submissions:review'
  | 'analytics:read'
  | 'creators:read'
  | 'webhooks:manage';

export type WebhookEventName =
  | 'campaign.published'
  | 'campaign.closed'
  | 'submission.created'
  | 'submission.approved'
  | 'submission.rejected'
  | 'metrics.updated';

export interface ApiKeyItem {
  id: string;
  name: string;
  /** The visible start of the key, e.g. zk_live_1a2b3c4d5e6f. */
  prefix: string;
  scopes: ApiScopeName[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface CreatedApiKey {
  apiKey: ApiKeyItem;
  /** The whole key, shown once. */
  plaintext: string;
}

export interface ApiAccessOverview {
  writeAccess: boolean;
  enterpriseLimits: boolean;
  requestsPerMinute: number;
  scopes: { scope: ApiScopeName; requiresWriteAccess: boolean; available: boolean }[];
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  description: string | null;
  events: WebhookEventName[];
  disabledAt: string | null;
  createdAt: string;
}

export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  secret: string;
}

export type WebhookDeliveryStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  eventId: string;
  eventType: string;
  status: WebhookDeliveryStatus;
  attempts: number;
  responseStatus: number | null;
  lastError: string | null;
  nextAttemptAt: string | null;
  lastAttemptAt: string | null;
  createdAt: string;
  payload: unknown;
}

export interface OpenApiPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminApiKey extends ApiKeyItem {
  organizationId: string;
  organizationName: string;
  requestsLast24h: number;
}

export interface ApiRequestLogEntry {
  id: string;
  method: string;
  route: string;
  status: number;
  durationMs: number;
  createdAt: string;
}

export interface OrganizationApiAccess {
  organizationId: string;
  writeAccess: boolean;
  enterpriseLimits: boolean;
  requestsPerMinute: number;
}
