/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-query-schema
 */

import { z } from 'zod'

const activationOverridesSchema = z
  .object({
    hybridTopN: z.number().int().min(1).max(100).optional(),
    maxGraphNodes: z.number().int().min(1).max(500).optional(),
    triggerDepth: z.number().int().min(0).max(6).optional(),
    maxFanoutPerHop: z.number().int().min(1).max(50).optional(),
    nearestRegions: z.number().int().min(0).max(5).optional(),
  })
  .optional()

const queryContextSchema = z
  .record(z.union([z.string(), z.number(), z.boolean(), z.null()]))
  .optional()

export const runKaasQuerySchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  query: z.string().min(1),
  knowledgeCollectionId: z.string().optional(),
  topK: z.number().int().min(1).max(50).optional().default(8),
  retrievalMode: z.enum([`vector`, `hybrid`]).optional().default(`hybrid`),
  role: z.string().optional().nullable(),
  agentId: z.string().optional().nullable(),
  context: queryContextSchema,
  activation: activationOverridesSchema,
  profileId: z.string().optional().nullable(),
})
