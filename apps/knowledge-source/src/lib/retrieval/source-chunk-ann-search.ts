/**
 * P1: HNSW/pgvector ANN search over AskbSourceChunk.embeddingVector.
 */

import { Prisma } from '@repo/database/client'
import {
  isSourceChunkAnnSearchEnabled,
  resolveHnswEfSearch,
  resolveKnowledgeChunkVectorDim,
  toPgvectorLiteral,
} from '@/lib/retrieval/source-chunk-vector-config'

export type SourceChunkSearchRow = {
  id: string
  sourceDocumentId: string
  chunkIndex: number
  content: string
  metadata?: unknown
  embedding: number[]
  sourceDocument: {
    id: string
    fileName: string
    knowledgeCollectionId: string | null
    documentClass: string
  }
}

export type RankedSourceChunkRow = {
  chunk: SourceChunkSearchRow
  score: number
}

export type SourceChunkAnnSearchInput = {
  tenantId: string
  queryEmbedding: number[]
  sourceDocumentWhere: Record<string, unknown>
  limit: number
}

type AnnSqlRow = {
  id: string
  sourceDocumentId: string
  chunkIndex: number
  content: string
  metadata: unknown
  embedding: number[]
  fileName: string
  knowledgeCollectionId: string | null
  documentClass: string
  score: number
}

function parsePgFloatArray(value: unknown): number[] {
  if (Array.isArray(value)) {
    return value.map((entry) => Number(entry)).filter((entry) => Number.isFinite(entry))
  }
  if (typeof value === `string`) {
    const trimmed = value.replace(/^\{|\}$/g, ``)
    if (!trimmed) {
      return []
    }
    return trimmed
      .split(`,`)
      .map((entry) => Number.parseFloat(entry))
      .filter((entry) => Number.isFinite(entry))
  }
  return []
}

function buildDocumentFilterSql(
  sourceDocumentWhere: Record<string, unknown>,
): Prisma.Sql[] {
  const filters: Prisma.Sql[] = []

  const collectionFilter = sourceDocumentWhere.knowledgeCollectionId
  if (typeof collectionFilter === `string`) {
    filters.push(Prisma.sql`d."knowledgeCollectionId" = ${collectionFilter}`)
  } else if (
    collectionFilter &&
    typeof collectionFilter === `object` &&
    `in` in collectionFilter &&
    Array.isArray((collectionFilter as { in?: unknown }).in)
  ) {
    const ids = (collectionFilter as { in: string[] }).in
    if (ids.length > 0) {
      filters.push(
        Prisma.sql`d."knowledgeCollectionId" IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}`))})`,
      )
    }
  }

  const classFilter = sourceDocumentWhere.documentClass
  if (
    classFilter &&
    typeof classFilter === `object` &&
    `in` in classFilter &&
    Array.isArray((classFilter as { in?: unknown }).in)
  ) {
    const classes = (classFilter as { in: string[] }).in
    if (classes.length > 0) {
      filters.push(
        Prisma.sql`d."documentClass" IN (${Prisma.join(classes.map((value) => Prisma.sql`${value}`))})`,
      )
    }
  }

  return filters
}

function mapAnnRow(row: AnnSqlRow): RankedSourceChunkRow {
  return {
    chunk: {
      id: row.id,
      sourceDocumentId: row.sourceDocumentId,
      chunkIndex: row.chunkIndex,
      content: row.content,
      metadata: row.metadata,
      embedding: parsePgFloatArray(row.embedding),
      sourceDocument: {
        id: row.sourceDocumentId,
        fileName: row.fileName,
        knowledgeCollectionId: row.knowledgeCollectionId,
        documentClass: row.documentClass,
      },
    },
    score: Number(row.score),
  }
}

export function canUseSourceChunkAnnSearch(queryEmbedding: number[]): boolean {
  if (!isSourceChunkAnnSearchEnabled()) {
    return false
  }
  return queryEmbedding.length === resolveKnowledgeChunkVectorDim()
}

/**
 * Approximate nearest-neighbor search using pgvector HNSW (`<=>` cosine distance).
 */
export async function searchSourceChunksByAnn(
  client: { $queryRaw: (...args: unknown[]) => Promise<unknown> },
  input: SourceChunkAnnSearchInput,
): Promise<RankedSourceChunkRow[]> {
  const dimension = resolveKnowledgeChunkVectorDim()
  if (
    !canUseSourceChunkAnnSearch(input.queryEmbedding) ||
    input.limit < 1
  ) {
    return []
  }

  const vectorLiteral = toPgvectorLiteral(input.queryEmbedding)
  const vectorExpr = Prisma.raw(`'${vectorLiteral}'::vector(${dimension})`)
  const efSearch = resolveHnswEfSearch()
  const documentFilters = buildDocumentFilterSql(input.sourceDocumentWhere)
  const whereParts = [
    Prisma.sql`c."tenantId" = ${input.tenantId}`,
    Prisma.sql`c."embeddingVector" IS NOT NULL`,
    ...documentFilters,
  ]

  await client.$queryRaw(Prisma.sql`SELECT set_config('hnsw.ef_search', ${String(efSearch)}, true)`)

  const rows = (await client.$queryRaw(Prisma.sql`
    SELECT
      c.id,
      c."sourceDocumentId",
      c."chunkIndex",
      c.content,
      c.metadata,
      c.embedding,
      d."fileName",
      d."knowledgeCollectionId",
      d."documentClass",
      (1 - (c."embeddingVector" <=> ${vectorExpr}))::float8 AS score
    FROM "AskbSourceChunk" AS c
    INNER JOIN "AskbSourceDocument" AS d ON d.id = c."sourceDocumentId"
    WHERE ${Prisma.join(whereParts, ` AND `)}
    ORDER BY c."embeddingVector" <=> ${vectorExpr}
    LIMIT ${input.limit}
  `)) as AnnSqlRow[]

  return rows
    .map(mapAnnRow)
    .filter((row) => Number.isFinite(row.score) && row.score > 0)
}
