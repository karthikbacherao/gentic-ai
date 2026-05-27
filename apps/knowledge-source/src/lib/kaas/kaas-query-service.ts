/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kaas/kaas-query-service
 */

import { createHash } from 'node:crypto'
import { db } from '@/lib/db'
import { createEmbedding } from '@/lib/services/embeddings'
import { getKnowledgePublication } from '@/lib/kaas/kaas-publication-service'

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 2) {
    return -1
  }
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    dot += x * y
    na += x * x
    nb += y * y
  }
  const d = Math.sqrt(na) * Math.sqrt(nb)
  return d > 1e-12 ? dot / d : -1
}

export async function runKaasQuery(input: {
  tenantId: string
  userId: string
  query: string
  topK: number
  knowledgeCollectionId?: string
}) {
  const started = Date.now()
  const client = db as any

  const queryEmbedding = await createEmbedding(input.query)
  const sourceChunks = await client.askbSourceChunk.findMany({
    where: {
      tenantId: input.tenantId,
      sourceDocument: input.knowledgeCollectionId
        ? { knowledgeCollectionId: input.knowledgeCollectionId }
        : undefined,
    },
    include: {
      sourceDocument: {
        select: {
          id: true,
          fileName: true,
          knowledgeCollectionId: true,
          documentClass: true,
        },
      },
    },
    take: Math.max(100, input.topK * 20),
  })

  const ranked = sourceChunks
    .map((chunk: any) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding.embedding, chunk.embedding),
    }))
    .filter((row: any) => Number.isFinite(row.score) && row.score > 0)
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, input.topK)

  const publication = input.knowledgeCollectionId
    ? await getKnowledgePublication({
        tenantId: input.tenantId,
        knowledgeCollectionId: input.knowledgeCollectionId,
      })
    : null

  const degradedRead = Boolean(publication?.isDegradedRead)
  const results = ranked.map((row: any) => ({
    sourceChunkId: row.chunk.id,
    sourceDocumentId: row.chunk.sourceDocumentId,
    fileName: row.chunk.sourceDocument.fileName,
    documentClass: row.chunk.sourceDocument.documentClass,
    chunkIndex: row.chunk.chunkIndex,
    score: row.score,
    content: row.chunk.content,
    metadata: row.chunk.metadata,
  }))

  const latencyMs = Date.now() - started
  const queryHash = createHash('sha256').update(input.query).digest('hex')
  const traceJson = {
    provider: queryEmbedding.provider,
    candidateCount: sourceChunks.length,
    rankedCount: ranked.length,
    publicationId: publication?.id ?? null,
    degradedRead,
  }

  const trace = await client.askbKnowledgeQueryTrace.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      queryText: input.query,
      queryHash,
      topK: input.topK,
      resultCount: results.length,
      latencyMs,
      degradedRead,
      traceJson,
    },
  })

  return {
    query: input.query,
    topK: input.topK,
    degradedRead,
    publication,
    traceId: trace.id,
    latencyMs,
    results,
  }
}
