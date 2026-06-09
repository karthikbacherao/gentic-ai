/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/fetch-long-term-context
 *
 * Fetches long-term AgentMem context for the User Section (P1X-8).
 */

import type { LongTermContextInput } from '@repo/lib/gentic/user-section';
import { fetchMemSessionContext } from './mem-session-client';

/** Parameters for long-term memory fetch. */
export interface FetchLongTermContextParams {
  tenantId: string;
  userId: string;
  agentId?: string;
  sessionId?: string;
}

/**
 * Fetch long-term memory for the user section via AgentMem session-init profile.
 *
 * @param params - Tenant, user, and optional agent scope.
 */
export async function fetchLongTermContextInput(
  params: FetchLongTermContextParams,
): Promise<LongTermContextInput> {
  const empty: LongTermContextInput = {
    userId: params.userId,
    tenantId: params.tenantId,
    conversationSummaries: [],
    stableFacts: [],
  };

  if (!params.userId?.trim()) {
    return empty;
  }

  const result = await fetchMemSessionContext({
    tenantId: params.tenantId,
    userId: params.userId,
    sessionId: params.sessionId,
    agentId: params.agentId,
    maxTokens: 1200,
  });

  if (!result) {
    return empty;
  }

  return {
    userId: params.userId,
    tenantId: params.tenantId,
    userSummary: result.longTerm.userSummary,
    conversationSummaries: result.longTerm.conversationSummaries,
    stableFacts: result.longTerm.stableFacts,
  };
}
