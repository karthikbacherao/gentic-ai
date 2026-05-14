import {
  createWmRedisClient,
  publishWorkflowCompletionMessage,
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
 * After a durable instance row exists, optionally notify Redis (WM spec §12.3).
 * Failures are swallowed so Postgres remains authoritative if Redis is down.
 */
export async function tryPublishOrchestratorWake(params: {
  tenantId: string;
  instanceId: string;
  correlationId: string;
}): Promise<{ published: boolean; streamId?: string; error?: string }> {
  const client = getRedis();
  if (!client) {
    return { published: false };
  }
  try {
    const streamId = await publishWorkflowCompletionMessage(client, {
      type: 'ORCHESTRATOR_WAKE',
      tenantId: params.tenantId,
      instanceId: params.instanceId,
      correlationId: params.correlationId,
    });
    return { published: true, streamId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'redis_publish_failed';
    return { published: false, error: msg };
  }
}
