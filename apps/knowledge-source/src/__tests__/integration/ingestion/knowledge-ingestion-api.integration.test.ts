import { describe, expect, it, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"

const mocks = vi.hoisted(() => ({
  storeUploadedFile: vi.fn(),
  startFileIngestWorkflowForJob: vi.fn(),
  autoAdvanceFileIngestForJob: vi.fn(),
  startSiteCrawl: vi.fn(),
  advanceSiteCrawlPipelineForJob: vi.fn(),
  scheduleSiteCrawlPipelineAdvance: vi.fn(),
  ensureDefaultKnowledgeWmDefinitions: vi.fn(async () => ({
    configured: true,
    registered: [],
  })),
}))

vi.mock("@/lib/ingestion/ingest-artifact-service", () => ({
  storeUploadedFile: mocks.storeUploadedFile,
}))

vi.mock("@/lib/wm/ingest-wm-orchestration", () => ({
  startFileIngestWorkflowForJob: mocks.startFileIngestWorkflowForJob,
  autoAdvanceFileIngestForJob: mocks.autoAdvanceFileIngestForJob,
  syncIngestJobFromWmInstance: vi.fn(),
  reconcileIngestHandoffForJob: vi.fn(),
}))

vi.mock("@/lib/ingestion/crawl-service", () => ({
  startSiteCrawl: mocks.startSiteCrawl,
  advanceSiteCrawlPipelineForJob: mocks.advanceSiteCrawlPipelineForJob,
  scheduleSiteCrawlPipelineAdvance: mocks.scheduleSiteCrawlPipelineAdvance,
}))

vi.mock("@/lib/wm/knowledge-workflow-manager-client", () => ({
  ensureDefaultKnowledgeWmDefinitions: mocks.ensureDefaultKnowledgeWmDefinitions,
}))

import { POST as uploadPost } from "@/app/api/ingest/uploads/route"
import { POST as workflowPost } from "@/app/api/ingest/jobs/[jobId]/workflow/route"
import { POST as crawlPost } from "@/app/api/ingest/crawl/route"
import { POST as crawlAdvancePost } from "@/app/api/ingest/crawl/[jobId]/advance/route"

describe("integration: knowledge ingestion api routes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("POST /api/ingest/uploads stores file and returns ingest job + artifact", async () => {
    mocks.storeUploadedFile.mockResolvedValue({
      artifact: { id: "artifact-1" },
      sourceBinding: { id: "binding-1" },
      ingestJob: { id: "file-job-1", jobType: "INGEST_FILE", payload: { stage: "queued" } },
      contentRef: "ref-1",
      contentHash: "hash-1",
      version: 1,
      supersedesId: null,
    })

    const form = new FormData()
    form.append("file", new File(["hello"], "hello.txt", { type: "text/plain" }))
    form.append("tenantId", "tenant-api")
    form.append("userId", "user-api")
    form.append("collectionKey", "uploads")
    form.append("collectionName", "Uploads")

    const request = new NextRequest("http://localhost/api/ingest/uploads", {
      method: "POST",
      body: form,
    })

    const response = await uploadPost(request)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.success).toBe(true)
    expect(json.ingestJob.id).toBe("file-job-1")
    expect(json.artifact.id).toBe("artifact-1")
    expect(json.ingestJob.jobType).toBe("INGEST_FILE")
    expect(mocks.storeUploadedFile).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-api",
        userId: "user-api",
        fileName: "hello.txt",
      }),
    )
  })

  it("POST /api/ingest/jobs/:jobId/workflow starts WM and returns autoAdvance summary", async () => {
    mocks.startFileIngestWorkflowForJob.mockResolvedValue({
      started: true,
      wmConfigured: true,
      wmInstanceId: "wm-file-1",
      job: {
        id: "file-job-1",
        status: "RUNNING",
        payload: { stage: "wm_started", wmInstanceId: "wm-file-1" },
      },
    })
    mocks.autoAdvanceFileIngestForJob.mockResolvedValue({
      stage: "handed_off",
      ranLoad: true,
      ranHandoff: true,
      chunkCount: 2,
      sourceDocumentId: "src-doc-1",
    })

    const request = new NextRequest(
      "http://localhost/api/ingest/jobs/file-job-1/workflow?tenantId=tenant-api",
      { method: "POST" },
    )

    const response = await workflowPost(request, {
      params: Promise.resolve({ jobId: "file-job-1" }),
    })
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.started).toBe(true)
    expect(json.wmInstanceId).toBe("wm-file-1")
    expect(json.job.status).toBe("RUNNING")
    expect(json.autoAdvance).toMatchObject({
      stage: "handed_off",
      ranLoad: true,
      ranHandoff: true,
    })
    expect(mocks.startFileIngestWorkflowForJob).toHaveBeenCalledWith({
      tenantId: "tenant-api",
      jobId: "file-job-1",
    })
    expect(mocks.autoAdvanceFileIngestForJob).toHaveBeenCalledWith({
      tenantId: "tenant-api",
      jobId: "file-job-1",
    })
  })

  it("POST /api/ingest/crawl returns parent checkpoint + immediate auto-advance summary", async () => {
    mocks.startSiteCrawl.mockResolvedValue({
      job: { id: "crawl-job-1", jobType: "INGEST_SITE_CRAWL" },
      checkpoint: { parentJobId: "crawl-job-1", status: "discovering" },
      created: true,
      wmInstanceId: "wm-crawl-1",
    })
    mocks.advanceSiteCrawlPipelineForJob.mockResolvedValue({
      stage: "ingesting_pages",
      discoveredCount: 2,
      pagesQueued: 2,
      ranDiscover: true,
      ranFanOut: true,
    })

    const request = new NextRequest("http://localhost/api/ingest/crawl", {
      method: "POST",
      body: JSON.stringify({
        tenantId: "tenant-api",
        userId: "user-api",
        siteRootUrl: "https://example.com",
        crawlMode: "SITEMAP",
        startWm: true,
      }),
      headers: { "content-type": "application/json" },
    })

    const response = await crawlPost(request)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.success).toBe(true)
    expect(json.job.id).toBe("crawl-job-1")
    expect(json.checkpoint.status).toBe("discovering")
    expect(json.advance).toMatchObject({
      stage: "ingesting_pages",
      discoveredCount: 2,
      pagesQueued: 2,
    })
    expect(mocks.ensureDefaultKnowledgeWmDefinitions).toHaveBeenCalled()
    expect(mocks.scheduleSiteCrawlPipelineAdvance).not.toHaveBeenCalled()
  })

  it("POST /api/ingest/crawl with autoAdvance false schedules background pipeline", async () => {
    mocks.startSiteCrawl.mockResolvedValue({
      job: { id: "crawl-job-2", jobType: "INGEST_SITE_CRAWL" },
      checkpoint: { parentJobId: "crawl-job-2", status: "discovering" },
      created: true,
      wmInstanceId: null,
    })

    const request = new NextRequest("http://localhost/api/ingest/crawl", {
      method: "POST",
      body: JSON.stringify({
        tenantId: "tenant-api",
        userId: "user-api",
        siteRootUrl: "https://example.com",
        crawlMode: "SITEMAP",
        startWm: true,
        autoAdvance: false,
      }),
      headers: { "content-type": "application/json" },
    })

    const response = await crawlPost(request)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.scheduled).toBe(true)
    expect(json.advance).toBeNull()
    expect(mocks.startSiteCrawl).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-api",
        startWm: false,
        autoAdvance: false,
      }),
    )
    expect(mocks.scheduleSiteCrawlPipelineAdvance).toHaveBeenCalledWith({
      tenantId: "tenant-api",
      userId: "user-api",
      parentJobId: "crawl-job-2",
      startWm: true,
    })
    expect(mocks.advanceSiteCrawlPipelineForJob).not.toHaveBeenCalled()
  })

  it("POST /api/ingest/crawl/:jobId/advance is idempotent across repeated calls", async () => {
    mocks.advanceSiteCrawlPipelineForJob.mockResolvedValue({
      stage: "ingesting_pages",
      discoveredCount: 2,
      pagesQueued: 2,
      ranDiscover: false,
      ranFanOut: false,
    })

    const req1 = new NextRequest(
      "http://localhost/api/ingest/crawl/crawl-job-1/advance?tenantId=tenant-api",
      { method: "POST" },
    )
    const req2 = new NextRequest(
      "http://localhost/api/ingest/crawl/crawl-job-1/advance?tenantId=tenant-api",
      { method: "POST" },
    )

    const res1 = await crawlAdvancePost(req1, {
      params: Promise.resolve({ jobId: "crawl-job-1" }),
    })
    const res2 = await crawlAdvancePost(req2, {
      params: Promise.resolve({ jobId: "crawl-job-1" }),
    })
    const json1 = await res1.json()
    const json2 = await res2.json()

    expect(res1.status).toBe(200)
    expect(res2.status).toBe(200)
    expect(json1.success).toBe(true)
    expect(json2.success).toBe(true)
    expect(json1.advance.stage).toBe("ingesting_pages")
    expect(json2.advance.stage).toBe("ingesting_pages")
    expect(mocks.advanceSiteCrawlPipelineForJob).toHaveBeenCalledTimes(2)
    expect(mocks.advanceSiteCrawlPipelineForJob).toHaveBeenNthCalledWith(1, {
      tenantId: "tenant-api",
      parentJobId: "crawl-job-1",
    })
    expect(mocks.advanceSiteCrawlPipelineForJob).toHaveBeenNthCalledWith(2, {
      tenantId: "tenant-api",
      parentJobId: "crawl-job-1",
    })
  })
})
