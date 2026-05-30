/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-load-service
 *
 * I7 load lane: fixed-token chunking + embeddings + pgvector rows.
 */

import { db } from '@/lib/db'
import {
  fixedTokenChunk,
} from '@/lib/ingestion/fixed-token-chunker'
import { loadIngestChunkConfig } from '@/lib/ingestion/ingest-chunk-config'
import type { runIngestLoadSchema } from '@/lib/ingestion/ingest-load-schema'
import {
  createEmbeddingsBatch,
  getCurrentEmbeddingProvider,
  isValidForEmbedding,
} from '@/lib/services/embeddings'
import type { z } from 'zod'

export type RunIngestLoadInput = z.infer<typeof runIngestLoadSchema>

/** pgvector chunk writes can exceed Prisma's default 5s interactive transaction limit. */
const INGEST_WRITE_TRANSACTION_OPTIONS = {
  maxWait: 10_000,
  timeout: 120_000,
} as const

/**
 * Runs I7 load for one transform (idempotent per `ingestTransformId`).
 *
 * @param input - Tenant scope plus transform or ingest job reference.
 * @returns Chunk rows and embedding provider metadata.
 *
 * Invariants:
 *
 * - Requires a completed I6 transform row for the artifact.
 * - Existing chunks for the transform are reused without re-embedding.
 * - Job payload `stage` becomes `loaded` while status stays RUNNING.
 */
export async function runIngestLoad(input: RunIngestLoadInput) {

  const client = db as any
  const transform = await resolveTransform(input)
  if (!transform) {
    throw new Error(`Ingest transform not found for tenant ${input.tenantId}`)
  }

  const existing = await client.askbIngestChunk.findMany({
    where: {
      ingestTransformId: transform.id,
      tenantId: input.tenantId,
    },
    orderBy: { chunkIndex: `asc` },
  })
  if (existing.length > 0) {
    return {
      chunks: existing,
      created: false as const,
      reused: true as const,
      chunkCount: existing.length,
    }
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

  const chunkConfig = await loadIngestChunkConfig(input.tenantId, input.userId)
  const chunkDrafts = fixedTokenChunk(
    transform.transformedMarkdown,
    chunkConfig,
  ).filter((row) => isValidForEmbedding(row.content))

  if (chunkDrafts.length === 0) {
    throw new Error(`No embeddable chunks produced for transform ${transform.id}`)
  }

  try {
    const embeddings = await createEmbeddingsBatch(
      chunkDrafts.map((row) => row.content),
      {
        role: `document`,
        title: artifact.fileName ?? null,
      },
    )
    const provider = getCurrentEmbeddingProvider()

    const chunks = await db.$transaction(async (tx: any) => {
      await tx.askbIngestChunk.createMany({
        data: chunkDrafts.map((draft, index) => {
          const embedding = embeddings[index]?.embedding
          if (!embedding || embedding.length === 0) {
            throw new Error(`Missing embedding for chunk index ${index}`)
          }
          return {
            tenantId: input.tenantId,
            userId: input.userId,
            ingestTransformId: transform.id,
            ingestArtifactId: transform.ingestArtifactId,
            ingestJobId: job?.id,
            knowledgeCollectionId: artifact.knowledgeCollectionId,
            chunkIndex: draft.chunkIndex,
            content: draft.content,
            embedding,
            tokenEstimate: draft.tokenEstimate,
            startOffset: draft.startOffset,
            endOffset: draft.endOffset,
            provider,
            metadata: {
              strategy: `fixed_token_v1`,
              chunkTokens: chunkConfig.chunkTokens,
              overlapTokens: chunkConfig.overlapTokens,
              parentTransformId: transform.id,
              parentArtifactId: transform.ingestArtifactId,
            },
          }
        }),
      })

      return tx.askbIngestChunk.findMany({
        where: {
          tenantId: input.tenantId,
          ingestTransformId: transform.id,
        },
        orderBy: { chunkIndex: `asc` },
      })
    }, INGEST_WRITE_TRANSACTION_OPTIONS)

    if (job) {
      const priorPayload = readJobPayload(job.payload)
      await db.askbIngestJob.update({
        where: { id: job.id, tenantId: input.tenantId },
        data: {
          status: `RUNNING`,
          payload: {
            ...priorPayload,
            stage: `loaded`,
            transformId: transform.id,
            chunkCount: chunks.length,
            embeddingProvider: provider,
          },
        },
      })
    }

    return {
      chunks,
      created: true as const,
      reused: false as const,
      chunkCount: chunks.length,
    }
  } catch (error) {
    if (job) {
      const message =
        error instanceof Error ? error.message : `Load failed`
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

async function resolveTransform(input: RunIngestLoadInput) {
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

  const byJob = await client.askbIngestTransform.findFirst({
    where: {
      tenantId: input.tenantId,
      ingestJobId: input.ingestJobId,
    },
    orderBy: { createdAt: `desc` },
  })
  if (byJob) {
    return byJob
  }

  const job = await db.askbIngestJob.findFirst({
    where: { id: input.ingestJobId, tenantId: input.tenantId },
    select: { payload: true, ingestArtifactId: true },
  })
  if (!job?.ingestArtifactId) {
    return null
  }

  const payload = readJobPayload(job.payload)
  const payloadTransformId =
    typeof payload.ingestTransformId === `string`
      ? payload.ingestTransformId
      : typeof payload.transformId === `string`
        ? payload.transformId
        : undefined
  if (payloadTransformId) {
    const byPayload = await client.askbIngestTransform.findFirst({
      where: {
        id: payloadTransformId,
        tenantId: input.tenantId,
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
  input: RunIngestLoadInput,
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
