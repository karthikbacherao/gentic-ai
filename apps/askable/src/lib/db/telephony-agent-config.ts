import { getAgentConfigBySiteId } from './agentConfig';
import type { AgentConfig } from './agentConfig';

/**
 * In-flight deduplication for telephony WS setup (`exotel-handler` fallback when Redis
 * session is missing). Concurrent `createSessionFromExotelParams` calls for the same
 * `siteId` share one Prisma read; not a cross-request cache (C3 / AS-PERF-2-5).
 */
const inflight = new Map<string, Promise<AgentConfig | null>>();

export function getTelephonySetupAgentConfig(siteId: string): Promise<AgentConfig | null> {
  const existing = inflight.get(siteId);
  if (existing) {
    return existing;
  }
  const p = getAgentConfigBySiteId(siteId).finally(() => {
    queueMicrotask(() => {
      inflight.delete(siteId);
    });
  });
  inflight.set(siteId, p);
  return p;
}
