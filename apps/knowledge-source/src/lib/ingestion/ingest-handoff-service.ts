/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-handoff-service
 *
 * I8 graph handoff: corpus upsert + optional WM enqueue.
 */

import { db } from '@/lib/db'
import { syncEmbeddingVectorsForChunkIds } from '@/lib/retrieval/sync-embedding-vector'
import type { runIngestHandoffSchema } from '@/lib/ingestion/ingest-handoff-schema'
import { enqueuePostHandoffWorkflows } from '@/lib/ingestion/ingest-workflow-enqueue'
import { resolveKnowledgeCollectionIdFromBinding } from '@/lib/ingestion/collection-resolver'
import type { z } from 'zod'

export type RunIngestHandoffInput = z.infer<typeof runIngestHandoffSchema>

const INGEST_WRITE_TRANSACTION_OPTIONS = {
  maxWait: 10_000,
  timeout: 120_000,
} as const

/**
 * Materializes source_document/source_chunk rows and enqueues WM jobs.
 *
 * @param input - Tenant scope plus transform or job reference.
 *
 * Invariants:
 *
 * - Requires I7 chunks for the transform.
 * - Idempotent per `ingestArtifactId` (one source document).
 * - WM enqueue is best-effort when `enqueueWorkflows` is not false.
 */
export async function runIngestHandoff(input: RunIngestHandoffInput) {

  const client = db as any
  const transform = await resolveTransform(input)
  if (!transform) {
    throw new Error(`Ingest transform not found for tenant ${input.tenantId}`)
  }

  const existing = await client.askbSourceDocument.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: transform.ingestArtifactId,
    },
    include: { sourceChunks: { orderBy: { chunkIndex: `asc` } } },
  })
  if (existing) {
    return {
      sourceDocument: existing,
      sourceChunks: existing.sourceChunks,
      created: false as const,
      reused: true as const,
      workflowEnqueue: null,
    }
  }

  const ingestChunks = await client.askbIngestChunk.findMany({
    where: {
      ingestTransformId: transform.id,
      tenantId: input.tenantId,
    },
    orderBy: { chunkIndex: `asc` },
  })
  if (ingestChunks.length === 0) {
    throw new Error(
      `No ingest chunks found for transform ${transform.id}; run load first`,
    )
  }

  const artifact = await db.askbIngestArtifact.findFirst({
    where: {
      id: transform.ingestArtifactId,
      tenantId: input.tenantId,
    },
  })
  if (!artifact) {
    throw new Error(`Ingest artifact not found for tenant ${input.tenantId}`)
  }

  const extraction = await db.askbIngestExtraction.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: artifact.id,
    },
  })

  const job = await resolveJob(input, transform.ingestArtifactId)
  if (job) {
    await db.askbIngestJob.update({
      where: { id: job.id, tenantId: input.tenantId },
      data: {
        status: `RUNNING`,
        startedAt: job.startedAt ?? new Date(),
      },
    })
  }

  try {
    const documentClass = extraction?.documentClass ?? `binary`
    let knowledgeCollectionId = artifact.knowledgeCollectionId
    if (!knowledgeCollectionId && artifact.sourceBindingId) {
      knowledgeCollectionId = await resolveKnowledgeCollectionIdFromBinding(
        artifact.sourceBindingId,
      )
    }

    const handoff = await db.$transaction(async (tx: any) => {
      const sourceDocument = await tx.askbSourceDocument.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          ingestArtifactId: artifact.id,
          ingestTransformId: transform.id,
          ingestJobId: job?.id,
          knowledgeCollectionId,
          documentClass,
          fileName: artifact.fileName,
          contentHash: artifact.contentHash,
          artifactVersion: artifact.version,
          metadata: {
            profileId: extraction?.profileId,
            transformId: transform.id,
            chunkCount: ingestChunks.length,
          },
        },
      })

      await tx.askbSourceChunk.createMany({
        data: ingestChunks.map((chunk: any) => ({
          tenantId: input.tenantId,
          userId: input.userId,
          sourceDocumentId: sourceDocument.id,
          ingestChunkId: chunk.id,
          chunkIndex: chunk.chunkIndex,
          content: chunk.content,
          embedding: chunk.embedding,
          tokenEstimate: chunk.tokenEstimate,
          startOffset: chunk.startOffset,
          endOffset: chunk.endOffset,
          provider: chunk.provider,
          metadata: {
            parentTransformId: transform.id,
            parentArtifactId: artifact.id,
            ingestChunkId: chunk.id,
          },
        })),
      })

      const sourceChunks = await tx.askbSourceChunk.findMany({
        where: {
          tenantId: input.tenantId,
          sourceDocumentId: sourceDocument.id,
        },
        orderBy: { chunkIndex: `asc` },
      })

      await syncEmbeddingVectorsForChunkIds(
        tx,
        sourceChunks.map((chunk: { id: string }) => chunk.id),
      )

      return { sourceDocument, sourceChunks }
    }, INGEST_WRITE_TRANSACTION_OPTIONS)

    const shouldEnqueue = input.enqueueWorkflows !== false
    const workflowEnqueue = shouldEnqueue
      ? await enqueuePostHandoffWorkflows({
          tenantId: input.tenantId,
          userId: input.userId,
          sourceDocumentId: handoff.sourceDocument.id,
          ingestArtifactId: artifact.id,
          ingestTransformId: transform.id,
          ingestJobId: job?.id,
          documentClass,
          knowledgeCollectionId:
            handoff.sourceDocument.knowledgeCollectionId ?? knowledgeCollectionId,
        })
      : { configured: false, enqueued: [] }

    if (job) {
      const priorPayload = readJobPayload(job.payload)
      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          payload: {
            ...priorPayload,
            stage: `handed_off`,
            sourceDocumentId: handoff.sourceDocument.id,
            sourceChunkCount: handoff.sourceChunks.length,
            knowledgeCollectionId:
              handoff.sourceDocument.knowledgeCollectionId ?? knowledgeCollectionId,
            wmEnqueueConfigured: workflowEnqueue.configured,
          },
        },
      })
    }

    return {
      sourceDocument: handoff.sourceDocument,
      sourceChunks: handoff.sourceChunks,
      created: true as const,
      reused: false as const,
      workflowEnqueue,
    }
  } catch (error) {
    if (job) {
      const message =
        error instanceof Error ? error.message : `Handoff failed`
      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          status: `FAILED`,
          errorMessage: message.slice(0, 2048),
          completedAt: new Date(),
        },
      })
    }
    throw error
  }
}

