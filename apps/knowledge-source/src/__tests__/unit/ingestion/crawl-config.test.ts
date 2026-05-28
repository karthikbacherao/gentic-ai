import { describe, expect, it } from 'vitest'
import {
  CRAWL_MODE_MAX_PAGES,
  resolveMaxPages,
} from '@/lib/ingestion/crawl-config'

describe(`crawl-config`, () => {
  it(`uses explicit maxPages when provided`, () => {
    expect(resolveMaxPages(`BASIC`, 5)).toBe(5)
  })

  it(`falls back to mode policy caps`, () => {
    expect(resolveMaxPages(`BASIC`)).toBe(CRAWL_MODE_MAX_PAGES.BASIC)
    expect(resolveMaxPages(`SITEMAP`)).toBe(CRAWL_MODE_MAX_PAGES.SITEMAP)
    expect(resolveMaxPages(`FULL_SITE`)).toBeNull()
  })
})
