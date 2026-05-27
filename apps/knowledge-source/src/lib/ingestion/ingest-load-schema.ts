import { z } from 'zod'

export const runIngestLoadSchema = z
  .object({
    tenantId: z.string().min(1),
    userId: z.string().min(1),
    ingestTransformId: z.string().optional(),
    ingestJobId: z.string().optional(),
  })
  .refine(
    (value) => Boolean(value.ingestTransformId || value.ingestJobId),
    {
      message: `ingestTransformId or ingestJobId is required`,
    },
  )
