import Redis from 'ioredis';
import type { WorkflowCompletionMessage } from './workflow-completion-message';
import {
  workflowCompletionMessageSchema,
  workflowCompletionEnvelopeSchema,
} from './workflow-completion-message';

/** Redis stream for at-least-once completion envelopes, orchestrator wakes, and related control signals (WM **W2** / spec §12.3). */
export const WM_COMPLETION_STREAM_KEY = 'askable:wm:completion:v1';

export function createWmRedisClient(url: string): Redis {
  const redis = new Redis(url, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    connectTimeout: 5_000,
    retryStrategy: (attempt) => (attempt > 3 ? null : Math.min(attempt * 250, 1_500)),
  });
  // ioredis emits connection errors asynchronously; attach so builds/runtime do not crash on ETIMEDOUT.
  redis.on('error', () => undefined);
  return redis;
}

/** XADD one JSON-encoded message; returns Redis stream id. */
export async function publishWorkflowCompletionMessage(
  redis: Redis,
  raw: WorkflowCompletionMessage,
): Promise<string> {
  const msg = workflowCompletionMessageSchema.parse(raw);
  const envelope = workflowCompletionEnvelopeSchema.parse({ schemaVersion: 1, ...msg });
  const id = await redis.xadd(WM_COMPLETION_STREAM_KEY, '*', 'json', JSON.stringify(envelope));
  if (!id) throw new Error('WM_REDIS_XADD_EMPTY');
  return id;
}
