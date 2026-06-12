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
import {
  isKnowledgeQueryTracePersistEnabled,
  persistKnowledgeQueryTrace,
} from '@/lib/kaas/kaas-query-trace-service'
import { buildKnowledgeQueryPlan } from '@/lib/retrieval/query-plan-service'
import { runHybridRetrievalForChunks } from '@/lib/retrieval/hybrid-retrieval-service'
import {
  searchSourceChunksByAnn,
  type RankedSourceChunkRow,
} from '@/lib/retrieval/source-chunk-ann-search'
import {
  buildSourceDocumentAuthzFilter,
  filterChunksByAuthzScope,
  knowledgeQueryPlanSchema,
} from '@repo/lib/gentic/kg'
import { createQueryPerfTrace } from '@/lib/kaas/kaas-query-perf'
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

const SOURCE_CHUNK_INCLUDE = {
  sourceDocument: {
    select: {
      id: true,
      fileName: true,
      knowledgeCollectionId: true,
      documentClass: true,
    },
  },
} as const

type RankedChunkRow = RankedSourceChunkRow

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

function rankChunksByEmbedding(
  chunks: RankedChunkRow[`chunk`][],
  queryEmbedding: number[],
  options?: { minScore?: number },
): RankedChunkRow[] {
  const minScore = options?.minScore ?? 0
  return chunks
    .map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .filter((row) => Number.isFinite(row.score) && row.score > minScore)
    .sort((a, b) => b.score - a.score)
}

async function fetchAuthorizedSourceChunks(
  client: any,
  input: {
    tenantId: string
    sourceDocumentWhere: Record<string, unknown>
    chunkIds?: string[]
  },
): Promise<RankedChunkRow[`chunk`][]> {
  const where: Record<string, unknown> = {
    tenantId: input.tenantId,
    sourceDocument: input.sourceDocumentWhere,
  }
  if (input.chunkIds && input.chunkIds.length > 0) {
    where.id = { in: input.chunkIds }
  }

  return client.askbSourceChunk.findMany({
    where,
    include: SOURCE_CHUNK_INCLUDE,
  })
}

async function hydrateHybridChunkRows(
  client: any,
  input: {
    tenantId: string
    sourceDocumentWhere: Record<string, unknown>
    chunkIds: string[]
    queryEmbedding: number[]
    existingById: Map<string, RankedChunkRow>
  },
): Promise<Map<string, RankedChunkRow>> {
  const missingIds = input.chunkIds.filter((id) => !input.existingById.has(id))
  if (missingIds.length === 0) {
    return input.existingById
  }

  const hydratedChunks = await fetchAuthorizedSourceChunks(client, {
    tenantId: input.tenantId,
    sourceDocumentWhere: input.sourceDocumentWhere,
    chunkIds: missingIds,
  })

  const merged = new Map(input.existingById)
  for (const chunk of hydratedChunks) {
    const score = cosineSimilarity(input.queryEmbedding, chunk.embedding)
    if (!Number.isFinite(score)) {
      continue
    }
    merged.set(chunk.id, { chunk, score })
  }
  return merged
}

function mergeHybridChunkRows(
  hybridChunkIds: string[],
  byId: Map<string, RankedChunkRow>,
  vectorRanked: RankedChunkRow[],
): RankedChunkRow[] {
  const expanded: RankedChunkRow[] = []
  const seen = new Set<string>()

  for (const chunkId of hybridChunkIds) {
    const row = byId.get(chunkId)
    if (row && !seen.has(chunkId)) {
      expanded.push(row)
      seen.add(chunkId)
    }
  }

  for (const row of vectorRanked) {
    if (!seen.has(row.chunk.id)) {
      expanded.push(row)
      seen.add(row.chunk.id)
    }
  }

  return expanded
}

function resolveAnnCandidateLimit(topK: number, hybridTopN: number): number {
  return Math.min(200, Math.max(topK * 4, hybridTopN * 2, 32))
}

async function rankAuthorizedSourceChunks(
  client: any,
  input: {
    tenantId: string
    sourceDocumentWhere: Record<string, unknown>
    queryEmbedding: number[]
    topK: number
    hybridTopN: number
  },
): Promise<{
  vectorRanked: RankedChunkRow[]
  candidateCount: number
  retrievalBackend: `ann` | `scan`
  annCandidateLimit?: number
}> {
  const annCandidateLimit = resolveAnnCandidateLimit(input.topK, input.hybridTopN)

  try {
    const annRanked = await searchSourceChunksByAnn(client, {
      tenantId: input.tenantId,
      queryEmbedding: input.queryEmbedding,
      sourceDocumentWhere: input.sourceDocumentWhere,
      limit: annCandidateLimit,
    })
    if (annRanked.length > 0) {
      return {
        vectorRanked: annRanked,
        candidateCount: annRanked.length,
        retrievalBackend: `ann`,
        annCandidateLimit,
      }
    }
  } catch (error) {
    console.warn(`KaaS ANN retrieval failed; falling back to corpus scan`, error)
  }

  const sourceChunks = await fetchAuthorizedSourceChunks(client, {
    tenantId: input.tenantId,
    sourceDocumentWhere: input.sourceDocumentWhere,
  })

  return {
    vectorRanked: rankChunksByEmbedding(sourceChunks, input.queryEmbedding),
    candidateCount: sourceChunks.length,
    retrievalBackend: `scan`,
  }
}

