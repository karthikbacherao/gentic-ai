/**
 * P1: pgvector / HNSW configuration for AskbSourceChunk ANN retrieval.
 */

import { resolveGeminiEmbeddingOutputDimensionality } from '@/lib/services/gemini-embedding-2'

/** pgvector HNSW index limit (Supabase/pgvector). */
export const PGVECTOR_HNSW_MAX_DIM = 2000

/** Default indexed dimension — matches migration `vector(1536)`. */
export const DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM = 1536

const OPENAI_VECTOR_DIM = 1536
const LEGACY_GEMINI_VECTOR_DIM = 768

function normalizeHnswVectorDim(dimension: number): number {
  if (!Number.isFinite(dimension) || dimension < 2) {
    return DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM
  }
  const floored = Math.floor(dimension)
  if (floored > PGVECTOR_HNSW_MAX_DIM) {
    return DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM
  }
  return floored
}

/**
 * Canonical pgvector dimension for `AskbSourceChunk.embeddingVector`.
 * Must match the `vector(n)` column in Postgres and stored chunk embeddings.
 */
export function resolveKnowledgeChunkVectorDim(): number {
  const raw = process.env.KNOWLEDGE_CHUNK_VECTOR_DIM?.trim()
  if (raw) {
    return normalizeHnswVectorDim(Number.parseInt(raw, 10))
  }

  const geminiDim = resolveGeminiEmbeddingOutputDimensionality()
  if (geminiDim) {
    return normalizeHnswVectorDim(geminiDim)
  }

  const provider = process.env.EMBEDDING_PROVIDER?.toLowerCase()
  if (provider === `openai`) {
    return OPENAI_VECTOR_DIM
  }

  const googleModel = process.env.GOOGLE_EMBEDDING_MODEL?.trim() ?? ``
  if (googleModel.includes(`gemini-embedding-2`)) {
    return DEFAULT_KNOWLEDGE_CHUNK_VECTOR_DIM
  }

  return LEGACY_GEMINI_VECTOR_DIM
}

export function isSourceChunkAnnSearchEnabled(): boolean {
  return process.env.KNOWLEDGE_CHUNK_ANN_ENABLED?.trim() !== `false`
}

export function resolveHnswEfSearch(): number {
  const raw = process.env.KNOWLEDGE_CHUNK_HNSW_EF_SEARCH?.trim()
  if (!raw) {
    return 40
  }
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 40
  }
  return Math.min(parsed, 400)
}

/**
 * Formats an embedding array for pgvector literal cast (`'[1,2,3]'::vector`).
 */
export function toPgvectorLiteral(embedding: number[]): string {
  return `[${embedding.map((value) => (Number.isFinite(value) ? value : 0)).join(`,`)}]`
}
