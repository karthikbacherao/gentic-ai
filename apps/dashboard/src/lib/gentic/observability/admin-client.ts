import type {
  GenticActivityLogEntry,
  GenticAuditEntry,
  GenticBillingSummary,
  GenticObservabilitySummary,
  GenticPiiSummary,
  GenticWidgetAnalyticsEvent,
  GenticWidgetEventSummary,
} from '@/lib/gentic/observability/types';

const base = '/api/gentic/admin';

async function genticFetch<T>(
  path: string,
  headers: Record<string, string>,
): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    headers: { 'Content-Type': 'application/json', ...headers },
    cache: 'no-store',
  });
  const json = (await response.json()) as { success?: boolean; error?: string };
  if (!response.ok) {
    throw new Error(json.error ?? `Request failed (${response.status})`);
  }
  return json as T;
}

export async function fetchObservabilitySummary(
  headers: Record<string, string>,
): Promise<GenticObservabilitySummary> {
  const json = await genticFetch<{ summary: GenticObservabilitySummary }>(
    '/observability/summary',
    headers,
  );
  return json.summary;
}

export async function fetchActivityLogs(
  headers: Record<string, string>,
  params?: { agentId?: string; limit?: number },
): Promise<GenticActivityLogEntry[]> {
  const search = new URLSearchParams();
  if (params?.agentId) search.set('agentId', params.agentId);
  if (params?.limit) search.set('limit', String(params.limit));
  const suffix = search.toString() ? `?${search}` : '';
  const json = await genticFetch<{ activity: GenticActivityLogEntry[] }>(
    `/activity${suffix}`,
    headers,
  );
  return json.activity;
}

export async function fetchWidgetAnalytics(
  headers: Record<string, string>,
  params?: { eventType?: string; limit?: number },
): Promise<{ events: GenticWidgetAnalyticsEvent[]; summary: GenticWidgetEventSummary[] }> {
  const search = new URLSearchParams();
  if (params?.eventType) search.set('eventType', params.eventType);
  if (params?.limit) search.set('limit', String(params.limit));
  const suffix = search.toString() ? `?${search}` : '';
  return genticFetch<{ events: GenticWidgetAnalyticsEvent[]; summary: GenticWidgetEventSummary[] }>(
    `/analytics/widgets${suffix}`,
    headers,
  );
}

export async function fetchAuditFeed(
  headers: Record<string, string>,
  limit = 100,
): Promise<GenticAuditEntry[]> {
  const json = await genticFetch<{ entries: GenticAuditEntry[] }>(
    `/audit?limit=${limit}`,
    headers,
  );
  return json.entries;
}

export async function fetchPiiSummary(
  headers: Record<string, string>,
): Promise<GenticPiiSummary> {
  const json = await genticFetch<{ summary: GenticPiiSummary }>('/security/pii', headers);
  return json.summary;
}

export async function fetchBilling(
  headers: Record<string, string>,
  limit = 100,
): Promise<GenticBillingSummary> {
  const json = await genticFetch<{ billing: GenticBillingSummary }>(
    `/billing?limit=${limit}`,
    headers,
  );
  return json.billing;
}
