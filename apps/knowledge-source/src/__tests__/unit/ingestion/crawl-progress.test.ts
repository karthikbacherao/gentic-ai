import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  pageJob: null as Record<string, unknown> | null,
  parentJob: null as Record<string, unknown> | null,
  checkpoint: null as Record<string, unknown> | null,
}))

vi.mock('@/lib/db', () => ({
  db: {
    askbIngestJob: {
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        if (where.jobType === `INGEST_PAGE`) return mocks.pageJob
        if (where.jobType === `INGEST_SITE_CRAWL`) return mocks.parentJob
        return null
      }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        if (mocks.parentJob) {
          mocks.parentJob = { ...mocks.parentJob, ...data }
        }
        return mocks.parentJob
      }),
    },
    askbIngestCrawlCheckpoint: {
      findUnique: vi.fn(async () => mocks.checkpoint),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        mocks.checkpoint = { ...mocks.checkpoint, ...data }
        return mocks.checkpoint
      }),
    },
  },
}))

import { recordCrawlPageJobCompletion } from '@/lib/ingestion/crawl-progress'

describe('recordCrawlPageJobCompletion', () => {
  beforeEach(() => {
    mocks.pageJob = {
      id: 'page-1',
      parentJobId: 'crawl-1',
      jobType: 'INGEST_PAGE',
    }
    mocks.parentJob = {
      id: 'crawl-1',
      jobType: 'INGEST_SITE_CRAWL',
      status: 'RUNNING',
      payload: { stage: 'ingesting_pages', pagesQueued: 2 },
    }
    mocks.checkpoint = {
      parentJobId: 'crawl-1',
      pagesQueued: 2,
      pagesCompleted: 0,
      status: 'ingesting',
      discoveredUrls: [
        { url: 'https://a', canonicalUrl: 'https://a', pageJobId: 'page-1', status: 'queued' },
        { url: 'https://b', canonicalUrl: 'https://b', pageJobId: 'page-2', status: 'queued' },
      ],
    }
  })

  it('increments pagesCompleted and keeps parent RUNNING until all pages finish', async () => {
    const first = await recordCrawlPageJobCompletion({
      tenantId: 'tenant-1',
      pageJobId: 'page-1',
    })

    expect(first).toMatchObject({ recorded: true, pagesCompleted: 1, pagesQueued: 2, parentCompleted: false })
    expect(mocks.parentJob?.status).toBe('RUNNING')
    expect(mocks.checkpoint?.pagesCompleted).toBe(1)

    mocks.pageJob = {
      id: 'page-2',
      parentJobId: 'crawl-1',
      jobType: 'INGEST_PAGE',
    }

    const second = await recordCrawlPageJobCompletion({
      tenantId: 'tenant-1',
      pageJobId: 'page-2',
    })

    expect(second).toMatchObject({ recorded: true, pagesCompleted: 2, parentCompleted: true })
    expect(mocks.parentJob?.status).toBe('COMPLETED')
    expect(mocks.checkpoint?.status).toBe('complete')
  })

  it('is idempotent for the same page job', async () => {
    await recordCrawlPageJobCompletion({ tenantId: 'tenant-1', pageJobId: 'page-1' })
    const again = await recordCrawlPageJobCompletion({ tenantId: 'tenant-1', pageJobId: 'page-1' })

    expect(again.recorded).toBe(false)
    expect(mocks.checkpoint?.pagesCompleted).toBe(1)
  })
})
