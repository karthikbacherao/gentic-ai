import { z } from 'zod'

export const runIngestTransformSchema = z
  .object({
    tenantId: z.string().min(1),
    userId: z.string().min(1),
    ingestExtractionId: z.string().optional(),
    ingestJobId: z.string().optional(),
  })
  .refine(
    (value) => Boolean(value.ingestExtractionId || value.ingestJobId),
    {
      message: `ingestExtractionId or ingestJobId is required`,
    },
  )

export const reidentifyIngestTextSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  ingestTransformId: z.string().min(1),
  text: z.string(),
})
