import { cache } from 'react';
import { getAgentConfigBySiteId } from './agentConfig';
import type { AgentConfig } from './agentConfig';

/**
 * Request-scoped memo for `POST /api/askable/widget-session` (C2 / AS-PERF-2-5).
 * Multiple calls with the same `siteId` within one handler invocation share one
 * `getAgentConfigBySiteId` result (no cross-request caching; Next/React request scope).
 */
export const getWidgetSessionAgentConfig = cache(
  async (siteId: string): Promise<AgentConfig | null> =>
    getAgentConfigBySiteId(siteId),
);
