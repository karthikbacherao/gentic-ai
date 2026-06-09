/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/fetch-agent-knowledge
 *
 * Fetches Knowledge Graph digest regions for the User Section agent knowledge block.
 */

import type { AgentKnowledgeInput } from '@repo/lib/gentic/user-section';
import { fetchInitialPromptContext } from './kg-query-client';

export interface FetchAgentKnowledgeParams {
  tenantId: string;
  agentId: string;
  userId?: string;
  knowledgeCollectionId?: string;
  maxTokens?: number;
}

/**
 * Fetch KG session-init context via KaaS `initial_prompt_context` (P1X-7).
 *
 * @param params - Tenant, agent, and optional collection scope.
 */
export async function fetchAgentKnowledgeInput(
  params: FetchAgentKnowledgeParams,
): Promise<AgentKnowledgeInput> {
  if (!params.userId?.trim()) {
    return {
      tenantId: params.tenantId,
      agentId: params.agentId,
      regions: [],
    };
  }

  return fetchInitialPromptContext({
    tenantId: params.tenantId,
    userId: params.userId,
    agentId: params.agentId,
    knowledgeCollectionId: params.knowledgeCollectionId,
    maxTokens: params.maxTokens ?? 2000,
  });
}
