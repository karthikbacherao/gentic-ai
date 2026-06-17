import type { IntegrationScopingBundle } from '@repo/integrations/admin';
import type { ProfileSaveInput } from '@repo/integrations/profile';
import type { ConnectionListItem } from '@/lib/gentic/integrations/connection-dto';
import type { IntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';

const base = `/api/gentic/admin/integrations`;

async function adminFetch<T>(
  path: string,
  headers: Record<string, string>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      'Content-Type': `application/json`,
      ...headers,
      ...init?.headers,
    },
  });
  const json = (await response.json()) as {
    success?: boolean;
    data?: T;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(json.error ?? `Request failed (${response.status})`);
  }
  return json.data as T;
}

export async function listConnections(
  headers: Record<string, string>,
): Promise<ConnectionListItem[]> {
  return adminFetch<ConnectionListItem[]>(`/connections`, headers);
}

export async function listSyncStates(
  headers: Record<string, string>,
  options: { connectionId?: string; limit?: number } = {},
): Promise<IntegrationSyncStateRow[]> {
  const params = new URLSearchParams();
  if (options.connectionId) params.set('connectionId', options.connectionId);
  if (options.limit != null) params.set('limit', String(options.limit));
  const query = params.toString();
  return adminFetch<IntegrationSyncStateRow[]>(
    `/sync-states${query ? `?${query}` : ''}`,
    headers,
  );
}

export async function createConnection(
  headers: Record<string, string>,
  body: { vendor: string; displayName?: string; apiKey: string },
): Promise<ConnectionListItem> {
  return adminFetch<ConnectionListItem>(`/connections`, headers, {
    method: `POST`,
    body: JSON.stringify(body),
  });
}

export async function getConnectionDetail(
  headers: Record<string, string>,
  connectionId: string,
): Promise<{
  profile: {
    cron: string | null;
    timeZone: string | null;
    dedupeKeyTemplate: string | null;
    profileContentHash: string;
    connectorVersion: string;
    opConfigs: Array<{
      opId: string;
      fieldMap: unknown;
      filters: unknown;
      writeAllowlist: unknown;
    }>;
  } | null;
} & ConnectionListItem> {
  return adminFetch(`/connections/${connectionId}`, headers);
}

export async function rotateConnectionKey(
  headers: Record<string, string>,
  connectionId: string,
  apiKey: string,
): Promise<{ keyFingerprintSuffix: string | null }> {
  return adminFetch(`/connections/${connectionId}/rotate-key`, headers, {
    method: `POST`,
    body: JSON.stringify({ apiKey }),
  });
}

export async function softDeleteConnection(
  headers: Record<string, string>,
  connectionId: string,
): Promise<void> {
  const response = await fetch(`${base}/connections/${connectionId}`, {
    method: `PATCH`,
    headers: {
      'Content-Type': `application/json`,
      ...headers,
    },
    body: JSON.stringify({ action: `soft_delete` }),
  });
  if (!response.ok) {
    const json = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(json.error ?? `Request failed (${response.status})`);
  }
}

export async function fetchScopingBundles(
  headers: Record<string, string>,
  vendor: string,
): Promise<{
  bundles: IntegrationScopingBundle[];
  defaultConnectionKind: string;
}> {
  const data = await adminFetch<{
    bundles: IntegrationScopingBundle[];
    defaultConnectionKind: string;
  }>(`/scoping/${vendor}`, headers);
  return {
    bundles: data.bundles,
    defaultConnectionKind: data.defaultConnectionKind,
  };
}

export async function saveProfile(
  headers: Record<string, string>,
  connectionId: string,
  body: ProfileSaveInput,
): Promise<{ profileContentHash: string; profileId: string }> {
  return adminFetch(`/profiles/${connectionId}`, headers, {
    method: `PUT`,
    body: JSON.stringify(body),
  });
}
