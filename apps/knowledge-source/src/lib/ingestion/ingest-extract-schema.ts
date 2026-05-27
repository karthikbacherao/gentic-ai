import { z } from 'zod'

export const runIngestExtractSchema = z
  .object({
    tenantId: z.string().min(1),
    userId: z.string().min(1),
    ingestArtifactId: z.string().optional(),
    ingestJobId: z.string().optional(),
  })
  .refine(
    (value) => Boolean(value.ingestArtifactId || value.ingestJobId),
    {
      message: `ingestArtifactId or ingestJobId is required`,
    },
  )
