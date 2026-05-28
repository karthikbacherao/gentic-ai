import { describe, expect, it } from 'vitest'
import {
  buildCrawlIngestIdempotencyKey,
  buildPageIngestIdempotencyKey,
} from '@/lib/ingestion/ingest-job-repository'

describe(`ingest-job-repository idempotency keys`, () => {
  it(`builds stable page and crawl keys`, () => {
    expect(buildPageIngestIdempotencyKey(`t1`, `https://example.com/a`)).toBe(
      `ingest:page:t1:https://example.com/a`,
    )
    expect(
      buildCrawlIngestIdempotencyKey(`t1`, `https://example.com`, `BASIC`),
    ).toBe(`ingest:crawl:t1:https://example.com:BASIC`)
  })
})
