import { z } from 'zod';
import { kgActivationProfileSchema } from './activation-profile';
import { queryClassificationSchema } from './query-classification';
import { authzDenialSchema, knowledgeQueryAuthzScopeSchema } from './query-authz';

export const profileMergeLayerSchema = z.object({
  layer: z.enum([
    `tenant_default`,
    `role`,
    `classification`,
    `caller_hints`,
  ]),
  profileId: z.string().optional(),
  classificationKey: z.string().optional(),
  ruleId: z.string().optional(),
  role: z.string().optional(),
});

export const chunkAttributionSchema = z.object({
  sourceChunkId: z.string().min(1),
  sourceDocumentId: z.string().min(1),
  rank: z.number().int().min(0),
  score: z.number(),
  fileName: z.string().optional(),
  documentClass: z.string().optional(),
  chunkIndex: z.number().int().optional(),
});

export const knowledgeQueryPlanSchema = z.object({
  version: z.literal(`v1`),
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  agentId: z.string().nullable().optional(),
  query: z.string().min(1),
  queryClassification: queryClassificationSchema,
  resolvedProfileId: z.string().min(1),
  profileMergeChain: z.array(profileMergeLayerSchema),
  activationProfile: kgActivationProfileSchema,
  graphSchemaVersion: z.string().min(1),
  retrievalMode: z.enum([`vector`, `hybrid`]),
  authzScope: knowledgeQueryAuthzScopeSchema,
  authzDenials: z.array(authzDenialSchema).default([]),
  hybrid: z
    .object({
      vectorSeedCount: z.number().int().optional(),
      activatedNodeCount: z.number().int().optional(),
      regionExpansionCount: z.number().int().optional(),
      traversedEdgeCount: z.number().int().optional(),
      activatedChunkNodeIds: z.array(z.string()).optional(),
    })
    .optional()
    .nullable(),
  chunkAttributions: z.array(chunkAttributionSchema).default([]),
  metrics: z
    .object({
      candidateCount: z.number().int().optional(),
      vectorRankedCount: z.number().int().optional(),
      hydratedChunkCount: z.number().int().optional(),
      retrievalBackend: z.enum([`ann`, `scan`]).optional(),
      annCandidateLimit: z.number().int().optional(),
      resultCount: z.number().int().optional(),
      postAuthzFilteredCount: z.number().int().optional(),
      latencyMs: z.number().int().optional(),
    })
    .optional(),
});

export type KnowledgeQueryPlanRecord = z.infer<typeof knowledgeQueryPlanSchema>;
