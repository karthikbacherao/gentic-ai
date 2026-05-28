/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kaas/kaas-publication-service
 */

import { db } from '@/lib/db'
import { evaluateCollectionQualityGates } from '@/lib/kaas/kaas-quality-gates'

const DEFAULT_DEGRADED_LAG_SECONDS = 6 * 60 * 60

export function resolveDegradedLagSeconds(): number {
  const parsed = Number.parseInt(
    process.env.KNOWLEDGE_KAAS_DEGRADED_LAG_SECONDS ?? '',
    10,
  )
  if (!Number.isFinite(parsed) || parsed < 60) {
    return DEFAULT_DEGRADED_LAG_SECONDS
  }
  return parsed
}

export function computeLagSeconds(
  latestProcessedAt: Date | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!latestProcessedAt) {
    return null
  }
  const ms = now.getTime() - latestProcessedAt.getTime()
  if (!Number.isFinite(ms) || ms < 0) {
    return 0
  }
  return Math.floor(ms / 1000)
}

export async function refreshKnowledgePublication(input: {
  tenantId: string
  userId: string
  knowledgeCollectionId: string
  markPublished?: boolean
}) {
  const client = db as any
  const now = new Date()

  const collection = await client.askbKnowledgeCollection.findFirst({
    where: {
      id: input.knowledgeCollectionId,
      tenantId: input.tenantId,
    },
  })
  if (!collection) {
    throw new Error(`Knowledge collection not found`)
  }

  const sourceDocuments = await client.askbSourceDocument.findMany({
    where: {
      tenantId: input.tenantId,
      knowledgeCollectionId: input.knowledgeCollectionId,
    },
    include: {
      sourceChunks: {
        select: { id: true, createdAt: true },
      },
      ingestProcessorRuns: {
        select: {
          completedAt: true,
          processorKey: true,
          status: true,
        },
      },
    },
  })

  const qualityGates = evaluateCollectionQualityGates({ sourceDocuments })
  const publicationBlocked = !qualityGates.passed
  const blockedReason = publicationBlocked
    ? qualityGates.checks
        .filter((c) => !c.passed)
        .map((c) => c.gateId)
        .join(`,`) || `quality_gate_failed`
    : null

  const sourceDocumentCount = sourceDocuments.length
  const sourceChunkCount = sourceDocuments.reduce(
    (acc: number, doc: any) => acc + doc.sourceChunks.length,
    0,
  )

  let latestHandedOffAt: Date | null = null
  let latestProcessedAt: Date | null = null
  for (const doc of sourceDocuments) {
    if (!latestHandedOffAt || doc.handedOffAt > latestHandedOffAt) {
      latestHandedOffAt = doc.handedOffAt
    }
    for (const run of doc.ingestProcessorRuns) {
      if (
        run.status === `completed` &&
        run.completedAt &&
        (!latestProcessedAt || run.completedAt > latestProcessedAt)
      ) {
        latestProcessedAt = run.completedAt
      }
    }
  }

  const lagSeconds = computeLagSeconds(latestProcessedAt, now)
  const degradedThreshold = resolveDegradedLagSeconds()
  const isDegradedRead = lagSeconds === null || lagSeconds > degradedThreshold
  const degradedReason = isDegradedRead
    ? lagSeconds === null
      ? `no_processor_runs`
      : `lag_exceeds_threshold`
    : null

  const shouldPublish =
    input.markPublished !== false && !publicationBlocked && !isDegradedRead

  const publishedAt =
    input.markPublished === false
      ? null
      : shouldPublish
        ? now
        : null

  const manifestJson = {
    version: `v1`,
    tenantId: input.tenantId,
    knowledgeCollectionId: input.knowledgeCollectionId,
    sourceDocumentCount,
    sourceChunkCount,
    latestHandedOffAt: latestHandedOffAt?.toISOString() ?? null,
    latestProcessedAt: latestProcessedAt?.toISOString() ?? null,
    lagSeconds,
    isDegradedRead,
    publicationBlocked,
    blockedReason,
    qualityGates,
    generatedAt: now.toISOString(),
  }

  const publication = await client.askbKnowledgePublication.upsert({
    where: { knowledgeCollectionId: input.knowledgeCollectionId },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      manifestJson,
      sourceDocumentCount,
      sourceChunkCount,
      latestHandedOffAt,
      latestProcessedAt,
      lagSeconds,
      isDegradedRead,
      degradedReason: publicationBlocked ? blockedReason : degradedReason,
      publishedAt,
    },
    update: {
      userId: input.userId,
      manifestJson,
      sourceDocumentCount,
      sourceChunkCount,
      latestHandedOffAt,
      latestProcessedAt,
      lagSeconds,
      isDegradedRead,
      degradedReason: publicationBlocked ? blockedReason : degradedReason,
      publishedAt,
    },
  })

  return { publication, qualityGates, publicationBlocked, shouldPublish }
}

export async function getKnowledgePublication(input: {
  tenantId: string
  knowledgeCollectionId: string
}) {
  const client = db as any
  return client.askbKnowledgePublication.findFirst({
    where: {
      tenantId: input.tenantId,
      knowledgeCollectionId: input.knowledgeCollectionId,
    },
  })
}
