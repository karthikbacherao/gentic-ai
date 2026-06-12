/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/wm/ingest-wm-orchestration
 *
 * I4b start/status hooks linking ingest jobs to WM instances.
 */

import {
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
} from '@repo/lib/gentic/wm'
import { db } from '@/lib/db'
import { runIngestHandoff } from '@/lib/ingestion/ingest-handoff-service'
import {
  getKnowledgeWorkflowInstanceStatus,
  startKnowledgeWorkflowInstance,
  type WmInstanceStatus,
} from '@/lib/wm/knowledge-workflow-manager-client'
import { runIngestLoad } from '@/lib/ingestion/ingest-load-service'
import { recordCrawlPageJobCompletion } from '@/lib/ingestion/crawl-progress'
import { reconcileSiteCrawlWmAfterFanOut } from '@/lib/wm/site-crawl-wm-reconcile'

const TERMINAL_INGEST_STAGE = `handed_off`

/** WM idempotency is scoped per ingest job, not per content hash (see crawl fan-out). */
export function buildFileWmIdempotencyKey(tenantId: string, jobId: string): string {
  return `ingest:wm:file:${tenantId}:${jobId}`
}

/** WM idempotency per page ingest job row (not URL — URL is on askb_ingest_job.idempotencyKey). */
export function buildPageWmIdempotencyKey(tenantId: string, jobId: string): string {
  return `ingest:wm:page:${tenantId}:${jobId}`
}

function buildFileWmRecoveryIdempotencyKey(tenantId: string, jobId: string): string {
  return `${buildFileWmIdempotencyKey(tenantId, jobId)}:recovery:${Date.now()}`
}

function buildPageWmRecoveryIdempotencyKey(tenantId: string, jobId: string): string {
  return `${buildPageWmIdempotencyKey(tenantId, jobId)}:recovery:${Date.now()}`
}

function readJobPayload(job: { payload?: unknown }): Record<string, unknown> {
  return typeof job.payload === `object` && job.payload
    ? (job.payload as Record<string, unknown>)
    : {}
}

export function isIngestPipelineMateriallyComplete(input: {
  payload: Record<string, unknown>
  hasSourceDocument: boolean
  ingestChunkCount: number
}): boolean {
  if (input.payload.stage === `crawl_complete`) {
    return true
  }
  if (input.payload.stage === TERMINAL_INGEST_STAGE) {
    return true
  }
  if (typeof input.payload.sourceDocumentId === `string` && input.payload.sourceDocumentId) {
    return true
  }
  return input.hasSourceDocument || input.ingestChunkCount > 0
}

async function countIngestChunksForJob(tenantId: string, jobId: string): Promise<number> {
  const client = db as any
  return client.askbIngestChunk.count({
    where: { tenantId, ingestJobId: jobId },
  })
}

async function jobHasSourceDocument(
  tenantId: string,
  job: { ingestArtifactId?: string | null },
): Promise<boolean> {
  if (!job.ingestArtifactId) {
    return false
  }
  const client = db as any
  const existing = await client.askbSourceDocument.findFirst({
    where: {
      tenantId,
      ingestArtifactId: job.ingestArtifactId,
    },
    select: { id: true },
  })
  return Boolean(existing)
}

async function ingestJobHasCorpusSideEffects(
  tenantId: string,
  job: { id: string; ingestArtifactId?: string | null; payload?: unknown },
): Promise<{ hasSourceDocument: boolean; ingestChunkCount: number }> {
  const [hasSourceDocument, ingestChunkCount] = await Promise.all([
    jobHasSourceDocument(tenantId, job),
    countIngestChunksForJob(tenantId, job.id),
  ])
  return { hasSourceDocument, ingestChunkCount }
}

function mapWmStatusToJobStatus(wmStatus: string): `RUNNING` | `COMPLETED` | `FAILED` {
  const s = wmStatus.toUpperCase()
  if (s === `COMPLETED`) {
    return `COMPLETED`
  }
  if (s === `FAILED` || s === `INTERRUPTED`) {
    return `FAILED`
  }
  return `RUNNING`
}

async function findWmInstanceIdByIdempotencyKey(
  tenantId: string,
  idempotencyKey: string,
): Promise<string | null> {
  const client = db as any
  const row = await client.askableWmInstance.findFirst({
    where: { tenantId, idempotencyKey },
    orderBy: { startedAt: `desc` },
    select: { id: true },
  })
  return typeof row?.id === `string` ? row.id : null
}

