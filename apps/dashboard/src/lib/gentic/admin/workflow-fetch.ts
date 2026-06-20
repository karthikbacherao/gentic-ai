/**
 * Client-side helpers for Gentic Dashboard workflow admin APIs.
 */

export const genticWorkflowsPath = '/api/gentic/admin/workflows';
export const genticWorkflowInstancesPath = '/api/gentic/admin/workflows/instances';

export function genticWorkflowInstancePath(instanceId: string): string {
  return `/api/gentic/admin/workflows/instances/${encodeURIComponent(instanceId)}`;
}

export function genticWorkflowInstancesListPath(options?: {
  status?: string;
  definitionKey?: string;
  limit?: number;
}): string {
  const params = new URLSearchParams();
  if (options?.status?.trim()) params.set('status', options.status.trim());
  if (options?.definitionKey?.trim()) params.set('definitionKey', options.definitionKey.trim());
  if (options?.limit !== undefined) params.set('limit', String(options.limit));
  const qs = params.toString();
  return qs ? `${genticWorkflowInstancesPath}?${qs}` : genticWorkflowInstancesPath;
}

export function genticSchedulesPath(options?: { status?: string }): string {
  const params = new URLSearchParams();
  if (options?.status?.trim()) {
    params.set('status', options.status.trim());
  }
  const qs = params.toString();
  return qs ? `/api/gentic/admin/schedules?${qs}` : '/api/gentic/admin/schedules';
}

export function genticSchedulePath(scheduleId: string): string {
  return `/api/gentic/admin/schedules/${encodeURIComponent(scheduleId)}`;
}

export function genticScheduleRunNowPath(scheduleId: string): string {
  return `/api/gentic/admin/schedules/${encodeURIComponent(scheduleId)}/run-now`;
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
      (typeof json.error === 'string' && json.error.trim()) ||
      (typeof json.message === 'string' && json.message.trim()) ||
      `Request failed (${res.status})`;
    const err = new Error(message) as Error & {
      dependencyIssues?: unknown;
      diagnostics?: unknown;
      compiledGraph?: unknown;
    };
    if (Array.isArray(json.dependencyIssues)) {
      err.dependencyIssues = json.dependencyIssues;
    }
    if (Array.isArray(json.diagnostics)) {
      err.diagnostics = json.diagnostics;
    }
    if (json.compiledGraph !== undefined) {
      err.compiledGraph = json.compiledGraph;
    }
    throw err;
  }
  return json as T;
}
