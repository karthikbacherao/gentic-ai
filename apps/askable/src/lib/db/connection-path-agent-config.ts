import { cache } from 'react';
import { getAgentConfigBySiteId } from './agentConfig';
import type { AgentConfig } from './agentConfig';

/**
 * Request-scoped memo for Exotel `get-vapi-url` and `POST /api/voice/proxy` (C3 / AS-PERF-2-5).
 * Duplicate calls with the same `siteId` in one handler invocation share one DB read.
 */
export const getConnectionPathAgentConfig = cache(
  async (siteId: string): Promise<AgentConfig | null> =>
    getAgentConfigBySiteId(siteId),
);
