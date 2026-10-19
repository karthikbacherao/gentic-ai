import {
  knowledgeSourceBaseUrl,
  workflowManagerAuthHeaders,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
} from '@/lib/admin/service-urls';
import type { PlatformScope } from './scope';

export function agentMemBaseUrl(): string {
  return (
    process.env.AGENT_MEM_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_AGENT_MEM_BASE_URL?.trim() ||
    'http://localhost:3040'
  ).replace(/\/+$/, '');
}

export function platformScopeHeaders(
  scope: Pick<PlatformScope, 'tenantId' | 'schemaName'>,
): Record<string, string> {
  return {
    'X-Tenant-Id': scope.tenantId,
    'X-PG-Schema': scope.schemaName,
  };
}

export function agentMemAuthHeaders(
  scope: Pick<PlatformScope, 'tenantId' | 'schemaName'>,
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...platformScopeHeaders(scope),
  };
  const token = process.env.AGENT_MEM_API_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function workflowManagerPlatformHeaders(
  scope: Pick<PlatformScope, 'tenantId' | 'schemaName'>,
): Record<string, string> {
  return {
    ...workflowManagerAuthHeaders(),
    ...platformScopeHeaders(scope),
  };
}

export async function upstreamJson(
  url: string,
  init: RequestInit,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const response = await fetch(url, init);
  const text = await response.text();
  let body: unknown = {};
  if (text.trim()) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { error: text.slice(0, 500) };
    }
  }
  return { ok: response.ok, status: response.status, body };
}

export {
  knowledgeSourceBaseUrl,
  workflowManagerAuthHeaders,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
};
