import { describe, expect, it, vi, beforeEach } from 'vitest'
import {
  isKnowledgeWmAgent,
  runKnowledgeWmStep,
} from '@/lib/wm/ingest-wm-step-service'
import { WM_KNOWLEDGE_INGEST_AGENT_ID } from '@repo/lib/gentic/wm'

vi.mock(`@/lib/ingestion/ingest-extract-service`, () => ({
  runIngestExtract: vi.fn().mockResolvedValue({
    extraction: { id: `ext-1` },
    reused: false,
  }),
}))
vi.mock(`@/lib/ingestion/ingest-transform-service`, () => ({
  runIngestTransform: vi.fn(),
}))
vi.mock(`@/lib/ingestion/ingest-load-service`, () => ({
  runIngestLoad: vi.fn(),
}))
vi.mock(`@/lib/ingestion/ingest-handoff-service`, () => ({
  runIngestHandoff: vi.fn(),
}))
vi.mock(`@/lib/ingestion/ingest-processor-service`, () => ({
  runIngestProcessor: vi.fn(),
}))
vi.mock(`@/lib/db`, () => ({
  db: {
    askbIngestJob: {
      findFirst: vi.fn().mockResolvedValue({
        id: `job-1`,
        payload: {},
        startedAt: null,
      }),
      update: vi.fn().mockResolvedValue({}),
    },
  },
}))

describe(`ingest-wm-step-service`, () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it(`detects knowledge WM agent id`, () => {
    expect(isKnowledgeWmAgent(WM_KNOWLEDGE_INGEST_AGENT_ID)).toBe(true)
    expect(isKnowledgeWmAgent(`other`)).toBe(false)
  })

  it(`runs extract step for knowledge.ingest.file`, async () => {
    const result = await runKnowledgeWmStep({
      tenantId: `t1`,
      userId: `u1`,
      definitionKey: `knowledge.ingest.file`,
      stepId: `extract`,
      instanceId: `inst-1`,
      inputPayloadJson: {
        tenantId: `t1`,
        userId: `u1`,
        ingestJobId: `job-1`,
      },
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.stepId).toBe(`extract`)
    }
  })
})