async function resolveLinkedWmInstanceIdForFileJob(input: {
  tenantId: string
  job: {
    id: string
    ingestArtifactId?: string | null
    payload?: unknown
  }
  legacyIdempotencyKey?: string | null
}): Promise<string | null> {
  const payload = readJobPayload(input.job)
  const fromPayload =
    typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null
  if (fromPayload) {
    return fromPayload
  }

  const jobScoped = await findWmInstanceIdByIdempotencyKey(
    input.tenantId,
    buildFileWmIdempotencyKey(input.tenantId, input.job.id),
  )
  if (jobScoped) {
    return jobScoped
  }

  if (!input.legacyIdempotencyKey) {
    return null
  }

  const legacy = await findWmInstanceIdByIdempotencyKey(
    input.tenantId,
    input.legacyIdempotencyKey,
  )
  if (!legacy) {
    return null
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: legacy,
  })
  if (!wm || wm.status.toUpperCase() !== `COMPLETED`) {
    return legacy
  }

  const sideEffects = await ingestJobHasCorpusSideEffects(input.tenantId, input.job)
  if (
    isIngestPipelineMateriallyComplete({
      payload,
      hasSourceDocument: sideEffects.hasSourceDocument,
      ingestChunkCount: sideEffects.ingestChunkCount,
    })
  ) {
    return legacy
  }

  return null
}

async function resolveLinkedWmInstanceIdForPageJob(input: {
  tenantId: string
  job: {
    id: string
    ingestArtifactId?: string | null
    payload?: unknown
  }
  /** Legacy URL-scoped key (`ingest:page:…`) wrongly used as WM idempotency before job-scoped keys. */
  legacyIdempotencyKey?: string | null
}): Promise<string | null> {
  const payload = readJobPayload(input.job)
  const fromPayload =
    typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null
  if (fromPayload) {
    return fromPayload
  }

  const jobScoped = await findWmInstanceIdByIdempotencyKey(
    input.tenantId,
    buildPageWmIdempotencyKey(input.tenantId, input.job.id),
  )
  if (jobScoped) {
    return jobScoped
  }

  if (!input.legacyIdempotencyKey) {
    return null
  }

  const legacy = await findWmInstanceIdByIdempotencyKey(
    input.tenantId,
    input.legacyIdempotencyKey,
  )
  if (!legacy) {
    return null
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: legacy,
  })
  if (!wm || wm.status.toUpperCase() !== `COMPLETED`) {
    return legacy
  }

  const sideEffects = await ingestJobHasCorpusSideEffects(input.tenantId, input.job)
  if (
    isIngestPipelineMateriallyComplete({
      payload,
      hasSourceDocument: sideEffects.hasSourceDocument,
      ingestChunkCount: sideEffects.ingestChunkCount,
    })
  ) {
    return legacy
  }

  return null
}

async function startWmWithHollowRecovery(input: {
  tenantId: string
  userId: string
  definitionKey: typeof KNOWLEDGE_INGEST_FILE_DEFINITION_KEY | typeof KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY
  primaryIdempotencyKey: string
  buildRecoveryIdempotencyKey: () => string
  inputPayloadJson: Record<string, unknown>
  job: { id: string; ingestArtifactId?: string | null }
}): Promise<
  | {
      ok: true
      instanceId: string
      deduped: boolean
      recovered: boolean
      hollowRecovery: boolean
    }
  | {
      ok: false
      wmConfigured: boolean
      reason: `wm_not_configured` | `wm_start_timeout` | `wm_start_failed`
    }
