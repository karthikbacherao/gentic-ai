/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/user-section/build-agent-session-user-section
 *
 * Session-init orchestrator: parallel fetch of tenant, mem, and KG data,
 * then assembly of the User Section via `@repo/lib/gentic/user-section`.
 */

import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import type { AgentPromptContext } from '@/prompts/system/types';
import {
  buildUserSection,
  type UserSectionBuildResult,
  type UserSectionSizingConfig,
} from '@repo/lib/gentic/user-section';
import { fetchAgentKnowledgeInput } from './fetch-agent-knowledge';
import { fetchMemSessionContext } from './mem-session-client';
import { fetchRealTimeSectionInput } from './fetch-realtime-section';
import { fetchTenantSectionInput } from './fetch-tenant-section';

/** Parameters for session-init User Section assembly. */
export interface BuildAgentSessionUserSectionParams {
  siteId: string;
  sessionId: string;
  userId: string;
  promptContext?: AgentPromptContext;
  now?: Date;
  sizing?: UserSectionSizingConfig;
  warnLogger?: (event: string, payload: Record<string, unknown>) => void;
}

/**
 * Fetch tenant, AgentMem, and KG inputs in parallel and build the User Section.
 *
 * @param params - Session identifiers, optional prompt context, sizing, and logger.
 * @returns Assembled user section, or null when agent/tenant cannot be resolved.
 */
export async function buildAgentSessionUserSection(
  params: BuildAgentSessionUserSectionParams,
): Promise<UserSectionBuildResult | null> {
  const agentConfig = await getAgentConfigBySiteId(params.siteId);
  if (!agentConfig) {
    return null;
  }

  const tenant = await fetchTenantSectionInput(params.siteId);
  if (!tenant) {
    return null;
  }

  const agentId = tenant.agentId;

  const [memSession, agentKnowledge] = await Promise.all([
    fetchMemSessionContext({
      tenantId: agentConfig.tenantId,
      userId: params.userId,
      sessionId: params.sessionId,
      agentId,
      maxTokens: 1200,
    }),
    fetchAgentKnowledgeInput({
      tenantId: agentConfig.knowledgeGraphTenantId ?? agentConfig.tenantId,
      agentId,
      userId: agentConfig.knowledgeGraphUserId ?? agentConfig.userId,
      knowledgeCollectionId: agentConfig.knowledgeCollectionId,
    }),
  ]);

  const longTerm = {
    userId: params.userId,
    tenantId: agentConfig.tenantId,
    userSummary: memSession?.longTerm.userSummary,
    conversationSummaries: memSession?.longTerm.conversationSummaries ?? [],
    stableFacts: memSession?.longTerm.stableFacts ?? [],
  };

  const shortTerm = {
    sessionId: params.sessionId,
    sessionNotes: memSession?.shortTerm.sessionNotes ?? [],
  };

  const industryRealtimeConfig = { enabled: false };

  return buildUserSection(
    {
      tenant,
      realtime: fetchRealTimeSectionInput({
        now: params.now,
        industry: params.promptContext?.industry,
      }),
      context: {
        longTerm,
        shortTerm,
        agentKnowledge,
      },
      industryRealtimeConfig,
    },
    {
      sizing: params.sizing,
      warnLogger: params.warnLogger,
      logContext: {
        tenantId: agentConfig.tenantId,
        agentId,
        sessionId: params.sessionId,
        userId: params.userId,
      },
    },
  );
}
