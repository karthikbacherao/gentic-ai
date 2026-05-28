import { db } from '@/lib/db'
import type { z } from 'zod'
import type {
  createIngestJobSchema,
  updateIngestJobStatusSchema,
} from '@/lib/ingestion/ingest-job-schema'

export function buildFileIngestIdempotencyKey(tenantId: string, contentHash: string) {
  return `ingest:file:${tenantId}:${contentHash}`
}

export function buildPageIngestIdempotencyKey(
  tenantId: string,
  canonicalUrl: string,
) {
  return `ingest:page:${tenantId}:${canonicalUrl}`
}

export function buildCrawlIngestIdempotencyKey(
  tenantId: string,
  siteRootUrl: string,
  crawlMode: string,
) {
  return `ingest:crawl:${tenantId}:${siteRootUrl}:${crawlMode}`
}

export async function createIngestJob(
  input: z.infer<typeof createIngestJobSchema>
) {
  if (input.idempotencyKey) {
    const existing = await db.askbIngestJob.findUnique({
      where: {
        askb_ingest_job_tenant_idempotency: {
          tenantId: input.tenantId,
          idempotencyKey: input.idempotencyKey,
        },
      },
    })
    if (existing) {
      return { job: existing, created: false as const }
    }
  }

  const job = await db.askbIngestJob.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      jobType: input.jobType,
      correlationId: input.correlationId,
      idempotencyKey: input.idempotencyKey,
      parentJobId: input.parentJobId,
      sourceBindingId: input.sourceBindingId,
      ingestArtifactId: input.ingestArtifactId,
      payload: input.payload as object | undefined,
    },
  })

  return { job, created: true as const }
}

export async function updateIngestJobStatus(
  jobId: string,
  tenantId: string,
  input: z.infer<typeof updateIngestJobStatusSchema>
) {
  const now = new Date()
  const timestamps =
    input.status === 'RUNNING'
      ? { startedAt: now }
      : input.status === 'COMPLETED' || input.status === 'FAILED' || input.status === 'CANCELLED'
        ? { completedAt: now }
        : {}

  return db.askbIngestJob.update({
    where: { id: jobId, tenantId },
    data: {
      status: input.status,
      errorMessage: input.errorMessage,
      ...timestamps,
    },
  })
}
