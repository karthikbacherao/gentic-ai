import { afterEach, describe, expect, it } from 'vitest'
import {
  resolveKnowledgeChunkVectorDim,
  toPgvectorLiteral,
} from '@/lib/retrieval/source-chunk-vector-config'

describe(`source-chunk-vector-config`, () => {
  const env = { ...process.env }

  afterEach(() => {
    process.env = { ...env }
  })

  it(`prefers KNOWLEDGE_CHUNK_VECTOR_DIM when set`, () => {
    process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = `1536`
    expect(resolveKnowledgeChunkVectorDim()).toBe(1536)
  })

  it(`defaults gemini-embedding-2 tenants to 1536 for HNSW`, () => {
    delete process.env.KNOWLEDGE_CHUNK_VECTOR_DIM
    delete process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY
    process.env.EMBEDDING_PROVIDER = `google`
    process.env.GOOGLE_EMBEDDING_MODEL = `gemini-embedding-2`
    expect(resolveKnowledgeChunkVectorDim()).toBe(1536)
  })

  it(`falls back to 1536 when env dim exceeds pgvector HNSW max`, () => {
    process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = `3072`
    expect(resolveKnowledgeChunkVectorDim()).toBe(1536)
  })

  it(`formats pgvector literals`, () => {
    expect(toPgvectorLiteral([1, 0.5, 2])).toBe(`[1,0.5,2]`)
  })
})