> {
  const tryStart = async (
    idempotencyKey: string,
  ): Promise<
    | {
        ok: true
        instanceId: string
        deduped: boolean
        recovered: boolean
      }
    | {
        ok: false
        wmConfigured: boolean
        reason: `wm_not_configured` | `wm_start_timeout` | `wm_start_failed`
      }
  > => {
    const startResult = await startKnowledgeWorkflowInstance({
      tenantId: input.tenantId,
      userId: input.userId,
      definitionKey: input.definitionKey,
      idempotencyKey,
      inputPayloadJson: input.inputPayloadJson,
    })

    const resolved = await resolveWmInstanceIdForJob({
      tenantId: input.tenantId,
      idempotencyKey,
      startResult,
    })
    if (!resolved) {
      const reason =
        startResult === null
          ? (`wm_not_configured` as const)
          : startResult.reason === `network_error`
            ? (`wm_start_timeout` as const)
            : (`wm_start_failed` as const)
      return {
        ok: false,
        wmConfigured: startResult !== null,
        reason,
      }
    }

    return { ok: true, ...resolved }
  }

  const primary = await tryStart(input.primaryIdempotencyKey)
  if (!primary.ok) {
    return primary
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: primary.instanceId,
  })
  if (!isHollowCompletedWmInstance(wm)) {
    return {
      ok: true,
      instanceId: primary.instanceId,
      deduped: primary.deduped,
      recovered: primary.recovered,
      hollowRecovery: false,
    }
  }

  const sideEffects = await ingestJobHasCorpusSideEffects(input.tenantId, input.job)
  if (
    isIngestPipelineMateriallyComplete({
      payload: {},
      hasSourceDocument: sideEffects.hasSourceDocument,
      ingestChunkCount: sideEffects.ingestChunkCount,
    })
  ) {
    return {
      ok: true,
      instanceId: primary.instanceId,
      deduped: primary.deduped,
      recovered: primary.recovered,
      hollowRecovery: false,
    }
  }

  const recovery = await tryStart(input.buildRecoveryIdempotencyKey())
  if (!recovery.ok) {
    return {
      ok: true,
      instanceId: primary.instanceId,
      deduped: primary.deduped,
      recovered: primary.recovered,
      hollowRecovery: false,
    }
  }

  return {
    ok: true,
    instanceId: recovery.instanceId,
    deduped: recovery.deduped,
    recovered: recovery.recovered,
    hollowRecovery: true,
  }
}

async function startFileWmWithHollowRecovery(input: {
  tenantId: string
  userId: string
  job: {
    id: string
    userId: string
    ingestArtifactId?: string | null
    correlationId: string
  }
}): Promise<
  | {
      ok: true
      instanceId: string
      deduped: boolean
      recovered: boolean
      hollowRecovery: boolean
    }
  | {
      ok: false
      wmConfigured: boolean
      reason: `wm_not_configured` | `wm_start_timeout` | `wm_start_failed`
    }
> {
  return startWmWithHollowRecovery({
    tenantId: input.tenantId,
    userId: input.userId,
    definitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
    primaryIdempotencyKey: buildFileWmIdempotencyKey(input.tenantId, input.job.id),
    buildRecoveryIdempotencyKey: () =>
      buildFileWmRecoveryIdempotencyKey(input.tenantId, input.job.id),
    job: input.job,
    inputPayloadJson: {
      tenantId: input.tenantId,
      userId: input.userId,
      ingestJobId: input.job.id,
      ingestArtifactId: input.job.ingestArtifactId ?? undefined,
      correlationId: input.job.correlationId,
    },
  })
}

async function startPageWmWithHollowRecovery(input: {
  tenantId: string
  userId: string
  job: {
    id: string
    userId: string
    ingestArtifactId?: string | null
    correlationId: string
    parentJobId?: string | null
    payload?: unknown
  }
}): Promise<
  | {
      ok: true
      instanceId: string
      deduped: boolean
      recovered: boolean
      hollowRecovery: boolean
    }
  | {
      ok: false
      wmConfigured: boolean
      reason: `wm_not_configured` | `wm_start_timeout` | `wm_start_failed`
    }
> {
  const payload = readJobPayload(input.job)
  return startWmWithHollowRecovery({
    tenantId: input.tenantId,
    userId: input.userId,
    definitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
    primaryIdempotencyKey: buildPageWmIdempotencyKey(input.tenantId, input.job.id),
    buildRecoveryIdempotencyKey: () =>
      buildPageWmRecoveryIdempotencyKey(input.tenantId, input.job.id),
    job: input.job,
    inputPayloadJson: {
      tenantId: input.tenantId,
      userId: input.userId,
      ingestJobId: input.job.id,
      pageUrl: payload.pageUrl,
      canonicalUrl: payload.canonicalUrl,
      correlationId: input.job.correlationId,
      parentJobId: input.job.parentJobId,
      knowledgeCollectionId: payload.knowledgeCollectionId,
    },
  })
}

function isHollowCompletedWmInstance(wm: WmInstanceStatus | null): boolean {
  return Boolean(wm && wm.status.toUpperCase() === `COMPLETED`)
}

/**
 * Materializes corpus rows when I7 load finished but I8 handoff was skipped or faked
 * (e.g. remote agent-runtime workers completing WM steps via LLM without calling knowledge-source).
 */
