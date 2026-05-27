import { z } from 'zod'

const deidPatternSchema = z.object({
  kind: z.string().min(1),
  pattern: z.string().min(1),
  flags: z.string().optional(),
})

export const getIngestTransformPolicySchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
})

export const updateIngestTransformPolicySchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  allowReidentify: z.boolean().optional(),
  enableLlmAssist: z.boolean().optional(),
  deidPatterns: z.array(deidPatternSchema).optional(),
})
