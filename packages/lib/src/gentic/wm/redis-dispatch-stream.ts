import { z } from 'zod';
import Redis from 'ioredis';
import { compiledParallelMapSchema } from './compile-workflow-llm';

/** Workers / executors consume this stream (WM spec §2.1, B7 stub). */
export const WM_DISPATCH_STREAM_KEY = 'askable:wm:dispatch:v1';

export const workflowDispatchPayloadSchema = z.object({
  tenantId: z.string().min(1).max(256),
  instanceId: z.string().min(1).max(128),
  correlationId: z.string().max(256).optional(),
  definitionKey: z.string().min(1).max(256),
  definitionVersion: z.string().min(1).max(128),
  stepId: z.string().min(1).max(128),
  stepOrder: z.number().int().nonnegative(),
  stepKind: z.enum(['sequential', 'parallelMap']),
  parallelMap: compiledParallelMapSchema.optional(),
});

export type WorkflowDispatchPayload = z.infer<typeof workflowDispatchPayloadSchema>;

export type WorkflowDispatchEnvelope = WorkflowDispatchPayload & { schemaVersion: 1 };

export async function publishWorkflowDispatchMessage(
  redis: Redis,
  raw: WorkflowDispatchPayload,
): Promise<string> {
  const msg = workflowDispatchPayloadSchema.parse(raw);
  const envelope: WorkflowDispatchEnvelope = { schemaVersion: 1, ...msg };
  const id = await redis.xadd(WM_DISPATCH_STREAM_KEY, '*', 'json', JSON.stringify(envelope));
  if (!id) throw new Error('WM_DISPATCH_XADD_EMPTY');
  return id;
}
