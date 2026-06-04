import { Prisma } from "@repo/database/client"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { runIngestExtract } from "@/lib/ingestion/ingest-extract-service"

const state = vi.hoisted(() => ({
  tenantId: "tenant-extract-race",
  userId: "user-extract-race",
  artifact: {
    id: "artifact-race-1",
    tenantId: "tenant-extract-race",
    fileName: "notes.md",
    mimeType: "text/markdown",
    contentRef: "blob/ref-1",
  },
  job: {
    id: "job-race-1",
    tenantId: "tenant-extract-race",
    ingestArtifactId: "artifact-race-1",
    jobType: "INGEST_FILE",
    payload: {},
    status: "PENDING",
    startedAt: null as Date | null,
  },
  extraction: null as null | {
    id: string
    tenantId: string
    userId: string
    ingestArtifactId: string
    documentClass: string
    profileId: string
    markdown: string
    geminiFileName: string | null
    metadata: Record<string, unknown>
  },
  createCalls: 0,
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

vi.mock("@/lib/ingestion/blob-storage", () => ({
  downloadIngestBlob: vi.fn(async () => Buffer.from("# Race test\n", "utf8")),
}))

vi.mock("@/lib/ingestion/page-pipeline", () => ({
  preparePageJobArtifact: vi.fn(),
}))

vi.mock("@/lib/db", () => ({
  db: {
    askbIngestArtifact: {
      findFirst: vi.fn(async () => state.artifact),
    },
    askbIngestExtraction: {
      findFirst: vi.fn(async () => state.extraction),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.createCalls += 1
        if (state.extraction) {
          throw prismaUniqueArtifactError()
        }
        state.extraction = {
          id: "extract-race-1",
          tenantId: data.tenantId as string,
          userId: data.userId as string,
          ingestArtifactId: data.ingestArtifactId as string,
          documentClass: data.documentClass as string,
          profileId: data.profileId as string,
          markdown: data.markdown as string,
          geminiFileName: (data.geminiFileName as string | null) ?? null,
          metadata: (data.metadata as Record<string, unknown>) ?? {},
        }
        return state.extraction
      }),
    },
    askbIngestJob: {
      findFirst: vi.fn(async () => state.job),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.job = { ...state.job, ...data }
        return state.job
      }),
    },
  },
}))

const extractInput = {
  tenantId: state.tenantId,
  userId: state.userId,
  ingestArtifactId: state.artifact.id,
  ingestJobId: state.job.id,
}

describe("integration: ingest-extract service idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.extraction = null
    state.createCalls = 0
    state.job = {
      id: "job-race-1",
      tenantId: state.tenantId,
      ingestArtifactId: state.artifact.id,
      jobType: "INGEST_FILE",
      payload: {},
      status: "PENDING",
      startedAt: null,
    }
  })

  it("reuses an existing extraction without calling create", async () => {
    state.extraction = {
      id: "extract-existing",
      tenantId: state.tenantId,
      userId: state.userId,
      ingestArtifactId: state.artifact.id,
      documentClass: "markdown",
      profileId: "phase1-quick-extract-markdown",
      markdown: "cached",
      geminiFileName: null,
      metadata: {},
    }

    const out = await runIngestExtract(extractInput)

    expect(out.reused).toBe(true)
    expect(out.created).toBe(false)
    expect(out.extraction.id).toBe("extract-existing")
    expect(state.createCalls).toBe(0)
  })

  /**
   * Reproduces duplicate WM dispatch / concurrent workers: both pass findFirst,
   * both run extract, second create hits @@unique([ingestArtifactId]).
   * Observed in agent-runtime as step_failed then a later retry succeeds.
   * Flip to `it` once runIngestExtract handles P2002 and returns reused.
   */
  it.fails("treats concurrent create unique violation as reused extraction (no throw)", async () => {
    const [first, second] = await Promise.all([
      runIngestExtract(extractInput),
      runIngestExtract(extractInput),
    ])

    expect(state.createCalls).toBeGreaterThanOrEqual(1)
    expect(first.extraction.id).toBe(second.extraction.id)
    expect(first.extraction.ingestArtifactId).toBe(state.artifact.id)
    expect(second.reused).toBe(true)
    const createdCount = [first, second].filter((r) => r.created).length
    const reusedCount = [first, second].filter((r) => r.reused).length
    expect(createdCount).toBe(1)
    expect(reusedCount).toBe(1)
    expect(state.job.status).not.toBe("FAILED")
  })
})
