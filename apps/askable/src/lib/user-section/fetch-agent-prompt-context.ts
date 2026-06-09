/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/fetch-agent-prompt-context
 *
 * Resolves {@link AgentPromptContext} from agent DB configuration for session-init prompts.
 */

import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import {
  getAgentPromptContext,
  parsePromptBuilderConfig,
} from '@/lib/prompts/build-from-config';
import type { AgentPromptContext } from '@/prompts/system/types';
import prisma from '@repo/database';

/**
 * Load hierarchical prompt context for an agent by siteId.
 *
 * @param siteId - Agent id or tenant id used for session lookup.
 */
export async function fetchAgentPromptContext(siteId: string): Promise<AgentPromptContext> {
  const agentConfig = await getAgentConfigBySiteId(siteId);
  if (!agentConfig) {
    return {};
  }

  const agent = await prisma.askbAgent.findFirst({
    where: {
      OR: [{ id: siteId }, { tenantId: siteId, status: 'active' }],
    },
    select: { configuration: true },
    orderBy: { updatedAt: 'desc' },
  });

  const configuration =
    agent?.configuration && typeof agent.configuration === 'object'
      ? (agent.configuration as Record<string, unknown>)
      : {};

  return {
    ...getAgentPromptContext(parsePromptBuilderConfig(configuration)),
    tenantId: agentConfig.tenantId,
    userId: agentConfig.userId,
  };
}
