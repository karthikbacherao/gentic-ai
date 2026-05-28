import { describe, expect, it } from 'vitest'
import { buildKnowledgeQueryPlan } from '@/lib/retrieval/query-plan-service'

describe(`query-plan-service`, () => {
  it(`builds plan with classification and merge chain`, () => {
    const plan = buildKnowledgeQueryPlan({
      tenantId: `tenant-1`,
      query: `How do I troubleshoot VPN errors?`,
      role: `support`,
    })

    expect(plan.queryClassification.primaryIntent).toBe(`troubleshoot`)
    expect(plan.profileMergeChain.length).toBeGreaterThan(1)
    expect(plan.resolvedProfileId).toBeTruthy()
    expect(plan.schemaVersion).toContain(`kg`)
  })
})