export async function reconcileIngestHandoffForJob(input: {
  tenantId: string
  jobId: string
  enqueueWorkflows?: boolean
}): Promise<
  | { reconciled: false; reason: string; job: unknown }
  | {
      reconciled: true
      job: unknown
      sourceDocumentId: string
      chunkCount: number
      reused: boolean
    }
> {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
  })
  if (!job) {
    throw new Error(`Ingest job not found`)
  }

  if (job.ingestArtifactId) {
    const existing = await client.askbSourceDocument.findFirst({
      where: {
        tenantId: input.tenantId,
        ingestArtifactId: job.ingestArtifactId,
      },
      select: { id: true },
    })
    if (existing) {
      return { reconciled: false, reason: `source_document_exists`, job }
    }
  }

  const ingestChunkCount = await client.askbIngestChunk.count({
    where: { tenantId: input.tenantId, ingestJobId: job.id },
  })
  if (ingestChunkCount === 0) {
    return { reconciled: false, reason: `no_ingest_chunks`, job }
  }

  const handoff = await runIngestHandoff({
    tenantId: input.tenantId,
    userId: job.userId,
    ingestJobId: job.id,
    enqueueWorkflows: input.enqueueWorkflows ?? true,
  })

  const payload =
    typeof job.payload === `object` && job.payload
      ? (job.payload as Record<string, unknown>)
      : {}

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: `COMPLETED`,
      payload: {
        ...payload,
        stage: `handed_off`,
        sourceDocumentId: handoff.sourceDocument.id,
        chunkCount: handoff.sourceChunks.length,
      },
      completedAt: new Date(),
    },
  })

  return {
    reconciled: true,
    job: updated,
    sourceDocumentId: handoff.sourceDocument.id,
    chunkCount: handoff.sourceChunks.length,
    reused: handoff.reused ?? false,
  }
}

async function resolveWmInstanceIdForJob(input: {
  tenantId: string
  idempotencyKey: string
  startResult: Awaited<ReturnType<typeof startKnowledgeWorkflowInstance>>
}): Promise<{ instanceId: string; deduped: boolean; recovered: boolean } | null> {
  if (input.startResult?.instanceId && input.startResult.accepted) {
    return {
      instanceId: input.startResult.instanceId,
      deduped: input.startResult.deduped === true,
      recovered: false,
    }
  }

  const recoveredId = await findWmInstanceIdByIdempotencyKey(
    input.tenantId,
    input.idempotencyKey,
  )
  if (!recoveredId) {
    return null
  }

  return {
    instanceId: recoveredId,
    deduped: true,
    recovered: true,
  }
}

/**
 * Starts `knowledge.ingest.file` for an existing ingest job row.
 */
export async function startFileIngestWorkflowForJob(input: {
  tenantId: string
  jobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
  })
  if (!job) {
    throw new Error(`Ingest job not found`)
  }

  const resolved = await startFileWmWithHollowRecovery({
    tenantId: input.tenantId,
    userId: job.userId,
    job,
  })

  if (!resolved.ok) {
    return {
      started: false as const,
      job,
      wmConfigured: resolved.wmConfigured,
      reason: resolved.reason,
    }
  }

  const existingPayload = readJobPayload(job)
  const payload = {
    ...existingPayload,
    wmInstanceId: resolved.instanceId,
    wmDefinitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
    stage: existingPayload.stage === TERMINAL_INGEST_STAGE ? TERMINAL_INGEST_STAGE : `wm_started`,
    ...(resolved.hollowRecovery ? { wmHollowRecoveryAt: new Date().toISOString() } : {}),
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: `RUNNING`,
      payload,
      startedAt: job.startedAt ?? new Date(),
      completedAt: null,
      errorMessage: null,
    },
  })

  return {
    started: true as const,
    job: updated,
    wmInstanceId: resolved.instanceId,
    wmConfigured: true,
    deduped: resolved.deduped,
    recovered: resolved.recovered,
    hollowRecovery: resolved.hollowRecovery,
  }
}

