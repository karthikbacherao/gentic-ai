/**
 * Client-side helpers for Gentic Dashboard knowledge admin APIs.
 * Tenant is resolved from session — no tenantId query param.
 */

export const genticKnowledgeCollectionsPath = '/api/gentic/admin/knowledge/collections';

export function genticKnowledgeJobsPath(options?: {
  parentOnly?: boolean;
  limit?: number;
}): string {
  const params = new URLSearchParams();
  if (options?.parentOnly) {
    params.set('parentOnly', '1');
  }
  if (options?.limit) {
    params.set('limit', String(options.limit));
  }
  const qs = params.toString();
  return qs ? `/api/gentic/admin/knowledge/jobs?${qs}` : '/api/gentic/admin/knowledge/jobs';
}

export function genticKnowledgeStatusPath(jobId: string): string {
  const params = new URLSearchParams({ jobId });
  return `/api/gentic/admin/knowledge/status?${params.toString()}`;
}

async function parseResponseJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text.trim()) {
    return {};
  }
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      res.ok ? 'Server returned an invalid response' : `Request failed (${res.status})`,
    );
  }
}

export async function genticAdminFetch<T>(
  path: string,
  authHeaders: Record<string, string>,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      ...authHeaders,
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  });
  const json = await parseResponseJson(res);
  if (!res.ok) {
    const message =
      typeof json.error === 'string' ? json.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json as T;
}
