import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  autoAdvanceFileIngestForJob,
  buildFileWmIdempotencyKey,
  buildPageWmIdempotencyKey,
  isIngestPipelineMateriallyComplete,
  startFileIngestWorkflowForJob,
  startPageIngestWorkflowForJob,
  syncIngestJobFromWmInstance,
} from '@/lib/wm/ingest-wm-orchestration'
import { runIngestHandoff } from '@/lib/ingestion/ingest-handoff-service'
import { runIngestLoad } from '@/lib/ingestion/ingest-load-service'

const state = vi.hoisted(() => ({
  job: {
    id: 'job-file-1',
    tenantId: 'tenant-a',
    userId: 'user-a',
    jobType: 'INGEST_FILE',
    idempotencyKey: 'ingest:file:tenant-a:abc123',
    ingestArtifactId: 'artifact-1',
    correlationId: 'corr-1',
    payload: { stage: 'wm_started' } as Record<string, unknown>,
    startedAt: null as Date | null,
    status: 'RUNNING',
  },
  chunkCount: 0,
  hasSourceDocument: false,
  latestTransformId: 'tr-1',
}))

const wmMocks = vi.hoisted(() => ({
  startKnowledgeWorkflowInstance: vi.fn(),
  getKnowledgeWorkflowInstanceStatus: vi.fn(),
}))

vi.mock('@/lib/wm/knowledge-workflow-manager-client', () => ({
  startKnowledgeWorkflowInstance: wmMocks.startKnowledgeWorkflowInstance,
  getKnowledgeWorkflowInstanceStatus: wmMocks.getKnowledgeWorkflowInstanceStatus,
}))

vi.mock('@/lib/ingestion/ingest-handoff-service', () => ({
  runIngestHandoff: vi.fn(),
}))

vi.mock('@/lib/ingestion/ingest-load-service', () => ({
  runIngestLoad: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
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
            typeof data?.payload === 'object' && data.payload
              ? data.payload
              : state.job.payload,
        }
        return state.job
      }),
    },
    askbIngestChunk: {
      count: vi.fn(async () => state.chunkCount),
    },
    askbSourceDocument: {
      findFirst: vi.fn(async () => (state.hasSourceDocument ? { id: 'doc-1' } : null)),
    },
    askableWmInstance: {
      findFirst: vi.fn(async () => null),
    },
    askbIngestTransform: {
      findFirst: vi.fn(async () =>
        state.latestTransformId ? { id: state.latestTransformId } : null,
      ),
    },
  },
}))

