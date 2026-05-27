import type { z } from 'zod'
import { crawlModeSchema } from '@/lib/ingestion/source-binding-schema'

export type CrawlMode = z.infer<typeof crawlModeSchema>

/** Phase 1 crawl caps per build plan decision #5. */
export const CRAWL_MODE_MAX_PAGES: Record<CrawlMode, number | null> = {
  BASIC: 25,
  SITEMAP: 500,
  FULL_SITE: null,
}

export function resolveMaxPages(
  crawlMode: CrawlMode | undefined,
  explicitMaxPages?: number | null
): number | null {
  if (explicitMaxPages != null) {
    return explicitMaxPages
  }
  if (!crawlMode) {
    return CRAWL_MODE_MAX_PAGES.BASIC
  }
  return CRAWL_MODE_MAX_PAGES[crawlMode]
}