export async function runKaasQuery(input: RunKaasQueryInput) {
  const started = Date.now()
  const perf = createQueryPerfTrace()
  const client = db as any
  const retrievalMode = input.retrievalMode ?? `hybrid`
  const topK = input.topK ?? 8
  const query = input.query?.trim()
  if (!query) {
    throw new Error(`query is required for hybrid/vector KaaS retrieval`)
  }

  const authz = await resolveKnowledgeQueryAuthz({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
  })
  perf.mark(`authz`)

  if (!authz.allowed) {
    throw new KaasQueryAuthzError(authz.denials)
  }

  const queryPlan = buildKnowledgeQueryPlan({
    tenantId: input.tenantId,
    query,
    role: input.role ?? authz.scope.role,
    agentId: input.agentId,
    context: input.context,
    profileOverrides: input.activation,
    explicitProfileId: input.profileId,
  })
  perf.mark(`query_plan`)

  const docAuthzFilter = buildSourceDocumentAuthzFilter(authz.scope)
  const sourceDocumentWhere: Record<string, unknown> = {
    ...docAuthzFilter,
  }
  if (input.knowledgeCollectionId) {
    sourceDocumentWhere.knowledgeCollectionId = input.knowledgeCollectionId
  }

  perf.mark(`query_authz_filter`)
  const queryEmbedding = await createEmbedding(query, {
    role: `query`,
    queryTask: `search result`,
  })
  perf.mark(`query_embedding`)

  const {
    vectorRanked,
    candidateCount,
    retrievalBackend,
    annCandidateLimit,
  } = await rankAuthorizedSourceChunks(client, {
    tenantId: input.tenantId,
    sourceDocumentWhere,
    queryEmbedding: queryEmbedding.embedding,
    topK,
    hybridTopN: queryPlan.profile.hybridTopN,
  })
  perf.mark(`vector_retrieval:${retrievalBackend}`)

  let hybridExplainability: Record<string, unknown> | null = null
  let activatedChunkNodeIds: string[] = []
  let hydratedChunkCount = 0
  let selectedChunkRows = vectorRanked

  if (retrievalMode === `hybrid` && vectorRanked.length > 0) {
    const hybrid = await runHybridRetrievalForChunks({
      tenantId: input.tenantId,
      userId: input.userId,
      query,
      role: input.role ?? authz.scope.role,
      agentId: input.agentId,
      context: input.context,
      profileOverrides: input.activation,
      explicitProfileId: input.profileId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      vectorCandidates: vectorRanked.map((row) => ({
        id: row.chunk.id,
        sourceDocumentId: row.chunk.sourceDocumentId,
        score: row.score,
      })),
      queryEmbedding: queryEmbedding.embedding,
      queryPlan,
    })

    hybridExplainability = hybrid.explainability
    activatedChunkNodeIds = hybrid.chunkIds
    perf.mark(`hybrid_activation`)

    const beforeHydration = new Map(
      vectorRanked.map((row) => [row.chunk.id, row]),
    )
    const byId = await hydrateHybridChunkRows(client, {
      tenantId: input.tenantId,
      sourceDocumentWhere,
      chunkIds: hybrid.chunkIds,
      queryEmbedding: queryEmbedding.embedding,
      existingById: beforeHydration,
    })
    hydratedChunkCount = byId.size - beforeHydration.size
    selectedChunkRows = mergeHybridChunkRows(
      hybrid.chunkIds,
      byId,
      vectorRanked,
    )
    perf.mark(`hybrid_hydration:chunks=${hydratedChunkCount}`)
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
  perf.mark(`post_authz:results=${ranked.length}`)

  const publication = input.knowledgeCollectionId
    ? await getKnowledgePublication({
        tenantId: input.tenantId,
        knowledgeCollectionId: input.knowledgeCollectionId,
      })
    : null
  perf.mark(`publication`)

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
  const queryHash = createHash('sha256').update(query).digest('hex')

  const planRecord = knowledgeQueryPlanSchema.parse({
    version: `v1`,
    tenantId: input.tenantId,
    userId: input.userId,
    agentId: input.agentId ?? null,
    query,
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
      candidateCount,
      vectorRankedCount: vectorRanked.length,
      hydratedChunkCount,
      retrievalBackend,
      annCandidateLimit,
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
    perfStages: perf.stages(),
  }

  let traceId: string | null = null
  if (isKnowledgeQueryTracePersistEnabled()) {
    const trace = await persistKnowledgeQueryTrace({
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      queryText: query,
      queryHash,
      topK,
      latencyMs,
      degradedRead,
      deniedRead: false,
      plan: planRecord,
      authzDenials: [...authz.denials, ...postAuthz.denials],
      traceJson,
    })
    traceId = trace.id
    perf.mark(`trace_persist`)
  } else {
    perf.mark(`trace_persist:skipped`)
  }

  perf.flush({
    path: `runKaasQuery`,
    tenantId: input.tenantId,
    retrievalMode,
    retrievalBackend,
    topK,
    candidateCount,
    vectorRankedCount: vectorRanked.length,
    hydratedChunkCount,
    resultCount: results.length,
    embeddingProvider: queryEmbedding.provider,
    traceId,
    tracePersist: isKnowledgeQueryTracePersistEnabled(),
  })

  return {
    query,
    topK,
    retrievalMode,
    degradedRead,
    publicationBlocked,
    deniedRead: false,
    publication,
    traceId,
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
