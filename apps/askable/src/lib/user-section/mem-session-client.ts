/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/mem-session-client
 *
 * Session-init AgentMem client for User Section assembly (P1X-8).
 */

import {
  runMemSessionInitQuery,
  type MemSessionInitResult,
} from '@repo/lib/gentic/mem';
import { createLogger } from '@/lib/utils/logger';
import { getAskableMemService } from '@/lib/voice-agent-mem';

const logger = createLogger('mem-session-client');

export interface FetchMemSessionContextParams {
  tenantId: string;
  userId: string;
  sessionId?: string;
  agentId?: string;
  maxTokens?: number;
}

function agentMemBaseUrl(): string | null {
  const url = process.env.AGENT_MEM_BASE_URL?.trim();
  return url || null;
}

function agentMemAuthHeaders(tenantId: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Tenant-Id': tenantId,
  };
  const token = process.env.AGENT_MEM_API_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchMemSessionContextViaHttp(
  params: FetchMemSessionContextParams,
): Promise<MemSessionInitResult | null> {
  const baseUrl = agentMemBaseUrl();
  if (!baseUrl) return null;

  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/mem/session-context`, {
      method: 'POST',
      headers: agentMemAuthHeaders(params.tenantId),
      body: JSON.stringify({
        userId: params.userId,
        sessionId: params.sessionId,
        agentId: params.agentId,
        maxTokens: params.maxTokens ?? 1200,
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as MemSessionInitResult & { success?: boolean };
    if (data.success === false) return null;
    return data;
  } catch {
    return null;
  }
}

async function fetchMemSessionContextViaLocalRedis(
  params: FetchMemSessionContextParams,
): Promise<MemSessionInitResult | null> {
  const service = getAskableMemService();
  if (!service) return null;

  return runMemSessionInitQuery(
    service,
    {
      tenantId: params.tenantId,
      actorType: 'external_api',
      scopes: ['mem:*'],
    },
    {
      userId: params.userId,
      sessionId: params.sessionId,
      agentId: params.agentId,
      maxTokens: params.maxTokens ?? 1200,
    },
  );
}

function memNodeTotal(result: MemSessionInitResult | null): number {
  if (!result?.planJson?.nodeCounts) return 0;
  return Object.values(result.planJson.nodeCounts).reduce((sum, n) => sum + n, 0);
}

function isEmptyMemSession(result: MemSessionInitResult | null): boolean {
  return memNodeTotal(result) === 0;
}

/**
 * Fetch session-init AgentMem blocks (HTTP to agent-mem, else local Redis MemService).
 */
export async function fetchMemSessionContext(
  params: FetchMemSessionContextParams,
): Promise<MemSessionInitResult | null> {
  const logCtx = {
    tenantId: params.tenantId,
    userId: params.userId,
    sessionId: params.sessionId,
    agentId: params.agentId,
  };

  if (agentMemBaseUrl()) {
    const remote = await fetchMemSessionContextViaHttp(params);
    if (remote && !isEmptyMemSession(remote)) {
      logger.debug('mem_session.fetch', {
        ...logCtx,
        transport: 'http',
        nodeCounts: remote.planJson.nodeCounts,
      });
      return remote;
    }
    if (remote && isEmptyMemSession(remote)) {
      logger.debug('mem_session.fetch.http_empty_fallback_local', logCtx);
    }
  }

  const local = await fetchMemSessionContextViaLocalRedis(params);
  logger.debug('mem_session.fetch', {
    ...logCtx,
    transport: local ? 'local_redis' : 'unavailable',
    nodeCounts: local?.planJson.nodeCounts,
    hasLocalRedis: Boolean(getAskableMemService()),
  });
  return local;
}