export async function autoAdvanceFileIngestForJob(input: {
  tenantId: string
  jobId: string
}): Promise<{
  stage: string
  ranLoad: boolean
  ranHandoff: boolean
  chunkCount: number
  sourceDocumentId?: string
}> {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
  })
  if (!job) {
    throw new Error(`Ingest job not found`)
  }
  if (job.jobType !== `INGEST_FILE`) {
    return {
      stage: String(readJobPayload(job).stage ?? `unsupported_job_type`),
      ranLoad: false,
      ranHandoff: false,
      chunkCount: 0,
    }
  }

  const payload = readJobPayload(job)
  const sideEffects = await ingestJobHasCorpusSideEffects(input.tenantId, job)
  if (
    isIngestPipelineMateriallyComplete({
      payload,
      hasSourceDocument: sideEffects.hasSourceDocument,
      ingestChunkCount: sideEffects.ingestChunkCount,
    })
  ) {
    return {
      stage: String(payload.stage ?? TERMINAL_INGEST_STAGE),
      ranLoad: false,
      ranHandoff: false,
      chunkCount: sideEffects.ingestChunkCount,
      sourceDocumentId:
        typeof payload.sourceDocumentId === `string`
          ? payload.sourceDocumentId
          : undefined,
    }
  }

  const stage = typeof payload.stage === `string` ? payload.stage : ``
  if (stage !== `transformed`) {
    return {
      stage: stage || `waiting_for_transform`,
      ranLoad: false,
      ranHandoff: false,
      chunkCount: sideEffects.ingestChunkCount,
    }
  }

  let ingestTransformId =
    typeof payload.ingestTransformId === `string` ? payload.ingestTransformId : undefined
  if (!ingestTransformId) {
    const latest = await client.askbIngestTransform.findFirst({
      where: {
        tenantId: input.tenantId,
        ingestJobId: job.id,
      },
      orderBy: { createdAt: `desc` },
      select: { id: true },
    })
    ingestTransformId = latest?.id
  }
  if (!ingestTransformId) {
    return {
      stage: `transformed`,
      ranLoad: false,
      ranHandoff: false,
      chunkCount: sideEffects.ingestChunkCount,
    }
  }

  const loaded = await runIngestLoad({
    tenantId: input.tenantId,
    userId: job.userId,
    ingestJobId: job.id,
    ingestTransformId,
  })
  const handoff = await runIngestHandoff({
    tenantId: input.tenantId,
    userId: job.userId,
    ingestJobId: job.id,
    enqueueWorkflows: true,
  })

  return {
    stage: TERMINAL_INGEST_STAGE,
    ranLoad: true,
    ranHandoff: true,
    chunkCount: loaded.chunkCount,
    sourceDocumentId: handoff.sourceDocument.id,
  }
}

/**
 * Syncs ingest job status from the linked WM instance (status hook).
 */
