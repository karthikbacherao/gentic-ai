/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/admin/admin-fetch
 *
 * Client-side helpers for Askable operator admin APIs.
 */

export function adminAgentsListPath(tenantId?: string): string {
  const base = '/api/askable/admin/agents';
  if (!tenantId?.trim()) {
    return base;
  }
  return `${base}?tenantId=${encodeURIComponent(tenantId.trim())}`;
}

export function adminKnowledgeCollectionsPath(tenantId?: string): string {
  const base = '/api/askable/admin/knowledge/collections';
  if (!tenantId?.trim()) {
    return base;
  }
  return `${base}?tenantId=${encodeURIComponent(tenantId.trim())}`;
}

export function adminKnowledgeJobsPath(
  tenantId?: string,
  options?: { parentOnly?: boolean; limit?: number },
): string {
  const params = new URLSearchParams();
  if (tenantId?.trim()) {
    params.set('tenantId', tenantId.trim());
  }
  if (options?.parentOnly) {
    params.set('parentOnly', '1');
  }
  if (options?.limit) {
    params.set('limit', String(options.limit));
  }
  const qs = params.toString();
  return qs ? `/api/askable/admin/knowledge/jobs?${qs}` : '/api/askable/admin/knowledge/jobs';
}

export function adminKnowledgeStatusPath(jobId: string, tenantId?: string): string {
  const params = new URLSearchParams({ jobId });
  if (tenantId?.trim()) {
    params.set('tenantId', tenantId.trim());
  }
  return `/api/askable/admin/knowledge/status?${params.toString()}`;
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
      res.ok
        ? 'Server returned an invalid response'
        : `Request failed (${res.status})`,
    );
  }
}

export async function adminFetch<T>(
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
      typeof json.error === 'string'
        ? json.error
        : `Request failed (${res.status})`;
    // Wave 2: surface workflow dependencyIssues/diagnostics from 422 validation responses.
    const err = new Error(message) as Error & {
      dependencyIssues?: unknown;
      diagnostics?: unknown;
    };
    if (Array.isArray(json.dependencyIssues)) {
      err.dependencyIssues = json.dependencyIssues;
    }
    if (Array.isArray(json.diagnostics)) {
      err.diagnostics = json.diagnostics;
    }
    throw err;
  }
  return json as T;
}
