import { z } from 'zod'

export const ingestJobTypeSchema = z.enum([
  'INGEST_FILE',
  'INGEST_PAGE',
  'INGEST_SITE_CRAWL',
])

export const ingestJobStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
])

export const createIngestJobSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  jobType: ingestJobTypeSchema,
  correlationId: z.string().min(1),
  idempotencyKey: z.string().optional(),
  parentJobId: z.string().optional(),
  sourceBindingId: z.string().optional(),
  ingestArtifactId: z.string().optional(),
  payload: z.record(z.any()).optional(),
})

export const updateIngestJobStatusSchema = z.object({
  status: ingestJobStatusSchema,
  errorMessage: z.string().max(2048).optional(),
})

export const listIngestJobsQuerySchema = z.object({
  tenantId: z.string().min(1),
  status: ingestJobStatusSchema.optional(),
  parentJobId: z.string().optional(),
  correlationId: z.string().optional(),
})
