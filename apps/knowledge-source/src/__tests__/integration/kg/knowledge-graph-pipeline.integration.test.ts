/**
 * G9: fixture corpus → in-memory graph → hybrid KaaS query + trace → reconstruct smoke.
 */
import { describe, expect, it, beforeEach, vi } from 'vitest'
import {
  createInMemoryKnowledgeGraphRepository,
  mintKnowledgeEdge,
  mintKnowledgeNode,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'

const TENANT = `tenant-smoke`
const USER = `u-smoke`
const COL = `col-fixture`
const DOC = `doc-fixture`
const C1 = `chunk-fixture-1`
const C2 = `chunk-fixture-2`
const SPACE = `knowledge:org`

const mockFindChunks = vi.fn()
const mockTraceCreate = vi.fn()
const mockFindDocs = vi.fn()

vi.mock(`@/lib/db`, () => ({
  db: {
    askbSourceChunk: {
      findMany: (...args: unknown[]) => mockFindChunks(...args),
    },
    askbKnowledgeQueryTrace: {
      create: (...args: unknown[]) => mockTraceCreate(...args),
    },
    askbSourceDocument: {
      findMany: (...args: unknown[]) => mockFindDocs(...args),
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
      tenantId: `tenant-smoke`,
      userId: `u-smoke`,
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
  resetKnowledgeGraphRepositoryForTests: vi.fn(),
}))

vi.mock(`@/lib/ingestion/ingest-processor-service`, () => ({
  runIngestProcessorPipeline: vi.fn().mockResolvedValue({ runs: [] }),
}))

import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import { runKaasQuery } from '@/lib/kaas/kaas-query-service'
import { reconstructTenantGraph } from '@/lib/kg/graph-reconstruct-service'
import { runIngestProcessorPipeline } from '@/lib/ingestion/ingest-processor-service'

function fixtureChunks() {
  return [
    {
      id: C1,
      tenantId: TENANT,
      sourceDocumentId: DOC,
      chunkIndex: 0,
      content: `Fixture alpha paragraph.`,
      metadata: {},
      embedding: [1, 0],
      sourceDocument: {
        id: DOC,
        fileName: `fixture.pdf`,
        knowledgeCollectionId: COL,
        documentClass: `pdf`,
      },
    },
    {
      id: C2,
      tenantId: TENANT,
      sourceDocumentId: DOC,
      chunkIndex: 1,
      content: `Fixture beta paragraph.`,
      metadata: {},
      embedding: [0.95, 0.05],
      sourceDocument: {
        id: DOC,
        fileName: `fixture.pdf`,
        knowledgeCollectionId: COL,
        documentClass: `pdf`,
      },
    },
  ]
}

async function seedFixtureGraph(repo: ReturnType<typeof createInMemoryKnowledgeGraphRepository>) {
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

describe(`G9 kaas pipeline smoke`, () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    const repo = createInMemoryKnowledgeGraphRepository()
    await seedFixtureGraph(repo)
    vi.mocked(getKnowledgeGraphRepository).mockReturnValue(repo)

    mockFindChunks.mockResolvedValue(fixtureChunks())
    mockTraceCreate.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: `trace-smoke-1`, ...data }),
    )
    mockFindDocs.mockResolvedValue([
      {
        id: DOC,
        sourceChunks: [{ id: C1 }, { id: C2 }],
      },
    ])
  })

  it(`hybrid query expands graph-linked chunks and persists plan trace`, async () => {
    const result = await runKaasQuery({
      tenantId: TENANT,
      userId: USER,
      knowledgeCollectionId: COL,
      query: `What is in the fixture corpus?`,
      retrievalMode: `hybrid`,
      topK: 4,
    })

    expect(result.traceId).toBe(`trace-smoke-1`)
    expect(result.retrievalMode).toBe(`hybrid`)
    expect(result.results.length).toBeGreaterThanOrEqual(1)
    expect(result.queryClassification).toBeDefined()
    expect(result.resolvedProfileId).toBeTruthy()

    const traceCall = mockTraceCreate.mock.calls[0]?.[0] as {
      data: {
        planJson: {
          hybrid?: { activatedChunkNodeIds?: string[] }
          chunkAttributions?: unknown[]
        }
      }
    }
    expect(traceCall.data.planJson.hybrid?.activatedChunkNodeIds).toEqual(
      expect.arrayContaining([C1, C2]),
    )
    expect(traceCall.data.planJson.chunkAttributions?.length).toBe(
      result.results.length,
    )
  })

  it(`reconstruct replays processors against fixture documents`, async () => {
    const reconstruct = await reconstructTenantGraph({
      tenantId: TENANT,
      userId: USER,
      knowledgeCollectionId: COL,
      force: true,
    })

    expect(reconstruct.documentsProcessed).toBe(1)
    expect(reconstruct.pipelineRuns).toBe(1)
    expect(runIngestProcessorPipeline).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: TENANT,
        sourceDocumentId: DOC,
      }),
    )
    expect(reconstruct.verification.expected.sourceChunkCount).toBe(2)
  })
})
