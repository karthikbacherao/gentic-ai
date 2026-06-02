/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-query-service
 */

import { createHash } from 'node:crypto'
import { db } from '@/lib/db'
import { createEmbedding } from '@/lib/services/embeddings'
import { getKnowledgePublication } from '@/lib/kaas/kaas-publication-service'
import { resolveKnowledgeQueryAuthz } from '@/lib/kaas/kaas-query-authz-service'
import { persistKnowledgeQueryTrace } from '@/lib/kaas/kaas-query-trace-service'
import { buildKnowledgeQueryPlan } from '@/lib/retrieval/query-plan-service'
import { runHybridRetrievalForChunks } from '@/lib/retrieval/hybrid-retrieval-service'
import {
  buildSourceDocumentAuthzFilter,
  filterChunksByAuthzScope,
  knowledgeQueryPlanSchema,
} from '@repo/lib/gentic/kg'
import type { runKaasQuerySchema } from '@/lib/kaas/kaas-query-schema'
import type { z } from 'zod'

export type RunKaasQueryInput = z.infer<typeof runKaasQuerySchema>

export class KaasQueryAuthzError extends Error {
  readonly code = `authz_denied`
  readonly statusCode = 403
  readonly denials: Array<{ code: string; message: string }>

  constructor(denials: Array<{ code: string; message: string }>) {
    super(denials.map((d) => d.message).join(`; `) || `Access denied`)
    this.denials = denials
  }
}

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

