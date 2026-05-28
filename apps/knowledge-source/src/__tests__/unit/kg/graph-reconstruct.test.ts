import { describe, expect, it, beforeEach, vi } from 'vitest'

const mockFindMany = vi.fn()

vi.mock(`@/lib/db`, () => ({
  db: {
    askbSourceDocument: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}))

vi.mock(`@/lib/kg/kg-repository`, () => ({
  getKnowledgeGraphRepository: vi.fn(),
  resetKnowledgeGraphRepositoryForTests: vi.fn(),
}))

vi.mock(`@/lib/ingestion/ingest-processor-service`, () => ({
  runIngestProcessorPipeline: vi.fn().mockResolvedValue({ runs: [] }),
}))

import { createInMemoryKnowledgeGraphRepository } from '@repo/lib/gentic/kg'
import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import { reconstructTenantGraph } from '@/lib/kg/graph-reconstruct-service'
import { runIngestProcessorPipeline } from '@/lib/ingestion/ingest-processor-service'

describe(`graph-reconstruct-service`, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFindMany.mockResolvedValue([
      {
        id: `doc-1`,
        sourceChunks: [{ id: `chunk-1` }, { id: `chunk-2` }],
      },
    ])
  })

  it(`rebuilds documents and verifies graph counts`, async () => {
    const repo = createInMemoryKnowledgeGraphRepository()
    vi.mocked(getKnowledgeGraphRepository).mockReturnValue(repo)

    const result = await reconstructTenantGraph({
      tenantId: `tenant-1`,
      userId: `u1`,
      force: true,
    })

    expect(result.documentsProcessed).toBe(1)
    expect(result.pipelineRuns).toBe(1)
    expect(runIngestProcessorPipeline).toHaveBeenCalledTimes(1)
    expect(result.verification.expected.sourceChunkCount).toBe(2)
    expect(result.verification.passed).toBe(false)
  })
})
