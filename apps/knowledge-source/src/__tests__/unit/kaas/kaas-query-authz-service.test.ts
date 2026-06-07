import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock(`@/lib/db`, () => ({
  db: {
    user: { findUnique: vi.fn() },
    askbUserRole: { findFirst: vi.fn() },
    askbKnowledgeCollection: { findMany: vi.fn() },
  },
}))

import { db } from '@/lib/db'
import { resolveKnowledgeQueryAuthz } from '@/lib/kaas/kaas-query-authz-service'

describe(`kaas-query-authz-service`, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.KAAS_AUTHZ_DEV_ADMIN_USER_IDS
    delete process.env.KAAS_AUTHZ_DEV_BYPASS
    delete process.env.KAAS_AUTHZ_DEFAULT_ROLE
  })

  it(`grants admin all collections`, async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue({
      email: `admin@test.com`,
    } as never)
    vi.mocked(db.askbUserRole.findFirst).mockResolvedValue({
      role: `admin`,
    } as never)

    const authz = await resolveKnowledgeQueryAuthz({
      tenantId: `t1`,
      userId: `u1`,
      knowledgeCollectionId: `any-col`,
    })

    expect(authz.allowed).toBe(true)
    expect(authz.scope.knowledgeCollectionIds).toBe(`all`)
  })

  it(`scopes user to owned collections`, async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue({
      email: `user@test.com`,
    } as never)
    vi.mocked(db.askbUserRole.findFirst).mockResolvedValue({
      role: `user`,
    } as never)
    vi.mocked(db.askbKnowledgeCollection.findMany).mockResolvedValue([
      { id: `col-owned` },
    ] as never)

    const allowed = await resolveKnowledgeQueryAuthz({
      tenantId: `t1`,
      userId: `u1`,
      knowledgeCollectionId: `col-owned`,
    })
    expect(allowed.allowed).toBe(true)

    const denied = await resolveKnowledgeQueryAuthz({
      tenantId: `t1`,
      userId: `u1`,
      knowledgeCollectionId: `col-other`,
    })
    expect(denied.allowed).toBe(false)
  })

  it(`skips DB for dev admin user ids`, async () => {
    process.env.KAAS_AUTHZ_DEV_ADMIN_USER_IDS = `u-dev-admin`

    const authz = await resolveKnowledgeQueryAuthz({
      tenantId: `t1`,
      userId: `u-dev-admin`,
      knowledgeCollectionId: `any-col`,
    })

    expect(authz.allowed).toBe(true)
    expect(authz.scope.role).toBe(`admin`)
    expect(authz.scope.knowledgeCollectionIds).toBe(`all`)
    expect(db.user.findUnique).not.toHaveBeenCalled()
    expect(db.askbUserRole.findFirst).not.toHaveBeenCalled()
  })

  it(`skips DB when KAAS_AUTHZ_DEV_BYPASS is enabled`, async () => {
    process.env.KAAS_AUTHZ_DEV_BYPASS = `true`

    const authz = await resolveKnowledgeQueryAuthz({
      tenantId: `t1`,
      userId: `any-user`,
      knowledgeCollectionId: `any-col`,
    })

    expect(authz.allowed).toBe(true)
    expect(authz.scope.role).toBe(`admin`)
    expect(db.user.findUnique).not.toHaveBeenCalled()
  })
})
