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
})
