import { beforeEach, describe, expect, it, vi } from "vitest"
import { reidentifyIngestText, runIngestTransform } from "@/lib/ingestion/ingest-transform-service"

const state = vi.hoisted(() => ({
  extraction: {
    id: "extract-1",
    tenantId: "tenant-transform-int",
    userId: "user-transform-int",
    ingestArtifactId: "artifact-1",
    markdown: "Contact jane@example.com for account 42.",
    documentClass: "markdown",
    profileId: "phase1-quick-extract-markdown",
  },
  job: {
    id: "job-1",
    tenantId: "tenant-transform-int",
    ingestArtifactId: "artifact-1",
    jobType: "INGEST_FILE",
    payload: {},
    status: "PENDING",
    startedAt: null as Date | null,
  },
  mappings: [] as Array<{
    token: string
    kind: string
    originalValue: string
    metadata?: Record<string, unknown>
  }>,
  transform: null as null | {
    id: string
    tenantId: string
    userId: string
    ingestExtractionId: string
    ingestArtifactId: string
    transformedMarkdown: string
    redactionCount: number
    mappingCount: number
    mappings: Array<{
      token: string
      kind: string
      originalValue: string
      metadata?: Record<string, unknown>
    }>
  },
}))

vi.mock("@/lib/ingestion/ingest-transform-policy", () => ({
  loadIngestTransformPolicy: vi.fn().mockResolvedValue({
    allowReidentify: true,
    enableLlmAssist: false,
    deidPatterns: [],
    source: "defaults",
  }),
}))

vi.mock("@/lib/ingestion/deid-llm-assist", () => ({
  isLlmDeidAssistEnabled: vi.fn().mockReturnValue(false),
  proposeLlmDeidMappingCandidates: vi.fn().mockResolvedValue({
    candidates: [],
    model: null,
    applied: false,
  }),
  mergeLlmDeidCandidates: vi.fn(),
}))

vi.mock("@/lib/db", () => ({
  db: {
    askbIngestExtraction: {
      findFirst: vi.fn(async () => state.extraction),
    },
    askbIngestJob: {
      findFirst: vi.fn(async () => state.job),
      update: vi.fn(async ({ data }: any) => {
        state.job = { ...state.job, ...data }
        return state.job
      }),
    },
    askbIngestTransform: {
      findFirst: vi.fn(async ({ where }: any) => {
        if (!state.transform) return null
        if (where?.id && where.id !== state.transform.id) return null
        if (where?.ingestExtractionId && where.ingestExtractionId !== state.transform.ingestExtractionId) {
          return null
        }
        return state.transform
      }),
    },
    $transaction: vi.fn(async (callback: any) => {
      const tx = {
        askbIngestTransform: {
          create: vi.fn(async ({ data }: any) => {
            state.transform = {
              id: "transform-1",
              tenantId: data.tenantId,
              userId: data.userId,
              ingestExtractionId: data.ingestExtractionId,
              ingestArtifactId: data.ingestArtifactId,
              transformedMarkdown: data.transformedMarkdown,
              redactionCount: data.redactionCount,
              mappingCount: data.mappingCount,
              mappings: [],
            }
            return { id: "transform-1" }
          }),
          findUniqueOrThrow: vi.fn(async () => ({
            ...state.transform!,
            mappings: state.mappings,
          })),
        },
        askbIngestDeidMapping: {
          createMany: vi.fn(async ({ data }: any) => {
            state.mappings = data
            if (state.transform) {
              state.transform.mappings = data
            }
            return { count: data.length }
          }),
        },
      }
      return callback(tx)
    }),
  },
}))

describe("integration: ingest-transform service", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.mappings = []
    state.transform = null
    state.job = {
      id: "job-1",
      tenantId: "tenant-transform-int",
      ingestArtifactId: "artifact-1",
      jobType: "INGEST_FILE",
      payload: {},
      status: "PENDING",
      startedAt: null,
    }
  })

  it("persists UUID-based mapping metadata and returns transform", async () => {
    const out = await runIngestTransform({
      tenantId: "tenant-transform-int",
      userId: "user-transform-int",
      ingestExtractionId: "extract-1",
    })

    expect(out.created).toBe(true)
    expect(out.transform.mappingCount).toBeGreaterThan(0)
    expect(state.mappings[0]?.token).toMatch(/^<PII_[A-Z_]+_[0-9a-f-]{36}>$/)
    expect(state.mappings[0]?.metadata?.entityUuid).toMatch(/^[0-9a-f-]{36}$/)
  })

  it("reidentifies text from persisted transform mappings", async () => {
    const created = await runIngestTransform({
      tenantId: "tenant-transform-int",
      userId: "user-transform-int",
      ingestExtractionId: "extract-1",
    })
    const firstToken = created.transform.mappings[0]?.token
    expect(firstToken).toBeTruthy()

    const restored = await reidentifyIngestText({
      tenantId: "tenant-transform-int",
      userId: "user-transform-int",
      ingestTransformId: created.transform.id,
      text: `Masked value ${firstToken}`,
    })

    expect(restored.text).toContain("jane@example.com")
    expect(restored.mappingCount).toBeGreaterThan(0)
  })
})

