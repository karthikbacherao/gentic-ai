import { z } from 'zod';

/**
 * Serializable envelopes for Workflow Manager / system agents (**§4**, **§14 A8**).
 * Consumers register handlers on system-tier agent runtimes.
 */

export const memAddedWorkflowEventSchema = z.object({
  eventType: z.literal('mem.node.added'),
  tenantId: z.string(),
  nodeId: z.string().uuid(),
  userId: z.string(),
  spaceName: z.string(),
  nodeType: z.string(),
  schemaVersion: z.string(),
});

export type MemAddedWorkflowEvent = z.infer<typeof memAddedWorkflowEventSchema>;

/**
 * Emitted after **`POST /api/mem/reinforce`** or **`POST /api/mem/suppress`** persists score/policy changes
 * (`mem.node.added` remains the create path).
 */
export const memNodeUpdatedWorkflowEventSchema = z.object({
  eventType: z.literal('mem.node.updated'),
  tenantId: z.string(),
  nodeId: z.string().uuid(),
  userId: z.string(),
  spaceName: z.string(),
  nodeType: z.string(),
  schemaVersion: z.string(),
  reason: z.enum(['reinforce', 'suppress']),
  scores: z.object({
    reinforcement: z.number(),
    suppression: z.number(),
  }),
  /** Present when **`reason === 'suppress'`** and the node has a scheduled lift; omitted otherwise. */
  suppressUntil: z.string().datetime().optional(),
});

export type MemNodeUpdatedWorkflowEvent = z.infer<typeof memNodeUpdatedWorkflowEventSchema>;

/** Emitted after a bounded **`mem`** recency decay sweep succeeds (telemetry + dashboards). */
export const memSweepRecencyDecayCompletedEventSchema = z.object({
  eventType: z.literal('mem.sweep.recency_decay.completed'),
  tenantId: z.string(),
  userId: z.string(),
  examinedCount: z.number().int().nonnegative(),
  updatedCount: z.number().int().nonnegative(),
  asOfMs: z.number(),
});

export type MemSweepRecencyDecayCompletedEvent = z.infer<typeof memSweepRecencyDecayCompletedEventSchema>;

/** Emit after **`POST /api/mem/link`** persists a **`MemLink`** (telemetry + downstream graph repair pipelines). */
export const memLinkUpsertedWorkflowEventSchema = z.object({
  eventType: z.literal('mem.link.upserted'),
  tenantId: z.string(),
  linkId: z.string().uuid(),
  userId: z.string(),
  relationType: z.string(),
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  /** Endpoint spaces aid projection repair without reloading nodes first. */
  fromSpaceName: z.string(),
  toSpaceName: z.string(),
  weight: z.number().finite().optional(),
});

export type MemLinkUpsertedWorkflowEvent = z.infer<typeof memLinkUpsertedWorkflowEventSchema>;

/** Emit after **`DELETE /api/mem/link/[id]`** removes edge material (best-effort mirrors upserted shape). */
export const memLinkDeletedWorkflowEventSchema = z.object({
  eventType: z.literal('mem.link.deleted'),
  tenantId: z.string(),
  linkId: z.string().uuid(),
  userId: z.string(),
  relationType: z.string(),
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  fromSpaceName: z.string(),
  toSpaceName: z.string(),
});

export type MemLinkDeletedWorkflowEvent = z.infer<typeof memLinkDeletedWorkflowEventSchema>;

export const memWorkflowEventSchema = z.discriminatedUnion('eventType', [
  memAddedWorkflowEventSchema,
  memNodeUpdatedWorkflowEventSchema,
  memSweepRecencyDecayCompletedEventSchema,
  memLinkUpsertedWorkflowEventSchema,
  memLinkDeletedWorkflowEventSchema,
]);

export type MemWorkflowEvent = z.infer<typeof memWorkflowEventSchema>;

export function parseMemWorkflowEvent(payload: unknown): MemWorkflowEvent | null {
  const r = memWorkflowEventSchema.safeParse(payload);
  return r.success ? r.data : null;
}
