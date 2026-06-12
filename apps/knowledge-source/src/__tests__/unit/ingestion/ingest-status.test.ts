import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  job: null as Record<string, unknown> | null,
}))

vi.mock('@/lib/db', () => ({
  db: {
    askbIngestJob: {
      findFirst: vi.fn(async () => mocks.job),
    },
  },
}))

import { getIngestWorkflowStatus } from '@/lib/ingestion/ingest-status'

describe('getIngestWorkflowStatus', () => {
  beforeEach(() => {
    mocks.job = {
      id: 'crawl-1',
      jobType: 'INGEST_SITE_CRAWL',
      status: 'RUNNING',
      parentJobId: null,
      payload: { stage: 'ingesting_pages', pagesQueued: 2, pagesCompleted: 1 },
      errorMessage: null,
      startedAt: new Date('2026-06-01T00:00:00.000Z'),
      completedAt: null,
      createdAt: new Date('2026-06-01T00:00:00.000Z'),
      crawlCheckpoint: {
        siteRootUrl: 'https://example.com',
        status: 'ingesting',
        pagesQueued: 2,
        pagesCompleted: 1,
        discoveredUrls: [
          { url: 'https://example.com/a', canonicalUrl: 'https://example.com/a', status: 'completed' },
          { url: 'https://example.com/b', canonicalUrl: 'https://example.com/b', status: 'queued' },
        ],
      },
      childJobs: [
        {
          id: 'page-1',
          jobType: 'INGEST_PAGE',
          status: 'COMPLETED',
          payload: { pageUrl: 'https://example.com/a' },
          errorMessage: null,
          createdAt: new Date('2026-06-01T00:01:00.000Z'),
          completedAt: new Date('2026-06-01T00:02:00.000Z'),
        },
        {
          id: 'page-2',
          jobType: 'INGEST_PAGE',
          status: 'RUNNING',
          payload: { pageUrl: 'https://example.com/b' },
          errorMessage: null,
          createdAt: new Date('2026-06-01T00:01:30.000Z'),
          completedAt: null,
        },
      ],
    }
  })

  it('returns parent crawl status, child breakdown, and overall progress', async () => {
    const status = await getIngestWorkflowStatus({
      tenantId: 'tenant-1',
      jobId: 'crawl-1',
    })

    expect(status).not.toBeNull()
    expect(status?.jobType).toBe('INGEST_SITE_CRAWL')
    expect(status?.children.total).toBe(2)
    expect(status?.children.byStatus.COMPLETED).toBe(1)
    expect(status?.children.byStatus.RUNNING).toBe(1)
    expect(status?.crawl?.pagesQueued).toBe(2)
    expect(status?.crawl?.pagesCompleted).toBe(1)
    expect(status?.progressPercent).toBeGreaterThan(0)
    expect(status?.progressPercent).toBeLessThan(100)
    expect(status?.progressLabel).toContain('1/2')
  })

  it('reports 100% when site crawl is complete', async () => {
    mocks.job = {
      ...(mocks.job as Record<string, unknown>),
      status: 'COMPLETED',
      payload: { stage: 'crawl_complete' },
      crawlCheckpoint: {
        ...(mocks.job as { crawlCheckpoint: Record<string, unknown> }).crawlCheckpoint,
        status: 'complete',
        pagesQueued: 2,
        pagesCompleted: 2,
      },
    }

    const status = await getIngestWorkflowStatus({
      tenantId: 'tenant-1',
      jobId: 'crawl-1',
    })

    expect(status?.progressPercent).toBe(100)
    expect(status?.progressLabel).toBe('Complete')
    expect(status?.effectiveStatus).toBe('COMPLETED')
  })

  it('maps handed_off page jobs to COMPLETED effective status', async () => {
    mocks.job = {
      id: 'page-1',
      jobType: 'INGEST_PAGE',
      status: 'RUNNING',
      parentJobId: 'crawl-1',
      payload: { stage: 'handed_off', sourceDocumentId: 'doc-1' },
      errorMessage: null,
      startedAt: new Date('2026-06-01T00:00:00.000Z'),
      completedAt: new Date('2026-06-01T00:05:00.000Z'),
      createdAt: new Date('2026-06-01T00:00:00.000Z'),
      crawlCheckpoint: null,
      childJobs: [],
    }

    const status = await getIngestWorkflowStatus({
      tenantId: 'tenant-1',
      jobId: 'page-1',
    })

    expect(status?.status).toBe('RUNNING')
    expect(status?.effectiveStatus).toBe('COMPLETED')
  })
})
