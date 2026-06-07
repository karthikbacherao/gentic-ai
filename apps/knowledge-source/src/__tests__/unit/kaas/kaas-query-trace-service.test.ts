import { afterEach, describe, expect, it } from 'vitest'
import { isKnowledgeQueryTracePersistEnabled } from '@/lib/kaas/kaas-query-trace-service'

describe(`kaas-query-trace-service`, () => {
  const env = { ...process.env }

  afterEach(() => {
    process.env = { ...env }
  })

  it(`persists traces by default`, () => {
    delete process.env.KNOWLEDGE_QUERY_TRACE_PERSIST
    expect(isKnowledgeQueryTracePersistEnabled()).toBe(true)
  })

  it(`skips trace persist when disabled`, () => {
    process.env.KNOWLEDGE_QUERY_TRACE_PERSIST = `false`
    expect(isKnowledgeQueryTracePersistEnabled()).toBe(false)
  })
})
