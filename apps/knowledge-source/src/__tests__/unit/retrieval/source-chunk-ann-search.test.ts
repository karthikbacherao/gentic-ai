import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canUseSourceChunkAnnSearch,
  searchSourceChunksByAnn,
} from '@/lib/retrieval/source-chunk-ann-search'

describe(`source-chunk-ann-search`, () => {
  const env = { ...process.env }

  afterEach(() => {
    process.env = { ...env }
    vi.restoreAllMocks()
  })

  it(`requires query dimension to match canonical vector dim`, () => {
    process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = `1536`
    expect(canUseSourceChunkAnnSearch(new Array(1536).fill(0.1))).toBe(true)
    expect(canUseSourceChunkAnnSearch([1, 0])).toBe(false)
  })

  it(`rejects oversized env dim after HNSW normalization`, () => {
    process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = `3072`
    expect(canUseSourceChunkAnnSearch(new Array(1536).fill(0.1))).toBe(true)
    expect(canUseSourceChunkAnnSearch(new Array(3072).fill(0.1))).toBe(false)
  })

  it(`maps ANN rows with cosine similarity scores`, async () => {
    process.env.KNOWLEDGE_CHUNK_VECTOR_DIM = `2`
    const queryRaw = vi.fn()
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce([
        {
          id: `chunk-1`,
          sourceDocumentId: `doc-1`,
          chunkIndex: 0,
          content: `alpha`,
          metadata: null,
          embedding: [1, 0],
          fileName: `a.pdf`,
          knowledgeCollectionId: `col-1`,
          documentClass: `pdf`,
          score: 0.91,
        },
      ])

    const rows = await searchSourceChunksByAnn(
      { $queryRaw: queryRaw },
      {
        tenantId: `tenant-1`,
        queryEmbedding: [1, 0],
        sourceDocumentWhere: { knowledgeCollectionId: `col-1` },
        limit: 8,
      },
    )

    expect(rows).toHaveLength(1)
    expect(rows[0]?.chunk.id).toBe(`chunk-1`)
    expect(rows[0]?.score).toBeCloseTo(0.91)
    expect(queryRaw).toHaveBeenCalledTimes(2)
  })
})
