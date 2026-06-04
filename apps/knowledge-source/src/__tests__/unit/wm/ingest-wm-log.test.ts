import { describe, expect, it } from 'vitest'
import { formatErrorChain, wmStepDispatchContext } from '@/lib/wm/ingest-wm-log'

describe('ingest-wm-log', () => {
  it('formats Error.cause chains for Undici-style failures', () => {
    const inner = new Error('ECONNRESET')
    const outer = new Error('fetch failed', { cause: inner })
    expect(formatErrorChain(outer)).toBe('fetch failed <- ECONNRESET')
  })

  it('builds dispatch context from WM payload', () => {
    const ctx = wmStepDispatchContext({
      tenantId: 't1',
      userId: 'u1',
      definitionKey: 'knowledge.ingest.page',
      stepId: 'load',
      instanceId: 'inst-1',
      inputPayloadJson: {
        ingestJobId: 'job-1',
        ingestArtifactId: 'art-1',
      },
    })
    expect(ctx).toMatchObject({
      tenantId: 't1',
      ingestJobId: 'job-1',
      ingestArtifactId: 'art-1',
      instanceId: 'inst-1',
      stepId: 'load',
    })
  })
})
