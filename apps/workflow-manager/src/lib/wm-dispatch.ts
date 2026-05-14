import {
  createWmRedisClient,
  publishWorkflowDispatchMessage,
  type WorkflowDispatchPayload,
} from '@repo/lib/gentic/wm';
import { getWorkflowManagerRedisUrl } from '@/lib/env';

let redis: ReturnType<typeof createWmRedisClient> | null | undefined;

function getRedis(): ReturnType<typeof createWmRedisClient> | null {
  if (redis === undefined) {
    const url = getWorkflowManagerRedisUrl();
    redis = url ? createWmRedisClient(url) : null;
  }
  return redis;
}

/**
 * Publishes step dispatch to Redis (optional). Postgres transitions remain authoritative.
 * Envelope **`schemaVersion` 2** with **B5.3** fields — see **`buildWorkflowStepDispatchPayload`** in **`@repo/lib/gentic/wm`**.
 */
export async function tryPublishStepDispatch(
  payload: WorkflowDispatchPayload,
): Promise<{ published: boolean; streamId?: string; error?: string }> {
  const client = getRedis();
  if (!client) {
    return { published: false };
  }
  try {
    const streamId = await publishWorkflowDispatchMessage(client, payload);
    return { published: true, streamId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'redis_dispatch_failed';
    return { published: false, error: msg };
  }
}
