/**
 * P0: full-corpus vector ranking + hybrid chunk hydration.
 */
import { describe, expect, it, beforeEach, vi } from 'vitest'
import {
  createInMemoryKnowledgeGraphRepository,
  mintKnowledgeEdge,
  mintKnowledgeNode,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'

const TENANT = `tenant-p0`
const USER = `u-p0`
const COL = `col-p0`
const DOC = `doc-p0`
const C1 = `chunk-seed`
const C2 = `chunk-graph-only`
const SPACE = `knowledge:org`

const mockFindChunks = vi.fn()
const mockTraceCreate = vi.fn()

vi.mock(`@/lib/db`, () => ({
  db: {
    askbSourceChunk: {
      findMany: (...args: unknown[]) => mockFindChunks(...args),
    },
    askbKnowledgeQueryTrace: {
      create: (...args: unknown[]) => mockTraceCreate(...args),
    },
  },
}))

vi.mock(`@/lib/services/embeddings`, () => ({
  createEmbedding: vi.fn().mockResolvedValue({
    embedding: [1, 0],
    tokenCount: 4,
    provider: `openai`,
  }),
}))

vi.mock(`@/lib/kaas/kaas-query-authz-service`, () => ({
  resolveKnowledgeQueryAuthz: vi.fn().mockResolvedValue({
    allowed: true,
    denials: [],
    scope: {
      tenantId: `tenant-p0`,
      userId: `u-p0`,
      role: `admin`,
      knowledgeCollectionIds: `all`,
      allowedDocumentClasses: `all`,
    },
  }),
}))

vi.mock(`@/lib/kaas/kaas-publication-service`, () => ({
  getKnowledgePublication: vi.fn().mockResolvedValue(null),
}))

vi.mock(`@/lib/kg/kg-repository`, () => ({
  getKnowledgeGraphRepository: vi.fn(),
}))

vi.mock(`@/lib/retrieval/source-chunk-ann-search`, () => ({
  searchSourceChunksByAnn: vi.fn().mockResolvedValue([]),
}))

import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import { searchSourceChunksByAnn } from '@/lib/retrieval/source-chunk-ann-search'
import { runKaasQuery } from '@/lib/kaas/kaas-query-service'

function chunkFixture(
  id: string,
  embedding: number[],
  chunkIndex: number,
) {
  return {
    id,
    tenantId: TENANT,
    sourceDocumentId: DOC,
    chunkIndex,
    content: `Fixture content for ${id}`,
    metadata: {},
    embedding,
    sourceDocument: {
      id: DOC,
      fileName: `fixture.pdf`,
      knowledgeCollectionId: COL,
      documentClass: `pdf`,
    },
  }
}

async function seedLinkedGraph(
  repo: ReturnType<typeof createInMemoryKnowledgeGraphRepository>,
) {
  const n1 = stableKnowledgeId(TENANT, `source_chunk`, C1)
  const n2 = stableKnowledgeId(TENANT, `source_chunk`, C2)
  await repo.upsertNode(
    mintKnowledgeNode(TENANT, {
      id: n1,
      userId: USER,
      spaceName: SPACE,
      nodeType: `source_chunk`,
      sourceChunkId: C1,
      sourceDocumentId: DOC,
    }),
  )
  await repo.upsertNode(
    mintKnowledgeNode(TENANT, {
      id: n2,
      userId: USER,
      spaceName: SPACE,
      nodeType: `source_chunk`,
      sourceChunkId: C2,
      sourceDocumentId: DOC,
    }),
  )
  await repo.upsertEdge(
    mintKnowledgeEdge(TENANT, {
      id: stableKnowledgeId(TENANT, `next_chunk`, `${C1}:${C2}`),
      fromNodeId: n1,
      toNodeId: n2,
      relationType: `next_chunk`,
      weight: 0.9,
    }),
  )
}

describe(`kaas-query-service P0 retrieval`, () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    const repo = createInMemoryKnowledgeGraphRepository()
    await seedLinkedGraph(repo)
    vi.mocked(getKnowledgeGraphRepository).mockReturnValue(repo)

    mockTraceCreate.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: `trace-p0`, ...data }),
    )
  })

  it(`loads the full authorized corpus without a take cap`, async () => {
    mockFindChunks.mockResolvedValue([
      chunkFixture(C1, [1, 0], 0),
      chunkFixture(`chunk-low`, [0.2, 0.98], 1),
    ])

    await runKaasQuery({
      tenantId: TENANT,
      userId: USER,
      knowledgeCollectionId: COL,
      query: `fixture query`,
      retrievalMode: `hybrid`,
      topK: 1,
    })

    const firstCall = mockFindChunks.mock.calls[0]?.[0] as {
      take?: number
      where: { tenantId: string }
    }
    expect(firstCall?.take).toBeUndefined()
    expect(firstCall?.where.tenantId).toBe(TENANT)
  })

  it(`uses ANN retrieval backend when vector search returns hits`, async () => {
    vi.mocked(searchSourceChunksByAnn).mockResolvedValueOnce([
      {
        chunk: chunkFixture(C1, [1, 0], 0),
        score: 0.95,
      },
    ])

    const result = await runKaasQuery({
      tenantId: TENANT,
      userId: USER,
      knowledgeCollectionId: COL,
      query: `fixture query`,
      retrievalMode: `vector`,
      topK: 4,
    })

    expect(result.results[0]?.sourceChunkId).toBe(C1)
    expect(mockFindChunks).not.toHaveBeenCalled()

    const traceCall = mockTraceCreate.mock.calls[0]?.[0] as {
      data: { planJson: { metrics?: { retrievalBackend?: string } } }
    }
    expect(traceCall?.data?.planJson?.metrics?.retrievalBackend).toBe(`ann`)
  })

  it(`hydrates graph-activated chunks missing from the vector-ranked pool`, async () => {
    const graphOnlyChunk = chunkFixture(C2, [0, 1], 1)
    const seedChunk = chunkFixture(C1, [1, 0], 0)

    mockFindChunks.mockImplementation((args: { where?: { id?: { in?: string[] } } }) => {
      const ids = args?.where?.id?.in
      if (ids) {
        return Promise.resolve(
          ids.includes(C2) ? [graphOnlyChunk] : [],
        )
      }
      return Promise.resolve([seedChunk])
    })

    const result = await runKaasQuery({
      tenantId: TENANT,
      userId: USER,
      knowledgeCollectionId: COL,
      query: `fixture query`,
      retrievalMode: `hybrid`,
      topK: 4,
    })

    expect(result.results.map((r) => r.sourceChunkId)).toContain(C2)

    const hydrationCall = mockFindChunks.mock.calls.find((call) => {
      const args = call[0] as { where?: { id?: { in?: string[] } } }
      return args?.where?.id?.in?.includes(C2)
    })
    expect(hydrationCall).toBeDefined()

    const traceCall = mockTraceCreate.mock.calls[0]?.[0] as {
      data: { planJson: { metrics?: { hydratedChunkCount?: number } } }
    }
    expect(traceCall?.data?.planJson?.metrics?.hydratedChunkCount).toBe(1)
  })
})
