import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
} from "@repo/lib/gentic/wm"

const state = vi.hoisted(() => ({
  job: {
    id: "file-job-1",
    tenantId: "tenant-f",
    userId: "user-f",
    ingestArtifactId: null as string | null,
    payload: { stage: "queued" } as Record<string, unknown>,
    startedAt: null as Date | null,
    status: "PENDING",
  },
}))

const mocks = vi.hoisted(() => ({
  runIngestExtract: vi.fn(),
  runIngestTransform: vi.fn(),
  runIngestLoad: vi.fn(),
  runIngestHandoff: vi.fn(),
  runIngestProcessor: vi.fn(),
  updateIngestJobStatus: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-extract-service", () => ({
  runIngestExtract: mocks.runIngestExtract,
}))

vi.mock("@/lib/ingestion/ingest-transform-service", () => ({
  runIngestTransform: mocks.runIngestTransform,
}))

vi.mock("@/lib/ingestion/ingest-load-service", () => ({
  runIngestLoad: mocks.runIngestLoad,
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

vi.mock("@/lib/ingestion/page-pipeline", () => ({
  preparePageJobArtifact: vi.fn(),
}))

vi.mock("@/lib/ingestion/ingest-processor-service", () => ({
  runIngestProcessor: mocks.runIngestProcessor,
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
      findFirst: vi.fn(async ({ where, select }: any) => {
        if (where?.id !== state.job.id || where?.tenantId !== state.job.tenantId) {
          return null
        }
        if (select?.ingestArtifactId) {
          return { ingestArtifactId: state.job.ingestArtifactId ?? null }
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
    askbIngestTransform: {
      findFirst: vi.fn(async ({ where }: any) => {
        const transformId = (state.job.payload as Record<string, unknown>).ingestTransformId
        if (typeof transformId !== "string") {
          return null
        }
        if (where?.id === transformId || where?.ingestJobId === state.job.id) {
          return { id: transformId }
        }
        return null
      }),
    },
  },
}))

import { runKnowledgeWmStep } from "@/lib/wm/ingest-wm-step-service"

describe("integration: knowledge ingestion file wm step chain", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.job = {
      id: "file-job-1",
      tenantId: "tenant-f",
      userId: "user-f",
      ingestArtifactId: null,
      payload: { stage: "queued" },
      startedAt: null,
      status: "PENDING",
    }

    mocks.runIngestExtract.mockResolvedValue({
      extraction: { id: "ext-1" },
      reused: false,
    })
    mocks.runIngestTransform.mockResolvedValue({
      transform: { id: "tr-1" },
      reused: false,
    })
    mocks.runIngestLoad.mockResolvedValue({
      chunkCount: 3,
      reused: false,
    })
    mocks.runIngestHandoff.mockResolvedValue({
      sourceDocument: { id: "src-doc-1" },
      sourceChunks: [{ id: "c1" }, { id: "c2" }, { id: "c3" }],
      workflowEnqueue: {
        configured: true,
        enqueued: [{ definitionKey: "knowledge.post.tag" }],
      },
    })
    mocks.runIngestProcessor.mockResolvedValue({
      status: "SUCCEEDED",
      reused: false,
      resultSummary: { projectedNodes: 3, projectedEdges: 2 },
    })
    mocks.updateIngestJobStatus.mockResolvedValue(undefined)
  })

  it("runs extract, transform, load, and handoff with expected summaries", async () => {
    const baseDispatch = {
      tenantId: "tenant-f",
      userId: "user-f",
      definitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
      instanceId: "inst-file-1",
      inputPayloadJson: {
        tenantId: "tenant-f",
        userId: "user-f",
        ingestJobId: "file-job-1",
      },
    }

    const extract = await runKnowledgeWmStep({
      ...baseDispatch,
      stepId: "extract",
    })
    expect(extract.ok).toBe(true)
    if (extract.ok) {
      expect(extract.summary.extractionId).toBe("ext-1")
    }

    const transform = await runKnowledgeWmStep({
      ...baseDispatch,
      stepId: "transform",
    })
    expect(transform.ok).toBe(true)
    if (transform.ok) {
      expect(transform.summary.ingestTransformId).toBe("tr-1")
    }

    const load = await runKnowledgeWmStep({
      ...baseDispatch,
      stepId: "load",
    })
    expect(load.ok).toBe(true)
    if (load.ok) {
      expect(load.summary.chunkCount).toBe(3)
    }

    const handoff = await runKnowledgeWmStep({
      ...baseDispatch,
      stepId: "handoff",
    })
    expect(handoff.ok).toBe(true)
    if (handoff.ok) {
      expect(handoff.summary.sourceDocumentId).toBe("src-doc-1")
      expect(handoff.summary.chunkCount).toBe(3)
      expect(handoff.summary.workflowEnqueue).toEqual({
        configured: true,
        enqueued: [{ definitionKey: "knowledge.post.tag" }],
      })
    }

    expect(mocks.runIngestExtract).toHaveBeenCalledWith({
      tenantId: "tenant-f",
      userId: "user-f",
      ingestJobId: "file-job-1",
      ingestArtifactId: undefined,
    })
    expect(mocks.runIngestTransform).toHaveBeenCalledWith({
      tenantId: "tenant-f",
      userId: "user-f",
      ingestJobId: "file-job-1",
    })
    expect(mocks.runIngestLoad).toHaveBeenCalledWith({
      tenantId: "tenant-f",
      userId: "user-f",
      ingestJobId: "file-job-1",
      ingestTransformId: "tr-1",
    })
    expect(mocks.runIngestHandoff).toHaveBeenCalledWith({
      tenantId: "tenant-f",
      userId: "user-f",
      ingestJobId: "file-job-1",
      enqueueWorkflows: true,
    })

    expect(mocks.updateIngestJobStatus).toHaveBeenCalledWith("file-job-1", "tenant-f", {
      status: "COMPLETED",
    })
    expect((state.job.payload as Record<string, unknown>).stage).toBe("handed_off")
    expect((state.job.payload as Record<string, unknown>).sourceDocumentId).toBe("src-doc-1")
  })

  it("continues from handoff to graph projection", async () => {
    const baseDispatch = {
      tenantId: "tenant-f",
      userId: "user-f",
      definitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
      instanceId: "inst-file-1",
      inputPayloadJson: {
        tenantId: "tenant-f",
        userId: "user-f",
        ingestJobId: "file-job-1",
      },
    }

    await runKnowledgeWmStep({ ...baseDispatch, stepId: "extract" })
    await runKnowledgeWmStep({ ...baseDispatch, stepId: "transform" })
    await runKnowledgeWmStep({ ...baseDispatch, stepId: "load" })
    const handoff = await runKnowledgeWmStep({
      ...baseDispatch,
      stepId: "handoff",
    })
    expect(handoff.ok).toBe(true)

    const project = await runKnowledgeWmStep({
      tenantId: "tenant-f",
      userId: "user-f",
      definitionKey: KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
      stepId: "graph_project",
      instanceId: "inst-graph-1",
      inputPayloadJson: {
        tenantId: "tenant-f",
        userId: "user-f",
        sourceDocumentId: "src-doc-1",
      },
    })

    expect(project.ok).toBe(true)
    if (project.ok) {
      expect(project.summary.processorKey).toBe("graph-project")
      expect(project.summary.status).toBe("SUCCEEDED")
    }
    expect(mocks.runIngestProcessor).toHaveBeenCalledWith({
      tenantId: "tenant-f",
      userId: "user-f",
      sourceDocumentId: "src-doc-1",
      processorKey: "graph-project",
    })
  })
})
