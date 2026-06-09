import { describe, expect, it } from 'vitest'
import { runKaasQuerySchema } from '@/lib/kaas/kaas-query-schema'

describe(`kaas-query-schema`, () => {
  it(`accepts valid query payload`, () => {
    const parsed = runKaasQuerySchema.parse({
      tenantId: `t1`,
      userId: `u1`,
      query: `leave policy for contractors`,
      topK: 5,
    })
    expect(parsed.topK).toBe(5)
    expect(parsed.retrievalMode).toBe(`hybrid`)
  })

  it(`accepts vector-only mode and activation overrides`, () => {
    const parsed = runKaasQuerySchema.parse({
      tenantId: `t1`,
      userId: `u1`,
      query: `policy`,
      retrievalMode: `vector`,
      activation: { triggerDepth: 1, nearestRegions: 0 },
    })
    expect(parsed.retrievalMode).toBe(`vector`)
    expect(parsed.activation?.triggerDepth).toBe(1)
  })

  it(`accepts G5 context and agentId`, () => {
    const parsed = runKaasQuerySchema.parse({
      tenantId: `t1`,
      userId: `u1`,
      query: `billing refund policy`,
      role: `support`,
      agentId: `agent-1`,
      context: { domain: `billing`, risk_class: `low` },
    })
    expect(parsed.agentId).toBe(`agent-1`)
    expect(parsed.context?.domain).toBe(`billing`)
  })

  it(`rejects empty query`, () => {
    expect(() =>
      runKaasQuerySchema.parse({
        tenantId: `t1`,
        userId: `u1`,
        query: ``,
      }),
    ).toThrow()
  })

  it(`accepts initial_prompt_context without query text`, () => {
    const parsed = runKaasQuerySchema.parse({
      queryMode: `initial_prompt_context`,
      tenantId: `t1`,
      userId: `u1`,
      agentId: `agent-1`,
      maxTokens: 2000,
      maxRegions: 8,
    })
    expect(parsed.queryMode).toBe(`initial_prompt_context`)
    expect(parsed.maxTokens).toBe(2000)
  })

  it(`requires regionId for regional_summary`, () => {
    expect(() =>
      runKaasQuerySchema.parse({
        queryMode: `regional_summary`,
        tenantId: `t1`,
        userId: `u1`,
      }),
    ).toThrow()
  })

  it(`accepts regional_summary with regionId`, () => {
    const parsed = runKaasQuerySchema.parse({
      queryMode: `regional_summary`,
      tenantId: `t1`,
      userId: `u1`,
      regionId: `region-policy`,
    })
    expect(parsed.queryMode).toBe(`regional_summary`)
    expect(parsed.regionId).toBe(`region-policy`)
  })
})
