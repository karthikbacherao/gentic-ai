/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/fetch-short-term-context
 *
 * Fetches short-term session and workflow state for the User Section (P1X-8 / P1X-9).
 */

import type { ShortTermContextInput } from '@repo/lib/gentic/user-section';
import { fetchMemSessionContext } from './mem-session-client';

/** Parameters for short-term session context fetch. */
export interface FetchShortTermContextParams {
  tenantId: string;
  userId: string;
  sessionId: string;
  agentId?: string;
}

/**
 * Fetch short-term session notes from AgentMem `session:short-term` space.
 *
 * Workflow instance state is wired in P1X-9.
 *
 * @param params - Session and tenant scope identifiers.
 */
export async function fetchShortTermContextInput(
  params: FetchShortTermContextParams,
): Promise<ShortTermContextInput> {
  const empty: ShortTermContextInput = {
    sessionId: params.sessionId,
    sessionNotes: [],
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
    sessionId: params.sessionId,
    sessionNotes: result.shortTerm.sessionNotes,
  };
}