async function resolveTransform(input: RunIngestHandoffInput) {
  const client = db as any

  if (input.ingestTransformId) {
    return client.askbIngestTransform.findFirst({
      where: {
        id: input.ingestTransformId,
        tenantId: input.tenantId,
      },
    })
  }

  if (!input.ingestJobId) {
    return null
  }

  const job = await db.askbIngestJob.findFirst({
    where: { id: input.ingestJobId, tenantId: input.tenantId },
    select: { payload: true, ingestArtifactId: true },
  })
  if (!job?.ingestArtifactId) {
    return null
  }

  const payload = readJobPayload(job.payload)
  if (typeof payload.transformId === `string`) {
    const byPayload = await client.askbIngestTransform.findFirst({
      where: {
        id: payload.transformId,
        tenantId: input.tenantId,
        ingestArtifactId: job.ingestArtifactId,
      },
    })
    if (byPayload) {
      return byPayload
    }
  }

  return client.askbIngestTransform.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId: job.ingestArtifactId,
    },
    orderBy: { createdAt: `desc` },
  })
}

async function resolveJob(
  input: RunIngestHandoffInput,
  ingestArtifactId: string,
) {
  if (input.ingestJobId) {
    return db.askbIngestJob.findFirst({
      where: {
        id: input.ingestJobId,
        tenantId: input.tenantId,
        ingestArtifactId,
      },
    })
  }

  return db.askbIngestJob.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestArtifactId,
      jobType: `INGEST_FILE`,
    },
    orderBy: { createdAt: `desc` },
  })
}

function readJobPayload(payload: unknown): Record<string, unknown> {
  if (payload && typeof payload === `object` && !Array.isArray(payload)) {
    return payload as Record<string, unknown>
  }
  return {}
}
