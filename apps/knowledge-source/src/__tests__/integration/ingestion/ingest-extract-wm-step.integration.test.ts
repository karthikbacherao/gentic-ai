import { Prisma } from "@repo/database/client"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { runKnowledgeWmStep } from "@/lib/wm/ingest-wm-step-service"

const mocks = vi.hoisted(() => ({
  runIngestExtract: vi.fn(),
}))

const state = vi.hoisted(() => ({
  createCalls: 0,
  extraction: null as null | { id: string; ingestArtifactId: string },
}))

function prismaUniqueArtifactError() {
  return new Prisma.PrismaClientKnownRequestError(
    "Unique constraint failed on the fields: (`ingestArtifactId`)",
    {
      code: "P2002",
      clientVersion: "test",
      meta: { target: ["ingestArtifactId"] },
    },
  )
}

vi.mock("@/lib/ingestion/ingest-extract-service", () => ({
  runIngestExtract: mocks.runIngestExtract,
}))

vi.mock("@/lib/ingestion/ingest-transform-service", () => ({
  runIngestTransform: vi.fn(),
}))
vi.mock("@/lib/ingestion/ingest-load-service", () => ({
  runIngestLoad: vi.fn(),
}))
vi.mock("@/lib/ingestion/ingest-handoff-service", () => ({
  runIngestHandoff: vi.fn(),
}))
vi.mock("@/lib/ingestion/ingest-processor-service", () => ({
  runIngestProcessor: vi.fn(),
}))
vi.mock("@/lib/ingestion/crawl-service", () => ({
  discoverPagesForCrawlJob: vi.fn(),
  fanOutPageIngestJobs: vi.fn(),
}))
vi.mock("@/lib/ingestion/page-pipeline", () => ({
  preparePageJobArtifact: vi.fn(),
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
      findFirst: vi.fn(async () => ({
        id: "job-wm-1",
        payload: {},
        startedAt: null,
      })),
      update: vi.fn(async () => ({})),
    },
  },
}))

vi.mock("@/lib/ingestion/ingest-job-repository", () => ({
  updateIngestJobStatus: vi.fn(),
}))

const dispatch = {
  tenantId: "tenant-wm-race",
  userId: "user-wm-race",
  definitionKey: "knowledge.ingest.file",
  stepId: "extract",
  instanceId: "inst-wm-race-1",
  inputPayloadJson: {
    tenantId: "tenant-wm-race",
    userId: "user-wm-race",
    ingestJobId: "job-wm-1",
    ingestArtifactId: "artifact-wm-1",
  },
}

describe("integration: knowledge WM extract step under duplicate dispatch", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.createCalls = 0
    state.extraction = null
  })

  it("documents current failure: second concurrent extract returns step_failed on P2002", async () => {
    mocks.runIngestExtract.mockImplementation(async () => {
      state.createCalls += 1
      if (state.createCalls === 1) {
        state.extraction = { id: "ext-wm-race-1", ingestArtifactId: "artifact-wm-1" }
        return {
          extraction: state.extraction,
          created: true,
          reused: false,
        }
      }
      throw prismaUniqueArtifactError()
    })

    const [first, second] = await Promise.all([
      runKnowledgeWmStep(dispatch),
      runKnowledgeWmStep(dispatch),
    ])

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(false)
    if (!second.ok) {
      expect(second.code).toBe("step_failed")
      expect(second.message).toContain("ingestArtifactId")
    }
  })

  it("desired: both concurrent extract dispatches complete successfully", async () => {
    mocks.runIngestExtract.mockImplementation(async () => {
      state.createCalls += 1
      if (state.extraction && state.createCalls > 1) {
        return {
          extraction: state.extraction,
          created: false,
          reused: true,
        }
      }
      state.extraction = { id: "ext-wm-race-1", ingestArtifactId: "artifact-wm-1" }
      return {
        extraction: state.extraction,
        created: true,
        reused: false,
      }
    })

    const [first, second] = await Promise.all([
      runKnowledgeWmStep(dispatch),
      runKnowledgeWmStep(dispatch),
    ])

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    if (first.ok && second.ok) {
      expect(first.summary.extractionId).toBe(second.summary.extractionId)
      expect(second.summary.reused).toBe(true)
    }
  })
})
