import { z } from 'zod'

export const getIngestChunkConfigSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1).optional(),
})

export const updateIngestChunkConfigSchema = z
  .object({
    tenantId: z.string().min(1),
    userId: z.string().min(1).optional(),
    chunkTokens: z.number().int().min(64).max(8192),
    overlapTokens: z.number().int().min(0).max(4096),
  })
  .refine((value) => value.overlapTokens < value.chunkTokens, {
    message: `overlapTokens must be less than chunkTokens`,
    path: [`overlapTokens`],
  })
