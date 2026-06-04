import {
  createWmRedisClient,
  publishWorkflowDispatchMessage,
  type WorkflowDispatchPayload,
} from '@repo/lib/gentic/wm';
import { getWorkflowManagerRedisUrl } from '@/lib/env';

let redis: ReturnType<typeof createWmRedisClient> | null | undefined;

function resetRedisClient(): void {
  if (redis) {
    redis.disconnect();
  }
  redis = undefined;
}

function getRedis(): ReturnType<typeof createWmRedisClient> | null {
  if (redis === undefined) {
    const url = getWorkflowManagerRedisUrl();
    redis = url ? createWmRedisClient(url) : null;
  }
  return redis;
}

function isRedisReconnectableError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes('connection is closed') ||
    m.includes('connection closed') ||
    m.includes('stream isn\'t writeable') ||
    m.includes('econnreset') ||
    m.includes('etimedout')
  );
}

/**
 * Publishes step dispatch to Redis (optional). Postgres transitions remain authoritative.
 * Envelope **`schemaVersion` 2** with **B5.3** fields — see **`buildWorkflowStepDispatchPayload`** in **`@repo/lib/gentic/wm`**.
 */
export async function tryPublishStepDispatch(
  payload: WorkflowDispatchPayload,
): Promise<{ published: boolean; streamId?: string; error?: string }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const client = getRedis();
    if (!client) {
      return { published: false };
    }
    try {
      const streamId = await publishWorkflowDispatchMessage(client, payload);
      return { published: true, streamId };
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'redis_dispatch_failed';
      if (attempt === 0 && isRedisReconnectableError(msg)) {
        resetRedisClient();
        continue;
      }
      return { published: false, error: msg };
    }
  }
  return { published: false, error: 'redis_dispatch_failed' };
}
