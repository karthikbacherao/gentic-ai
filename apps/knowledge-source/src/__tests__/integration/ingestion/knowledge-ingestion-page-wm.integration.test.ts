import { beforeEach, describe, expect, it, vi } from "vitest"
import { KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY } from "@repo/lib/gentic/wm"

const state = vi.hoisted(() => ({
  job: {
    id: "page-job-1",
    tenantId: "tenant-p",
    userId: "user-p",
    payload: { stage: "queued" } as Record<string, unknown>,
    startedAt: null as Date | null,
    status: "PENDING",
  },
}))

const mocks = vi.hoisted(() => ({
  preparePageJobArtifact: vi.fn(),
  runIngestHandoff: vi.fn(),
  updateIngestJobStatus: vi.fn(),
}))

vi.mock("@/lib/ingestion/page-pipeline", () => ({
  preparePageJobArtifact: mocks.preparePageJobArtifact,
}))

vi.mock("@/lib/ingestion/ingest-handoff-service", () => ({
  runIngestHandoff: mocks.runIngestHandoff,
}))

vi.mock("@/lib/ingestion/ingest-job-repository", () => ({
  updateIngestJobStatus: mocks.updateIngestJobStatus,
}))

vi.mock("@/lib/ingestion/crawl-service", () => ({
  discoverPagesForCrawlJob: vi.fn(),
  fanOutPageIngestJobs: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-extract-service", () => ({
  runIngestExtract: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-transform-service", () => ({
  runIngestTransform: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-load-service", () => ({
  runIngestLoad: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-processor-service", () => ({
  runIngestProcessor: vi.fn(),
}))

vi.mock("@/lib/kg/graph-reconstruct-service", () => ({
  clearTenantGraphForReconstruct: vi.fn(),
  reconstructTenantGraph: vi.fn(),
}))

vi.mock("@/lib/kaas/kaas-publication-service", () => ({
  refreshKnowledgePublication: vi.fn(),
}))

vi.mock("@/lib/db", () => ({
  db: {
    askbIngestJob: {
      findFirst: vi.fn(async ({ where }: any) => {
        if (where?.id !== state.job.id || where?.tenantId !== state.job.tenantId) {
          return null
        }
        return state.job
      }),
      update: vi.fn(async ({ data }: any) => {
        state.job = {
          ...state.job,
          ...data,
          payload:
            typeof data?.payload === "object" && data.payload
              ? data.payload
              : state.job.payload,
        }
        return state.job
      }),
    },
  },
}))

import { runKnowledgeWmStep } from "@/lib/wm/ingest-wm-step-service"

describe("integration: knowledge ingestion page wm step chain", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.job = {
      id: "page-job-1",
      tenantId: "tenant-p",
      userId: "user-p",
      payload: { stage: "queued" },
      startedAt: null,
      status: "PENDING",
    }

    mocks.preparePageJobArtifact.mockResolvedValue({
      artifactId: "artifact-1",
      reused: false,
    })
    mocks.runIngestHandoff.mockResolvedValue({
      sourceDocument: { id: "src-doc-1" },
      sourceChunks: [{ id: "c1" }, { id: "c2" }],
      workflowEnqueue: {
        configured: true,
        enqueued: [{ definitionKey: "knowledge.post.tag" }],
      },
    })
    mocks.updateIngestJobStatus.mockResolvedValue(undefined)
  })

  it("runs scrape then handoff and exposes enqueue summary", async () => {
    const scrape = await runKnowledgeWmStep({
      tenantId: "tenant-p",
      userId: "user-p",
      definitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
      stepId: "scrape",
      instanceId: "inst-page-1",
      inputPayloadJson: {
        tenantId: "tenant-p",
        userId: "user-p",
        ingestJobId: "page-job-1",
      },
    })

    expect(scrape.ok).toBe(true)
    if (scrape.ok) {
      expect(scrape.summary.ingestArtifactId).toBe("artifact-1")
    }
    expect(mocks.preparePageJobArtifact).toHaveBeenCalledWith({
      tenantId: "tenant-p",
      ingestJobId: "page-job-1",
    })

    const handoff = await runKnowledgeWmStep({
      tenantId: "tenant-p",
      userId: "user-p",
      definitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
      stepId: "handoff",
      instanceId: "inst-page-1",
      inputPayloadJson: {
        tenantId: "tenant-p",
        userId: "user-p",
        ingestJobId: "page-job-1",
      },
    })

    expect(handoff.ok).toBe(true)
    if (handoff.ok) {
      expect(handoff.summary.sourceDocumentId).toBe("src-doc-1")
      expect(handoff.summary.chunkCount).toBe(2)
      expect(handoff.summary.workflowEnqueue).toEqual({
        configured: true,
        enqueued: [{ definitionKey: "knowledge.post.tag" }],
      })
    }

    expect(mocks.runIngestHandoff).toHaveBeenCalledWith({
      tenantId: "tenant-p",
      userId: "user-p",
      ingestJobId: "page-job-1",
      enqueueWorkflows: true,
    })
    expect(mocks.updateIngestJobStatus).toHaveBeenCalledWith("page-job-1", "tenant-p", {
      status: "COMPLETED",
    })
    expect((state.job.payload as Record<string, unknown>).stage).toBe("handed_off")
    expect((state.job.payload as Record<string, unknown>).sourceDocumentId).toBe("src-doc-1")
  })
})
