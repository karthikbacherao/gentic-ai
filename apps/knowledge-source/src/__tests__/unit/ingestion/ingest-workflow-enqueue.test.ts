import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  POST_HANDOFF_WORKFLOW_KEYS,
  enqueuePostHandoffWorkflows,
} from '@/lib/ingestion/ingest-workflow-enqueue'

describe(`ingest-workflow-enqueue`, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.KNOWLEDGE_INGEST_WM_BASE_URL
  })

  it(`returns not configured when WM base url is missing`, async () => {
    const result = await enqueuePostHandoffWorkflows({
      tenantId: `t1`,
      userId: `u1`,
      sourceDocumentId: `doc1`,
      ingestArtifactId: `art1`,
      ingestTransformId: `tr1`,
      documentClass: `pdf`,
    })

    expect(result.configured).toBe(false)
    expect(result.enqueued).toEqual([])
  })

  it(`attempts enqueue for all post-handoff workflow keys`, async () => {
    process.env.KNOWLEDGE_INGEST_WM_BASE_URL = `http://wm.test`
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ instance: { id: `inst-1` } }),
    })
    vi.stubGlobal(`fetch`, fetchMock)

    const result = await enqueuePostHandoffWorkflows({
      tenantId: `t1`,
      userId: `u1`,
      sourceDocumentId: `doc1`,
      ingestArtifactId: `art1`,
      ingestTransformId: `tr1`,
      documentClass: `pdf`,
    })

    expect(result.configured).toBe(true)
    expect(result.enqueued).toHaveLength(POST_HANDOFF_WORKFLOW_KEYS.length)
    expect(fetchMock).toHaveBeenCalledTimes(POST_HANDOFF_WORKFLOW_KEYS.length)
  })
})
