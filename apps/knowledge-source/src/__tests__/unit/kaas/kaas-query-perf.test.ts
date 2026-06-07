import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createQueryPerfTrace,
  isQueryPerfLogEnabled,
} from '@/lib/kaas/kaas-query-perf'

describe(`kaas-query-perf`, () => {
  const env = { ...process.env }

  afterEach(() => {
    process.env = { ...env }
    vi.restoreAllMocks()
  })

  it(`is enabled by default`, () => {
    delete process.env.KNOWLEDGE_QUERY_PERF_LOG
    expect(isQueryPerfLogEnabled()).toBe(true)
  })

  it(`records stage timings`, () => {
    process.env.KNOWLEDGE_QUERY_PERF_LOG = `false`
    const perf = createQueryPerfTrace()
    perf.mark(`authz`)
    perf.mark(`query_embedding`)
    expect(perf.stages()).toHaveLength(2)
    expect(perf.stages()[0]?.stage).toBe(`authz`)
  })

  it(`flushes structured perf logs when enabled`, () => {
    process.env.KNOWLEDGE_QUERY_PERF_LOG = `true`
    const info = vi.spyOn(console, `info`).mockImplementation(() => {})
    const perf = createQueryPerfTrace()
    perf.mark(`vector_retrieval:ann`)
    perf.flush({ path: `runKaasQuery`, tenantId: `t1` })

    expect(info).toHaveBeenCalledOnce()
    const payload = String(info.mock.calls[0]?.[0])
    expect(payload).toContain(`[kaas-query-perf]`)
    expect(payload).toContain(`vector_retrieval:ann`)
    expect(payload).toContain(`t1`)
  })

  it(`uses a custom perf label when provided`, () => {
    process.env.KNOWLEDGE_QUERY_PERF_LOG = `true`
    const info = vi.spyOn(console, `info`).mockImplementation(() => {})
    const perf = createQueryPerfTrace({ label: `google-genai-perf` })
    perf.mark(`embed_api`)
    perf.flush({ path: `embedTextWithGoogleGenAI`, model: `gemini-embedding-2` })

    const payload = String(info.mock.calls[0]?.[0])
    expect(payload).toContain(`[google-genai-perf]`)
    expect(payload).toContain(`embed_api`)
  })
})
