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

const kaasQueryModeSchema = z.enum([
  `hybrid`,
  `vector`,
  `initial_prompt_context`,
  `regional_summary`,
])

export const runKaasQuerySchema = z
  .object({
    queryMode: kaasQueryModeSchema.optional().default(`hybrid`),
    tenantId: z.string().min(1),
    userId: z.string().min(1),
    query: z.string().optional(),
    knowledgeCollectionId: z.string().optional(),
    topK: z.number().int().min(1).max(50).optional().default(8),
    retrievalMode: z.enum([`vector`, `hybrid`]).optional().default(`hybrid`),
    role: z.string().optional().nullable(),
    agentId: z.string().optional().nullable(),
    context: queryContextSchema,
    activation: activationOverridesSchema,
    profileId: z.string().optional().nullable(),
    regionId: z.string().optional(),
    maxRegions: z.number().int().min(1).max(25).optional().default(8),
    maxTokens: z.number().int().min(100).max(8000).optional().default(2000),
  })
  .superRefine((data, ctx) => {
    const mode = data.queryMode ?? `hybrid`
    if (mode === `hybrid` || mode === `vector`) {
      if (!data.query?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `query is required for hybrid/vector modes`,
          path: [`query`],
        })
      }
    }
    if (mode === `regional_summary` && !data.regionId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `regionId is required for regional_summary mode`,
        path: [`regionId`],
      })
    }
  })

export type RunKaasQueryInput = z.infer<typeof runKaasQuerySchema>

export type KaasSessionInitQueryInput = Extract<
  RunKaasQueryInput,
  { queryMode: `initial_prompt_context` | `regional_summary` }
> & {
  queryMode: `initial_prompt_context` | `regional_summary`
}

/** Narrow session-init payload after schema parse. */
export function isKaasSessionInitQuery(
  input: RunKaasQueryInput,
): input is KaasSessionInitQueryInput {
  return (
    input.queryMode === `initial_prompt_context` ||
    input.queryMode === `regional_summary`
  )
}
