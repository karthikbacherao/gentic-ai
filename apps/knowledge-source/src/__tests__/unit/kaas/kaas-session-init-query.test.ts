/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module kaas/kaas-session-init-query.test
 */

import { describe, expect, it, vi, beforeEach } from 'vitest'
import {
  createInMemoryKnowledgeGraphRepository,
  mintKnowledgeNode,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'

const TENANT = `tenant-kaas-init`
const USER = `u1`
const SPACE = `knowledge:org`

const redisStore = new Map<string, string>()

vi.mock(`ioredis`, () => ({
  default: class MockRedis {
    async get(key: string) {
      return redisStore.get(key) ?? null
    }
    async set(key: string, value: string) {
      redisStore.set(key, value)
      return `OK`
    }
    disconnect() {
      redisStore.clear()
    }
  },
}))

vi.mock(`@/lib/db`, () => ({
  db: {
    askbSourceDocument: {
      findFirst: vi.fn().mockResolvedValue({ userId: `u1` }),
    },
  },
}))

vi.mock(`@/lib/kaas/kaas-query-authz-service`, () => ({
  resolveKnowledgeQueryAuthz: vi.fn().mockResolvedValue({
    allowed: true,
    denials: [],
    scope: {
      tenantId: `tenant-kaas-init`,
      userId: `u1`,
      role: `admin`,
      knowledgeCollectionIds: `all`,
      allowedDocumentClasses: `all`,
    },
  }),
}))

vi.mock(`@/lib/kg/kg-repository`, () => ({
  getKnowledgeGraphRepository: vi.fn(),
  resetKnowledgeGraphRepositoryForTests: vi.fn(),
}))

import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import {
  runKaasSessionInitQuery,
  resetKaasSessionInitCacheForTests,
} from '@/lib/kaas/kaas-session-init-query-service'

describe(`kaas session-init query`, () => {
  const repo = createInMemoryKnowledgeGraphRepository()

  beforeEach(async () => {
    process.env.REDIS_URL = `redis://127.0.0.1:6379`
    redisStore.clear()
    resetKaasSessionInitCacheForTests()
    vi.mocked(getKnowledgeGraphRepository).mockReturnValue(repo)
    await repo.clearTenantGraph(TENANT)
    await repo.upsertNode(
      mintKnowledgeNode(TENANT, {
        id: stableKnowledgeId(TENANT, `community_summary`, `region-1`),
        userId: USER,
        spaceName: SPACE,
        nodeType: `community_summary`,
        content: { summary: `Business overview for tenant.` },
        regionId: `region-1`,
        knowledgeCollectionId: `col-1`,
        tags: [`region:summary`],
        source: { type: `region_summary`, provenance: [] },
      }),
    )
  })

  it(`returns initial_prompt_context regions with planJson`, async () => {
    const result = await runKaasSessionInitQuery({
      queryMode: `initial_prompt_context`,
      tenantId: TENANT,
      userId: USER,
      maxTokens: 2000,
      maxRegions: 5,
    })

    expect(result.queryMode).toBe(`initial_prompt_context`)
    if (result.queryMode === `initial_prompt_context`) {
      expect(result.regions.length).toBeGreaterThan(0)
      expect(result.planJson.summariesSelected).toBeGreaterThan(0)
    }
    expect(result.cacheHit).toBe(false)
  })

  it(`serves cached response on second call`, async () => {
    const first = await runKaasSessionInitQuery({
      queryMode: `initial_prompt_context`,
      tenantId: TENANT,
      userId: USER,
    })
    const second = await runKaasSessionInitQuery({
      queryMode: `initial_prompt_context`,
      tenantId: TENANT,
      userId: USER,
    })
    expect(first.cacheHit).toBe(false)
    expect(second.cacheHit).toBe(true)
  })
})
