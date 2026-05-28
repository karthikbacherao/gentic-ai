import { afterEach, describe, expect, it, vi } from 'vitest'
import { isUrlAllowedByRobots } from '@/lib/ingestion/robots-policy'

describe(`robots-policy`, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it(`allows paths not covered by disallow rules`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          `User-agent: *\nDisallow: /private/\nDisallow: /admin`,
      }),
    )

    const allowed = await isUrlAllowedByRobots(`https://example.com/about`)
    expect(allowed).toBe(true)
  })

  it(`blocks paths matching disallow prefix`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () => `User-agent: GenticBot\nDisallow: /private`,
      }),
    )

    const allowed = await isUrlAllowedByRobots(`https://example.com/private/page`)
    expect(allowed).toBe(false)
  })

  it(`allows when robots.txt is missing`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: false,
      }),
    )

    const allowed = await isUrlAllowedByRobots(`https://example.com/`)
    expect(allowed).toBe(true)
  })
})
