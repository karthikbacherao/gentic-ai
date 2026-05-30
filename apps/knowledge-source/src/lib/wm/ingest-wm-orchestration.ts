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
} from '@/lib/wm/knowledge-workflow-manager-client'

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

  const idempotencyKey =
    job.idempotencyKey ??
    `ingest:wm:file:${input.tenantId}:${job.id}`

  const startResult = await startKnowledgeWorkflowInstance({
    tenantId: input.tenantId,
    userId: job.userId,
    definitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
    idempotencyKey,
    inputPayloadJson: {
      tenantId: input.tenantId,
      userId: job.userId,
      ingestJobId: job.id,
      ingestArtifactId: job.ingestArtifactId ?? undefined,
      correlationId: job.correlationId,
    },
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
      started: false as const,
      job,
      wmConfigured: startResult !== null,
      reason,
    }
  }

  const payload = {
    ...(typeof job.payload === `object` && job.payload ? job.payload : {}),
    wmInstanceId: resolved.instanceId,
    wmDefinitionKey: KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
    stage: `wm_started`,
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: `RUNNING`,
      payload,
      startedAt: job.startedAt ?? new Date(),
    },
  })

  return {
    started: true as const,
    job: updated,
    wmInstanceId: resolved.instanceId,
    wmConfigured: true,
    deduped: resolved.deduped,
    recovered: resolved.recovered,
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

  const payload =
    typeof job.payload === `object` && job.payload ? (job.payload as Record<string, unknown>) : {}
  let wmInstanceId =
    typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null

  if (!wmInstanceId && job.idempotencyKey) {
    wmInstanceId = await findWmInstanceIdByIdempotencyKey(
      input.tenantId,
      job.idempotencyKey,
    )
    if (wmInstanceId) {
      await client.askbIngestJob.update({
        where: { id: job.id },
        data: {
          payload: {
            ...payload,
            wmInstanceId,
            wmDefinitionKey:
              typeof payload.wmDefinitionKey === `string`
                ? payload.wmDefinitionKey
                : KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
          },
        },
      })
    }
  }

  if (!wmInstanceId) {
    return { job, synced: false as const, reason: `no_wm_instance` }
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: wmInstanceId,
  })

  if (!wm) {
    return { job, synced: false as const, reason: `wm_unreachable` }
  }

  const mapped = mapWmStatusToJobStatus(wm.status)
  const nextPayload = {
    ...payload,
    wmStatus: wm.status,
    wmCurrentStepId: wm.currentStepId,
    wmSyncedAt: new Date().toISOString(),
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: mapped,
      payload: nextPayload,
      ...(mapped === `COMPLETED` || mapped === `FAILED`
        ? { completedAt: new Date() }
        : {}),
      ...(mapped === `FAILED`
        ? { errorMessage: `WM instance ${wm.status}` }
        : {}),
    },
  })

  return {
    job: updated,
    synced: true as const,
    wm,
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

  const payload =
    typeof job.payload === `object` && job.payload
      ? (job.payload as Record<string, unknown>)
      : {}

  const idempotencyKey =
    job.idempotencyKey ?? `ingest:wm:page:${input.tenantId}:${job.id}`

  const startResult = await startKnowledgeWorkflowInstance({
    tenantId: input.tenantId,
    userId: job.userId,
    definitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
    idempotencyKey,
    inputPayloadJson: {
      tenantId: input.tenantId,
      userId: job.userId,
      ingestJobId: job.id,
      pageUrl: payload.pageUrl,
      canonicalUrl: payload.canonicalUrl,
      correlationId: job.correlationId,
      parentJobId: job.parentJobId,
      knowledgeCollectionId: payload.knowledgeCollectionId,
    },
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
      started: false as const,
      job,
      wmConfigured: startResult !== null,
      reason,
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
        stage: `wm_started`,
      },
      startedAt: job.startedAt ?? new Date(),
    },
  })

  return {
    started: true as const,
    job: updated,
    wmInstanceId: resolved.instanceId,
    wmConfigured: true,
    deduped: resolved.deduped,
    recovered: resolved.recovered,
  }
}
