import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  computeLagSeconds,
  resolveDegradedLagSeconds,
} from '@/lib/kaas/kaas-publication-service'

describe(`kaas-publication-service`, () => {
  afterEach(() => {
    delete process.env.KNOWLEDGE_KAAS_DEGRADED_LAG_SECONDS
    vi.useRealTimers()
  })

  it(`computes lag in seconds`, () => {
    const now = new Date(`2026-05-27T12:00:00.000Z`)
    const processed = new Date(`2026-05-27T11:59:15.000Z`)
    expect(computeLagSeconds(processed, now)).toBe(45)
  })

  it(`returns null lag when no processed timestamp`, () => {
    expect(computeLagSeconds(null, new Date())).toBeNull()
  })

  it(`uses default degraded lag threshold when env is invalid`, () => {
    process.env.KNOWLEDGE_KAAS_DEGRADED_LAG_SECONDS = `oops`
    expect(resolveDegradedLagSeconds()).toBe(21600)
  })
})
