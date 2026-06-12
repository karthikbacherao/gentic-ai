import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
  parentJob: {
    id: "crawl-job-1",
    tenantId: "tenant-i",
    userId: "user-i",
    jobType: "INGEST_SITE_CRAWL",
    correlationId: "corr-1",
    payload: { knowledgeCollectionId: "col-1" },
    status: "PENDING",
  },
  checkpoint: {
    parentJobId: "crawl-job-1",
    sourceBindingId: null,
    siteRootUrl: "https://example.com",
    crawlMode: "SITEMAP",
    maxPages: 500,
    discoveredUrls: [],
    pagesQueued: 0,
    status: "discovering",
  },
  childJobs: [] as Array<{ id: string }>,
}))

const mocks = vi.hoisted(() => ({
  discoverPageUrls: vi.fn(),
  createIngestJob: vi.fn(),
  startPageIngestWorkflowForJob: vi.fn(),
}))

vi.mock("@/lib/ingestion/page-discovery", () => ({
  discoverPageUrls: mocks.discoverPageUrls,
}))

vi.mock("@/lib/ingestion/ingest-job-repository", () => ({
  buildCrawlIngestIdempotencyKey: vi.fn(),
  buildPageIngestIdempotencyKey: vi.fn((tenantId: string, canonicalUrl: string) =>
    `ingest:page:${tenantId}:${canonicalUrl}`),
  createIngestJob: mocks.createIngestJob,
}))

vi.mock("@/lib/wm/ingest-wm-orchestration", () => ({
  startPageIngestWorkflowForJob: mocks.startPageIngestWorkflowForJob,
}))

vi.mock("@/lib/wm/knowledge-workflow-manager-client", () => ({
  startKnowledgeWorkflowInstance: vi.fn(),
  registerKnowledgeWorkflowDefinitions: vi.fn(async () => ({
    configured: true,
    registered: [],
  })),
  ensureDefaultKnowledgeWmDefinitions: vi.fn(async () => ({
    configured: true,
    registered: [{ key: "knowledge.ingest.page", ok: true }],
  })),
}))

vi.mock("@/lib/wm/site-crawl-wm-reconcile", () => ({
  reconcileSiteCrawlWmAfterFanOut: vi.fn().mockResolvedValue({ reconciled: false }),
}))

vi.mock("@/lib/db", () => ({
  db: {
    askbIngestJob: {
      findFirst: vi.fn(async ({ where, include }: any) => {
        if (where?.id !== state.parentJob.id || where?.tenantId !== state.parentJob.tenantId) {
          return null
        }
        if (include?.childJobs || include?.crawlCheckpoint) {
          return {
            ...state.parentJob,
            childJobs: state.childJobs,
            crawlCheckpoint: state.checkpoint,
          }
        }
        return state.parentJob
      }),
      update: vi.fn(async ({ data }: any) => {
        state.parentJob = { ...state.parentJob, ...data }
        return state.parentJob
      }),
    },
    askbIngestCrawlCheckpoint: {
      upsert: vi.fn(async ({ create, update }: any) => {
        state.checkpoint = {
          ...state.checkpoint,
          ...(state.checkpoint.parentJobId ? update : create),
          parentJobId: state.parentJob.id,
        }
        return state.checkpoint
      }),
      findUnique: vi.fn(async ({ where }: any) =>
        where?.parentJobId === state.checkpoint.parentJobId ? state.checkpoint : null),
      update: vi.fn(async ({ data }: any) => {
        state.checkpoint = { ...state.checkpoint, ...data }
        return state.checkpoint
      }),
    },
  },
}))

import {
  advanceSiteCrawlPipelineForJob,
  discoverPagesForCrawlJob,
  fanOutPageIngestJobs,
  getCrawlStatus,
  startSiteCrawl,
} from "@/lib/ingestion/crawl-service"

