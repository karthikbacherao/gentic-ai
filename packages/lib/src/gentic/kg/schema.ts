import { z } from 'zod';

/**
 * Canonical KnowledgeNode / KnowledgeEdge shapes (Phase 1 §KG).
 * Wire format mirrors MemNode for Redis projection (B3.2).
 */

const timestampSchema = z.string().datetime();

export const knowledgeNodeContentSchema = z.object({
  text: z.string().optional(),
  summary: z.string().optional(),
  attributes: z.record(z.unknown()).optional(),
});

export const knowledgeNodeSourceSchema = z.object({
  type: z.string(),
  refId: z.string().optional(),
  provenance: z.array(z.string()).default([]),
});

export const knowledgeNodeScoresSchema = z.object({
  relevanceBase: z.number(),
  recency: z.number(),
  reinforcement: z.number(),
  suppression: z.number(),
  quality: z.number(),
});

export const knowledgeNodePolicySchema = z.object({
  piiClass: z.string(),
  retentionClass: z.string(),
  accessTier: z.string(),
  suppressUntil: timestampSchema.optional(),
});

export const knowledgeNodeSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  agentId: z.string().nullable(),
  spaceName: z.string().min(1),
  nodeType: z.string().min(1),
  content: knowledgeNodeContentSchema.default({}),
  tags: z.array(z.string()),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  eventTime: timestampSchema,
  source: knowledgeNodeSourceSchema,
  scores: knowledgeNodeScoresSchema,
  policy: knowledgeNodePolicySchema,
  schemaVersion: z.string().min(1),
  knowledgeCollectionId: z.string().nullable().optional(),
  regionId: z.string().nullable().optional(),
  sourceDocumentId: z.string().nullable().optional(),
  sourceChunkId: z.string().nullable().optional(),
});

export type KnowledgeNode = z.infer<typeof knowledgeNodeSchema>;

export const knowledgeNodeCreateSchema = z.object({
  userId: z.string().min(1),
  spaceName: z.string().min(1),
  agentId: z.string().nullable().optional(),
  nodeType: z.string().min(1),
  content: knowledgeNodeContentSchema.optional(),
  tags: z.array(z.string()).optional(),
  source: knowledgeNodeSourceSchema.partial({ provenance: true }).optional(),
  policy: knowledgeNodePolicySchema.partial().optional(),
  schemaVersion: z.string().optional(),
  id: z.string().uuid().optional(),
  knowledgeCollectionId: z.string().nullable().optional(),
  regionId: z.string().nullable().optional(),
  sourceDocumentId: z.string().nullable().optional(),
  sourceChunkId: z.string().nullable().optional(),
});

export type KnowledgeNodeCreateInput = z.infer<typeof knowledgeNodeCreateSchema>;

export const knowledgeEdgeSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().min(1),
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  relationType: z.string().min(1),
  weight: z.number().optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  schemaVersion: z.string().min(1),
  sourceDocumentId: z.string().nullable().optional(),
});

export type KnowledgeEdge = z.infer<typeof knowledgeEdgeSchema>;

export const knowledgeEdgeCreateSchema = z.object({
  fromNodeId: z.string().uuid(),
  toNodeId: z.string().uuid(),
  relationType: z.string().min(1),
  weight: z.number().optional(),
  id: z.string().uuid().optional(),
  sourceDocumentId: z.string().nullable().optional(),
  schemaVersion: z.string().optional(),
});

export type KnowledgeEdgeCreateInput = z.infer<typeof knowledgeEdgeCreateSchema>;
