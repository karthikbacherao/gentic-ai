import { describe, expect, it } from 'vitest'
import { buildFileIngestIdempotencyKey } from '@/lib/ingestion/ingest-job-repository'

describe('ingest-job-repository helpers', () => {
  it('builds stable file ingest idempotency keys', () => {
    const key = buildFileIngestIdempotencyKey('tenant-a', 'deadbeef')
    expect(key).toBe('ingest:file:tenant-a:deadbeef')
  })
})