export async function runKaasQuery(input: RunKaasQueryInput) {
  const started = Date.now()
  const client = db as any
  const retrievalMode = input.retrievalMode ?? `hybrid`
  const topK = input.topK ?? 8

  const authz = await resolveKnowledgeQueryAuthz({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
  })

  if (!authz.allowed) {
    throw new KaasQueryAuthzError(authz.denials)
  }

  const queryPlan = buildKnowledgeQueryPlan({
    tenantId: input.tenantId,
    query: input.query,
    role: input.role ?? authz.scope.role,
    agentId: input.agentId,
    context: input.context,
    profileOverrides: input.activation,
    explicitProfileId: input.profileId,
  })

  const docAuthzFilter = buildSourceDocumentAuthzFilter(authz.scope)
  const sourceDocumentWhere: Record<string, unknown> = {
    ...docAuthzFilter,
  }
  if (input.knowledgeCollectionId) {
    sourceDocumentWhere.knowledgeCollectionId = input.knowledgeCollectionId
  }

  const queryEmbedding = await createEmbedding(input.query, {
    role: `query`,
    queryTask: `search result`,
  })
  const sourceChunks = await client.askbSourceChunk.findMany({
    where: {
      tenantId: input.tenantId,
      sourceDocument: sourceDocumentWhere,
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
    take: Math.max(100, topK * 20),
  })

  const vectorRanked = sourceChunks
    .map((chunk: any) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding.embedding, chunk.embedding),
    }))
    .filter((row: any) => Number.isFinite(row.score) && row.score > 0)
    .sort((a: any, b: any) => b.score - a.score)

  let hybridExplainability: Record<string, unknown> | null = null
  let activatedChunkNodeIds: string[] = []
  let selectedChunkRows = vectorRanked

  if (retrievalMode === `hybrid` && vectorRanked.length > 0) {
    const hybrid = await runHybridRetrievalForChunks({
      tenantId: input.tenantId,
      userId: input.userId,
      query: input.query,
      role: input.role ?? authz.scope.role,
      agentId: input.agentId,
      context: input.context,
      profileOverrides: input.activation,
      explicitProfileId: input.profileId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      vectorCandidates: vectorRanked.map((row: any) => ({
        id: row.chunk.id,
        sourceDocumentId: row.chunk.sourceDocumentId,
        score: row.score,
      })),
      queryEmbedding: queryEmbedding.embedding,
      queryPlan,
    })

    hybridExplainability = hybrid.explainability
    activatedChunkNodeIds = hybrid.chunkIds

    const byId = new Map(
      vectorRanked.map((row: any) => [row.chunk.id, row]),
    )
    const expanded: typeof vectorRanked = []
    for (const chunkId of hybrid.chunkIds) {
      const row = byId.get(chunkId)
      if (row) {
        expanded.push(row)
      }
    }
    for (const row of vectorRanked) {
      if (!expanded.some((e: any) => e.chunk.id === row.chunk.id)) {
        expanded.push(row)
      }
    }
    selectedChunkRows = expanded
  }

  const authzRows = selectedChunkRows.map((row: any) => ({
    sourceChunkId: row.chunk.id,
    sourceDocumentId: row.chunk.sourceDocumentId,
    knowledgeCollectionId: row.chunk.sourceDocument.knowledgeCollectionId,
    documentClass: row.chunk.sourceDocument.documentClass,
  }))
  const postAuthz = filterChunksByAuthzScope(authzRows, authz.scope)
  const allowedIds = new Set(postAuthz.rows.map((r) => r.sourceChunkId))
  const ranked = selectedChunkRows
    .filter((row: any) => allowedIds.has(row.chunk.id))
    .slice(0, topK)

  const publication = input.knowledgeCollectionId
    ? await getKnowledgePublication({
        tenantId: input.tenantId,
        knowledgeCollectionId: input.knowledgeCollectionId,
      })
    : null

  const manifest =
    publication?.manifestJson &&
    typeof publication.manifestJson === `object`
      ? (publication.manifestJson as Record<string, unknown>)
      : null
  const publicationBlocked = Boolean(manifest?.publicationBlocked)
  const degradedRead =
    Boolean(publication?.isDegradedRead) || publicationBlocked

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

  const planRecord = knowledgeQueryPlanSchema.parse({
    version: `v1`,
    tenantId: input.tenantId,
    userId: input.userId,
    agentId: input.agentId ?? null,
    query: input.query,
    queryClassification: queryPlan.queryClassification,
    resolvedProfileId: queryPlan.resolvedProfileId,
    profileMergeChain: queryPlan.profileMergeChain,
    activationProfile: queryPlan.profile,
    graphSchemaVersion: queryPlan.schemaVersion,
    retrievalMode,
    authzScope: authz.scope,
    authzDenials: [...authz.denials, ...postAuthz.denials],
    hybrid: hybridExplainability
      ? {
          ...hybridExplainability,
          activatedChunkNodeIds,
        }
      : null,
    chunkAttributions: results.map((r: any, index: number) => ({
      sourceChunkId: r.sourceChunkId,
      sourceDocumentId: r.sourceDocumentId,
      rank: index,
      score: r.score,
      fileName: r.fileName,
      documentClass: r.documentClass,
      chunkIndex: r.chunkIndex,
    })),
    metrics: {
      candidateCount: sourceChunks.length,
      vectorRankedCount: vectorRanked.length,
      resultCount: results.length,
      postAuthzFilteredCount: postAuthz.filteredCount,
      latencyMs,
    },
  })

  const traceJson = {
    provider: queryEmbedding.provider,
    publicationId: publication?.id ?? null,
    degradedRead,
    publicationBlocked,
  }

  const trace = await persistKnowledgeQueryTrace({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
    queryText: input.query,
    queryHash,
    topK,
    latencyMs,
    degradedRead,
    deniedRead: false,
    plan: planRecord,
    authzDenials: [...authz.denials, ...postAuthz.denials],
    traceJson,
  })

  return {
    query: input.query,
    topK,
    retrievalMode,
    degradedRead,
    publicationBlocked,
    deniedRead: false,
    publication,
    traceId: trace.id,
    latencyMs,
    queryClassification: queryPlan.queryClassification,
    resolvedProfileId: queryPlan.resolvedProfileId,
    profileMergeChain: queryPlan.profileMergeChain,
    activationProfile: queryPlan.profile,
    authzScope: authz.scope,
    explainability: hybridExplainability,
    results,
  }
}
