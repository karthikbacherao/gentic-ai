/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/kg-query-client
 *
 * HTTP client for Knowledge Graph session-init queries (P1X-7).
 */

import type { AgentKnowledgeInput } from '@repo/lib/gentic/user-section';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('kg-query-client');

export interface InitialPromptContextResponse {
  success: boolean;
  queryMode: 'initial_prompt_context';
  regions: Array<{
    regionId: string;
    title: string;
    category?: AgentKnowledgeInput['regions'][number]['category'];
    content: string;
    sourceRefs?: string[];
    nodeId: string;
    updatedAt: string;
  }>;
  planJson?: Record<string, unknown>;
  cacheHit?: boolean;
}

export interface FetchInitialPromptContextParams {
  tenantId: string;
  userId: string;
  agentId: string;
  knowledgeCollectionId?: string;
  maxTokens?: number;
  maxRegions?: number;
}

function knowledgeSourceBaseUrl(): string {
  return process.env.KNOWLEDGE_SOURCE_BASE_URL?.trim() || 'http://localhost:3050';
}

/**
 * Call KaaS `initial_prompt_context` and map regions to AgentKnowledgeInput.
 */
export async function fetchInitialPromptContext(
  params: FetchInitialPromptContextParams,
): Promise<AgentKnowledgeInput> {
  const empty: AgentKnowledgeInput = {
    tenantId: params.tenantId,
    agentId: params.agentId,
    regions: [],
  };

  try {
    const response = await fetch(`${knowledgeSourceBaseUrl()}/api/kaas/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        queryMode: 'initial_prompt_context',
        tenantId: params.tenantId,
        userId: params.userId,
        agentId: params.agentId,
        knowledgeCollectionId: params.knowledgeCollectionId,
        maxTokens: params.maxTokens ?? 2000,
        maxRegions: params.maxRegions ?? 8,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      logger.debug('kg_session.fetch_failed', {
        tenantId: params.tenantId,
        agentId: params.agentId,
        knowledgeCollectionId: params.knowledgeCollectionId,
        status: response.status,
        body: errBody.slice(0, 500),
      });
      return empty;
    }

    const data = (await response.json()) as InitialPromptContextResponse & {
      error?: string;
      code?: string;
    };
    if (!data.success || data.queryMode !== 'initial_prompt_context') {
      logger.debug('kg_session.fetch_empty', {
        tenantId: params.tenantId,
        agentId: params.agentId,
        knowledgeCollectionId: params.knowledgeCollectionId,
        error: data.error,
        code: data.code,
      });
      return empty;
    }

    logger.debug('kg_session.fetch', {
      tenantId: params.tenantId,
      agentId: params.agentId,
      knowledgeCollectionId: params.knowledgeCollectionId,
      regionCount: data.regions?.length ?? 0,
      cacheHit: data.cacheHit,
    });

    return {
      tenantId: params.tenantId,
      agentId: params.agentId,
      regions: (data.regions ?? []).map((region) => ({
        regionId: region.regionId,
        title: region.title,
        category: region.category,
        content: region.content,
        sourceRefs: region.sourceRefs,
      })),
    };
  } catch {
    return empty;
  }
}
