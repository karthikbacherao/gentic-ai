import { z } from 'zod'

export const runIngestHandoffSchema = z
  .object({
    tenantId: z.string().min(1),
    userId: z.string().min(1),
    ingestTransformId: z.string().optional(),
    ingestJobId: z.string().optional(),
    enqueueWorkflows: z.boolean().optional(),
  })
  .refine(
    (value) => Boolean(value.ingestTransformId || value.ingestJobId),
    {
      message: `ingestTransformId or ingestJobId is required`,
    },
  )