describe('ingest-wm-orchestration', () => {
  beforeEach(() => {
    state.chunkCount = 0
    state.hasSourceDocument = false
    state.latestTransformId = 'tr-1'
    state.job = {
      id: 'job-file-1',
      tenantId: 'tenant-a',
      userId: 'user-a',
      jobType: 'INGEST_FILE',
      idempotencyKey: 'ingest:file:tenant-a:abc123',
      ingestArtifactId: 'artifact-1',
      correlationId: 'corr-1',
      payload: { stage: 'wm_started', wmInstanceId: 'wm-old' },
      startedAt: null,
      status: 'RUNNING',
    }
    wmMocks.startKnowledgeWorkflowInstance.mockReset()
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockReset()
    vi.mocked(runIngestLoad).mockReset()
    vi.mocked(runIngestHandoff).mockReset()
    vi.mocked(runIngestLoad).mockResolvedValue({
      ingestJobId: 'job-file-1',
      chunkCount: 2,
      reused: false,
      sampleChunk: null,
    } as any)
    vi.mocked(runIngestHandoff).mockResolvedValue({
      sourceDocument: { id: 'doc-from-handoff' },
      sourceChunks: [{ id: 'chunk-1' }, { id: 'chunk-2' }],
      workflowEnqueue: { graphProject: { enqueued: false } },
      reused: false,
    } as any)
  })

  it('builds job-scoped WM idempotency keys', () => {
    expect(buildFileWmIdempotencyKey('tenant-a', 'job-1')).toBe(
      'ingest:wm:file:tenant-a:job-1',
    )
    expect(buildPageWmIdempotencyKey('tenant-a', 'job-page-1')).toBe(
      'ingest:wm:page:tenant-a:job-page-1',
    )
  })

  it('treats handed_off stage as materially complete', () => {
    expect(
      isIngestPipelineMateriallyComplete({
        payload: { stage: 'handed_off' },
        hasSourceDocument: false,
        ingestChunkCount: 0,
      }),
    ).toBe(true)
  })

  it('does not mark job COMPLETED when WM completed without corpus side effects', async () => {
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-old',
      status: 'COMPLETED',
      definitionKey: 'knowledge.ingest.file',
      definitionVersion: 'v1',
      currentStepId: null,
    })

    const result = await syncIngestJobFromWmInstance({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result.hollowWmCompletion).toBe(true)
    expect(result.job.status).toBe('RUNNING')
    expect((result.job.payload as Record<string, unknown>).wmHollowCompletion).toBe(true)
  })

  it('marks job COMPLETED when WM completed and chunks exist', async () => {
    state.chunkCount = 3
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-old',
      status: 'COMPLETED',
      definitionKey: 'knowledge.ingest.file',
      definitionVersion: 'v1',
      currentStepId: null,
    })

    const result = await syncIngestJobFromWmInstance({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result.job.status).toBe('COMPLETED')
    expect(result.hollowWmCompletion).toBeUndefined()
  })

  it('starts a recovery WM instance when primary dedupe is hollow COMPLETED', async () => {
    wmMocks.startKnowledgeWorkflowInstance
      .mockResolvedValueOnce({
        instanceId: 'wm-hollow',
        accepted: true,
        deduped: true,
      })
      .mockResolvedValueOnce({
        instanceId: 'wm-recovery',
        accepted: true,
        deduped: false,
      })
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-hollow',
      status: 'COMPLETED',
      definitionKey: 'knowledge.ingest.file',
      definitionVersion: 'v1',
      currentStepId: null,
    })

    const result = await startFileIngestWorkflowForJob({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result.started).toBe(true)
    expect(result.hollowRecovery).toBe(true)
    expect(result.wmInstanceId).toBe('wm-recovery')
    expect(wmMocks.startKnowledgeWorkflowInstance).toHaveBeenCalledTimes(2)
    expect(wmMocks.startKnowledgeWorkflowInstance.mock.calls[0][0].idempotencyKey).toBe(
      'ingest:wm:file:tenant-a:job-file-1',
    )
    expect(wmMocks.startKnowledgeWorkflowInstance.mock.calls[1][0].idempotencyKey).toMatch(
      /^ingest:wm:file:tenant-a:job-file-1:recovery:/,
    )
  })

  it('starts page WM with job-scoped idempotency and hollow recovery', async () => {
    state.job = {
      id: 'job-page-1',
      tenantId: 'tenant-a',
      userId: 'user-a',
      jobType: 'INGEST_PAGE',
      idempotencyKey: 'ingest:page:tenant-a:https://example.com/',
      ingestArtifactId: null,
      correlationId: 'corr-page',
      parentJobId: 'crawl-1',
      payload: {
        stage: 'wm_started',
        pageUrl: 'https://example.com',
        canonicalUrl: 'https://example.com/',
        wmInstanceId: 'wm-hollow-legacy',
        wmHollowCompletion: true,
      },
      startedAt: new Date(),
      status: 'RUNNING',
    }
    wmMocks.startKnowledgeWorkflowInstance
      .mockResolvedValueOnce({
        instanceId: 'wm-page-new',
        accepted: true,
        deduped: false,
      })
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-page-new',
      status: 'RUNNING',
      definitionKey: 'knowledge.ingest.page',
      definitionVersion: 'v1',
      currentStepId: 'scrape',
    })

    const result = await startPageIngestWorkflowForJob({
      tenantId: 'tenant-a',
      jobId: 'job-page-1',
    })

    expect(result.started).toBe(true)
    expect(result.wmInstanceId).toBe('wm-page-new')
    expect(wmMocks.startKnowledgeWorkflowInstance).toHaveBeenCalledTimes(1)
    expect(wmMocks.startKnowledgeWorkflowInstance.mock.calls[0][0].idempotencyKey).toBe(
      'ingest:wm:page:tenant-a:job-page-1',
    )
    expect(wmMocks.startKnowledgeWorkflowInstance.mock.calls[0][0].idempotencyKey).not.toBe(
      'ingest:page:tenant-a:https://example.com/',
    )
    expect((result.job.payload as Record<string, unknown>).wmHollowCompletion).toBe(false)
  })

  it('starts page recovery WM when job-scoped instance is hollow COMPLETED', async () => {
    state.job = {
      id: 'job-page-2',
      tenantId: 'tenant-a',
      userId: 'user-a',
      jobType: 'INGEST_PAGE',
      idempotencyKey: 'ingest:page:tenant-a:https://example.com/blog',
      ingestArtifactId: null,
      correlationId: 'corr-page',
      parentJobId: 'crawl-1',
      payload: {
        stage: 'wm_started',
        pageUrl: 'https://example.com/blog',
        canonicalUrl: 'https://example.com/blog',
      },
      startedAt: new Date(),
      status: 'RUNNING',
    }
    wmMocks.startKnowledgeWorkflowInstance
      .mockResolvedValueOnce({
        instanceId: 'wm-page-hollow',
        accepted: true,
        deduped: true,
      })
      .mockResolvedValueOnce({
        instanceId: 'wm-page-recovery',
        accepted: true,
        deduped: false,
      })
    wmMocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-page-hollow',
      status: 'COMPLETED',
      definitionKey: 'knowledge.ingest.page',
      definitionVersion: 'v1',
      currentStepId: null,
    })

    const result = await startPageIngestWorkflowForJob({
      tenantId: 'tenant-a',
      jobId: 'job-page-2',
    })

    expect(result.started).toBe(true)
    expect(result.hollowRecovery).toBe(true)
    expect(result.wmInstanceId).toBe('wm-page-recovery')
    expect(wmMocks.startKnowledgeWorkflowInstance.mock.calls[1][0].idempotencyKey).toMatch(
      /^ingest:wm:page:tenant-a:job-page-2:recovery:/,
    )
  })

  it('auto-advances transformed file jobs by running load + handoff', async () => {
    state.job.payload = { stage: 'transformed', ingestTransformId: 'tr-inline' }

    const result = await autoAdvanceFileIngestForJob({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result).toMatchObject({
      stage: 'handed_off',
      ranLoad: true,
      ranHandoff: true,
      chunkCount: 2,
      sourceDocumentId: 'doc-from-handoff',
    })
    expect(runIngestLoad).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      userId: 'user-a',
      ingestJobId: 'job-file-1',
      ingestTransformId: 'tr-inline',
    })
    expect(runIngestHandoff).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      userId: 'user-a',
      ingestJobId: 'job-file-1',
      enqueueWorkflows: true,
    })
  })

  it('does not auto-advance when job is not transformed yet', async () => {
    state.job.payload = { stage: 'wm_started' }

    const result = await autoAdvanceFileIngestForJob({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result.ranLoad).toBe(false)
    expect(result.ranHandoff).toBe(false)
    expect(result.stage).toBe('wm_started')
    expect(runIngestLoad).not.toHaveBeenCalled()
    expect(runIngestHandoff).not.toHaveBeenCalled()
  })

  it('does not auto-advance when job is already materially complete', async () => {
    state.chunkCount = 3
    state.job.payload = { stage: 'transformed' }

    const result = await autoAdvanceFileIngestForJob({
      tenantId: 'tenant-a',
      jobId: 'job-file-1',
    })

    expect(result.ranLoad).toBe(false)
    expect(result.ranHandoff).toBe(false)
    expect(result.chunkCount).toBe(3)
    expect(runIngestLoad).not.toHaveBeenCalled()
    expect(runIngestHandoff).not.toHaveBeenCalled()
  })
})