describe("integration: knowledge ingestion crawl", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.parentJob = {
      id: "crawl-job-1",
      tenantId: "tenant-i",
      userId: "user-i",
      jobType: "INGEST_SITE_CRAWL",
      correlationId: "corr-1",
      payload: { knowledgeCollectionId: "col-1" },
      status: "PENDING",
    }
    state.checkpoint = {
      parentJobId: "crawl-job-1",
      sourceBindingId: null,
      siteRootUrl: "https://example.com",
      crawlMode: "SITEMAP",
      maxPages: 500,
      discoveredUrls: [],
      pagesQueued: 0,
      status: "discovering",
    }
    state.childJobs = []

    mocks.discoverPageUrls.mockResolvedValue([
      { url: "https://example.com", canonicalUrl: "https://example.com/" },
      {
        url: "https://example.com/pricing",
        canonicalUrl: "https://example.com/pricing",
      },
    ])

    let seq = 0
    mocks.createIngestJob.mockImplementation(async () => {
      seq += 1
      const job = { id: `page-job-${seq}` }
      state.childJobs.push(job)
      return { job, created: true }
    })

    mocks.startPageIngestWorkflowForJob.mockResolvedValue({
      started: true,
      wmConfigured: true,
    })
  })

  it("discovers URLs then fans out page jobs", async () => {
    const discovered = await discoverPagesForCrawlJob({
      tenantId: "tenant-i",
      parentJobId: "crawl-job-1",
    })

    expect(discovered.discoveredCount).toBe(2)
    expect(state.checkpoint.status).toBe("discovered")
    expect((state.parentJob.payload as Record<string, unknown>).discoveredCount).toBe(2)

    const fanout = await fanOutPageIngestJobs({
      tenantId: "tenant-i",
      parentJobId: "crawl-job-1",
    })

    expect(fanout.pagesQueued).toBe(2)
    expect(state.checkpoint.pagesQueued).toBe(2)
    expect(state.checkpoint.status).toBe("ingesting")
    expect(state.parentJob.status).toBe("RUNNING")

    const status = await getCrawlStatus({
      tenantId: "tenant-i",
      parentJobId: "crawl-job-1",
    })

    expect(status.childJobs).toHaveLength(2)
    expect(status.crawlCheckpoint.discoveredUrls[0]?.status).toBe("queued")
  })

  it("startSiteCrawl creates parent job and discovering checkpoint", async () => {
    mocks.createIngestJob.mockResolvedValueOnce({
      created: true,
      job: {
        id: "crawl-job-1",
        tenantId: "tenant-i",
        userId: "user-i",
        jobType: "INGEST_SITE_CRAWL",
        correlationId: "corr-1",
        payload: { stage: "crawl_created" },
      },
    })

    const started = await startSiteCrawl({
      tenantId: "tenant-i",
      userId: "user-i",
      siteRootUrl: "https://example.com",
      crawlMode: "SITEMAP",
      startWm: false,
    })

    expect(started.created).toBe(true)
    expect(started.job.jobType).toBe("INGEST_SITE_CRAWL")
    expect(started.checkpoint.status).toBe("discovering")
    expect(started.wmInstanceId).toBeUndefined()
    expect(mocks.createIngestJob).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-i",
        userId: "user-i",
        jobType: "INGEST_SITE_CRAWL",
      }),
    )
  })

  it("advanceSiteCrawlPipelineForJob runs discover then fan_out", async () => {
    const advanced = await advanceSiteCrawlPipelineForJob({
      tenantId: "tenant-i",
      parentJobId: "crawl-job-1",
    })

    expect(advanced.ranDiscover).toBe(true)
    expect(advanced.ranFanOut).toBe(true)
    expect(advanced.discoveredCount).toBe(2)
    expect(advanced.pagesQueued).toBe(2)
    expect(advanced.stage).toBe("ingesting_pages")
    expect(state.parentJob.status).toBe("RUNNING")
  })

  it("advanceSiteCrawlPipelineForJob is idempotent after fan_out", async () => {
    state.checkpoint.status = "ingesting"
    state.checkpoint.pagesQueued = 2
    state.checkpoint.discoveredUrls = [
      { url: "https://example.com", canonicalUrl: "https://example.com/", status: "queued" },
    ]

    const advanced = await advanceSiteCrawlPipelineForJob({
      tenantId: "tenant-i",
      parentJobId: "crawl-job-1",
    })

    expect(advanced.ranDiscover).toBe(false)
    expect(advanced.ranFanOut).toBe(false)
    expect(advanced.stage).toBe("ingesting_pages")
    expect(mocks.discoverPageUrls).not.toHaveBeenCalled()
    expect(mocks.createIngestJob).not.toHaveBeenCalled()
  })
})
