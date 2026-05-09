import { z } from 'zod';

/**
 * Canonical MemNode / MemLink shapes (Phase 1 design §2.2).
 * Timestamps are ISO 8601 strings on the wire for JSON + Redis interoperability.
 */

const timestampSchema = z.string().datetime();

export const memNodeContentSchema = z.object({
  text: z.string().optional(),
  summary: z.string().optional(),
  /** Optional bag; **`memEmbedding`**: **`number[]`** vector for **`qnaRetrieval`** hybrid mode (same dims as **`queryEmbedding`**). */
  attributes: z.record(z.unknown()).optional(),
});

export const memNodeSourceSchema = z.object({
  type: z.string(),
  refId: z.string().optional(),
  provenance: z.array(z.string()).default([]),
});

export const memNodeScoresSchema = z.object({
  relevanceBase: z.number(),
  recency: z.number(),
  reinforcement: z.number(),
  suppression: z.number(),
  quality: z.number(),
});

export const memNodePolicySchema = z.object({
  piiClass: z.string(),
  retentionClass: z.string(),
  accessTier: z.string(),
  suppressUntil: timestampSchema.optional(),
});

export const memNodeSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  agentId: z.string().nullable(),
  spaceName: z.string().min(1),
  nodeType: z.string().min(1),
  content: memNodeContentSchema.default({}),
  tags: z.array(z.string()),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  eventTime: timestampSchema,
  source: memNodeSourceSchema,
  scores: memNodeScoresSchema,
  policy: memNodePolicySchema,
  schemaVersion: z.string().min(1),
});

export type MemNode = z.infer<typeof memNodeSchema>;

/** Client / hot-path subset for minting a node server-side after validation. */
export const memNodeCreateSchema = z.object({
  userId: z.string().min(1),
  spaceName: z.string().min(1),
  agentId: z.string().nullable().optional(),
  nodeType: z.string().min(1),
  content: memNodeContentSchema.optional(),
  tags: z.array(z.string()).optional(),
  source: memNodeSourceSchema.partial({ provenance: true }).optional(),
  policy: memNodePolicySchema.partial().optional(),
  schemaVersion: z.string().optional(),
  id: z.string().uuid().optional(),
});

export type MemNodeCreateInput = z.infer<typeof memNodeCreateSchema>;

export const memLinkSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().min(1),
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  relationType: z.string().min(1),
  weight: z.number().optional(),
  createdByWorkflow: z.string().optional(),
  meta: z.record(z.unknown()).optional(),
  createdAt: timestampSchema,
});

export type MemLink = z.infer<typeof memLinkSchema>;

/** Input for minting a **`MemLink`** (server supplies id/tenantId/createdAt). */
export const memLinkCreateSchema = z.object({
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  relationType: z.string().min(1),
  weight: z.number().optional(),
  createdByWorkflow: z.string().optional(),
  meta: z.record(z.unknown()).optional(),
  id: z.string().uuid().optional(),
});

export type MemLinkCreateInput = z.infer<typeof memLinkCreateSchema>;

export const defaultScores: z.infer<typeof memNodeScoresSchema> = {
  relevanceBase: 0,
  recency: 1,
  reinforcement: 0,
  suppression: 0,
  quality: 0.5,
};

export const defaultPolicy: z.infer<typeof memNodePolicySchema> = {
  piiClass: 'unset',
  retentionClass: 'default',
  accessTier: 'standard',
};

export function defaultSource(partial?: Partial<z.infer<typeof memNodeSourceSchema>>): z.infer<typeof memNodeSourceSchema> {
  return {
    type: partial?.type ?? 'ingestion',
    refId: partial?.refId,
    provenance: partial?.provenance ?? [],
  };
}
