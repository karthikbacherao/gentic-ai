import { z } from 'zod';

/** Fields carried on Redis stream entries (envelope adds `schemaVersion: 1` at publish time). */
export const workflowCompletionMessageSchema = z.object({
  type: z.string().min(1).max(128),
  tenantId: z.string().min(1).max(256),
  instanceId: z.string().min(1).max(128),
  stepId: z.string().max(256).optional(),
  shardId: z.string().max(256).optional(),
  correlationId: z.string().max(256).optional(),
  status: z.enum(['succeeded', 'failed', 'retry']).optional(),
  resultRef: z.string().max(2048).optional(),
  payloadJson: z.record(z.unknown()).optional(),
});

export type WorkflowCompletionMessage = z.infer<typeof workflowCompletionMessageSchema>;

export const workflowCompletionEnvelopeSchema = workflowCompletionMessageSchema.extend({
  schemaVersion: z.literal(1),
});

export type WorkflowCompletionEnvelope = z.infer<typeof workflowCompletionEnvelopeSchema>;
