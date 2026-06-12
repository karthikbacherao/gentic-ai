/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/page-pipeline
 *
 * Prepare page jobs before I5 extract (I3).
 */

import { db } from '@/lib/db'
import { materializePageIngestArtifact } from '@/lib/ingestion/ingest-page-artifact'
import { resolveKnowledgeCollectionIdFromBinding } from '@/lib/ingestion/collection-resolver'

/**
 * Scrapes page URL and links artifact to an `INGEST_PAGE` job.
 */
export async function preparePageJobArtifact(input: {
  tenantId: string
  ingestJobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.ingestJobId, tenantId: input.tenantId },
  })
  if (!job || job.jobType !== `INGEST_PAGE`) {
    throw new Error(`Page ingest job not found`)
  }

  if (job.ingestArtifactId) {
    return {
      artifactId: job.ingestArtifactId as string,
      reused: true as const,
    }
  }

  const payload =
    typeof job.payload === `object` && job.payload
      ? (job.payload as Record<string, unknown>)
      : {}

  const pageUrl = String(payload.pageUrl ?? ``)
  const canonicalUrl = String(payload.canonicalUrl ?? pageUrl)
  if (!pageUrl) {
    throw new Error(`pageUrl missing from job payload`)
  }

  let knowledgeCollectionId =
    typeof payload.knowledgeCollectionId === `string`
      ? payload.knowledgeCollectionId
      : null
  if (!knowledgeCollectionId && job.sourceBindingId) {
    knowledgeCollectionId = await resolveKnowledgeCollectionIdFromBinding(
      job.sourceBindingId,
    )
  }

  const { artifact } = await materializePageIngestArtifact({
    tenantId: input.tenantId,
    userId: job.userId,
    pageUrl,
    canonicalUrl,
    knowledgeCollectionId,
    sourceBindingId: job.sourceBindingId,
    parentJobId: job.parentJobId,
  })

  await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      ingestArtifactId: artifact.id,
      payload: {
        ...payload,
        stage: `scraped`,
        ingestArtifactId: artifact.id,
      },
    },
  })

  return { artifactId: artifact.id, reused: false as const }
}
