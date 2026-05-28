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

  const started = await startKnowledgeWorkflowInstance({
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

  if (!started?.accepted || !started.instanceId) {
    return {
      started: false as const,
      job,
      wmConfigured: started !== null,
    }
  }

  const payload = {
    ...(typeof job.payload === `object` && job.payload ? job.payload : {}),
    wmInstanceId: started.instanceId,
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
    wmInstanceId: started.instanceId,
    wmConfigured: true,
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
  const wmInstanceId =
    typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null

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

  const started = await startKnowledgeWorkflowInstance({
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

  if (!started?.accepted || !started.instanceId) {
    return {
      started: false as const,
      job,
      wmConfigured: started !== null,
    }
  }

  const updated = await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: `RUNNING`,
      payload: {
        ...payload,
        wmInstanceId: started.instanceId,
        wmDefinitionKey: KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
        stage: `wm_started`,
      },
      startedAt: job.startedAt ?? new Date(),
    },
  })

  return {
    started: true as const,
    job: updated,
    wmInstanceId: started.instanceId,
    wmConfigured: true,
  }
}