export async function syncIngestJobFromWmInstance(input: {
  tenantId: string
  jobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
  })
  if (!job) {
    throw new Error(`Ingest job not found`)
  }

  const payload = readJobPayload(job)
  let wmInstanceId: string | null = null

  if (job.jobType === `INGEST_FILE`) {
    wmInstanceId = await resolveLinkedWmInstanceIdForFileJob({
      tenantId: input.tenantId,
      job,
      legacyIdempotencyKey: job.idempotencyKey,
    })
  } else if (job.jobType === `INGEST_PAGE`) {
    wmInstanceId = await resolveLinkedWmInstanceIdForPageJob({
      tenantId: input.tenantId,
      job,
      legacyIdempotencyKey: job.idempotencyKey,
    })
  } else {
    wmInstanceId =
      typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null
    if (!wmInstanceId && job.idempotencyKey) {
      wmInstanceId = await findWmInstanceIdByIdempotencyKey(
        input.tenantId,
        job.idempotencyKey,
      )
    }
  }

  const defaultDefinitionKey =
    job.jobType === `INGEST_PAGE`
      ? KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY
      : KNOWLEDGE_INGEST_FILE_DEFINITION_KEY

  if (wmInstanceId && wmInstanceId !== payload.wmInstanceId) {
    await client.askbIngestJob.update({
      where: { id: job.id },
      data: {
        payload: {
          ...payload,
          wmInstanceId,
          wmDefinitionKey:
            typeof payload.wmDefinitionKey === `string`
              ? payload.wmDefinitionKey
              : defaultDefinitionKey,
        },
      },
    })
    payload.wmInstanceId = wmInstanceId
  }

  if (!wmInstanceId) {
    return { job, synced: false as const, reason: `no_wm_instance` }
  }

  let crawlCheckpoint: {
    pagesCompleted?: number
    pagesQueued?: number
    status?: string
  } | null = null

  if (job.jobType === `INGEST_SITE_CRAWL`) {
    crawlCheckpoint = await client.askbIngestCrawlCheckpoint.findUnique({
      where: { parentJobId: job.id },
      select: { pagesCompleted: true, pagesQueued: true, status: true },
    })
    const checkpointStatus = crawlCheckpoint?.status
    if (
      checkpointStatus === `ingesting` ||
      checkpointStatus === `fan_out_complete` ||
      payload.stage === `ingesting_pages`
    ) {
      await reconcileSiteCrawlWmAfterFanOut({
        tenantId: input.tenantId,
        parentJobId: job.id,
        wmInstanceId,
        correlationId: job.correlationId,
        pagesQueued:
          crawlCheckpoint?.pagesQueued ??
          (typeof payload.pagesQueued === `number` ? payload.pagesQueued : undefined),
      })
    }
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: wmInstanceId,
  })

  if (!wm) {
    return { job, synced: false as const, reason: `wm_unreachable` }
  }

  let mapped = mapWmStatusToJobStatus(wm.status)
  let hollowWmCompletion = false

  if (mapped === `COMPLETED`) {
    if (job.jobType === `INGEST_SITE_CRAWL`) {
      const pagesCompleted = crawlCheckpoint?.pagesCompleted ?? 0
      const pagesQueued = crawlCheckpoint?.pagesQueued ?? 0
      if (pagesQueued > 0 && pagesCompleted < pagesQueued) {
        mapped = `RUNNING`
      }
    } else {
      const sideEffects = await ingestJobHasCorpusSideEffects(input.tenantId, job)
      if (
        !isIngestPipelineMateriallyComplete({
          payload,
          hasSourceDocument: sideEffects.hasSourceDocument,
          ingestChunkCount: sideEffects.ingestChunkCount,
        })
      ) {
        mapped = `RUNNING`
        hollowWmCompletion = true
      }
    }
  }

  if (job.jobType === `INGEST_PAGE` && mapped === `COMPLETED`) {
    await recordCrawlPageJobCompletion({
      tenantId: input.tenantId,
      pageJobId: job.id,
    })
  }

  const nextPayload = {
    ...payload,
    wmStatus: wm.status,
    wmCurrentStepId: wm.currentStepId,
    wmSyncedAt: new Date().toISOString(),
    ...(hollowWmCompletion
      ? {
          wmHollowCompletion: true,
          wmHollowCompletionAt: new Date().toISOString(),
        }
      : { wmHollowCompletion: false }),
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: mapped,
      payload: nextPayload,
      ...(mapped === `COMPLETED` ? { completedAt: new Date() } : {}),
      ...(mapped === `FAILED`
        ? { completedAt: new Date(), errorMessage: `WM instance ${wm.status}` }
        : {}),
      ...(mapped === `RUNNING` && hollowWmCompletion
        ? { completedAt: null, errorMessage: null }
        : {}),
    },
  })

  return {
    job: updated,
    synced: true as const,
    wm,
    ...(hollowWmCompletion ? { hollowWmCompletion: true as const } : {}),
  }
}

/**
 * Starts `knowledge.ingest.page` for a child page job (I3 fan-out).
 */
export async function startPageIngestWorkflowForJob(input: {
  tenantId: string
  jobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
  })
  if (!job) {
    throw new Error(`Ingest job not found`)
  }

  const payload = readJobPayload(job)

  const resolved = await startPageWmWithHollowRecovery({
    tenantId: input.tenantId,
    userId: job.userId,
    job,
  })

  if (!resolved.ok) {
    return {
      started: false as const,
      job,
      wmConfigured: resolved.wmConfigured,
      reason: resolved.reason,
    }
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: `RUNNING`,
      payload: {
        ...payload,
        wmInstanceId: resolved.instanceId,
        wmDefinitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
        stage: payload.stage === TERMINAL_INGEST_STAGE ? TERMINAL_INGEST_STAGE : `wm_started`,
        wmHollowCompletion: false,
        ...(resolved.hollowRecovery ? { wmHollowRecoveryAt: new Date().toISOString() } : {}),
      },
      startedAt: job.startedAt ?? new Date(),
      completedAt: null,
      errorMessage: null,
    },
  })

  return {
    started: true as const,
    job: updated,
    wmInstanceId: resolved.instanceId,
    wmConfigured: true,
    deduped: resolved.deduped,
    recovered: resolved.recovered,
    hollowRecovery: resolved.hollowRecovery,
  }
}
