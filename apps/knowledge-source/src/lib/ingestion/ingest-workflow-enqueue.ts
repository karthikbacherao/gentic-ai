/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-workflow-enqueue
 *
 * Best-effort WM enqueue for I8 graph handoff and post-ingest lanes.
 */

const DEFAULT_DEFINITION_VERSION = `v1`
const REGISTRATION_SOURCE = `knowledge-source`

export const POST_HANDOFF_WORKFLOW_KEYS = [
  `knowledge.graph.project`,
  `knowledge.post.tag`,
  `knowledge.post.ner_re`,
  `knowledge.post.regions`,
  `knowledge.post.link_inference`,
  `knowledge.post.quality_gate`,
] as const

export type WorkflowEnqueueResult = {
  configured: boolean
  enqueued: Array<{
    definitionKey: string
    instanceId?: string
    accepted: boolean
    idempotencyKey: string
  }>
}

type WmClientConfig = {
  baseUrl: string
  bearer?: string
  systemRegistrationSecret?: string
  timeoutMs: number
}

/**
 * Enqueues post-handoff WM definitions for one source document.
 *
 * @param input - Tenant scope and corpus identifiers for payload.
 *
 * Invariants:
 *
 * - Fail-safe: returns partial results when WM is unset or start fails.
 * - Uses stable idempotency keys per tenant + source document + definition.
 */
export async function enqueuePostHandoffWorkflows(input: {
  tenantId: string
  userId: string
  sourceDocumentId: string
  ingestArtifactId: string
  ingestTransformId: string
  ingestJobId?: string | null
  documentClass: string
  knowledgeCollectionId?: string | null
}): Promise<WorkflowEnqueueResult> {

  const cfg = readWmClientConfig()
  if (!cfg) {
    return { configured: false, enqueued: [] }
  }

  const definitionVersion = resolveDefinitionVersion()
  const enqueued: WorkflowEnqueueResult[`enqueued`] = []

  for (const definitionKey of POST_HANDOFF_WORKFLOW_KEYS) {
    const idempotencyKey =
      `ingest:wm:${definitionKey}:${input.tenantId}:${input.sourceDocumentId}`

    const started = await startWmInstance(cfg, {
      tenantId: input.tenantId,
      userId: input.userId,
      definitionKey,
      definitionVersion,
      idempotencyKey,
      inputPayloadJson: {
        tenantId: input.tenantId,
        userId: input.userId,
        sourceDocumentId: input.sourceDocumentId,
        ingestArtifactId: input.ingestArtifactId,
        ingestTransformId: input.ingestTransformId,
        ingestJobId: input.ingestJobId ?? undefined,
        documentClass: input.documentClass,
        knowledgeCollectionId: input.knowledgeCollectionId ?? undefined,
      },
    })

    enqueued.push({
      definitionKey,
      instanceId: started?.instanceId,
      accepted: started?.accepted ?? false,
      idempotencyKey,
    })
  }

  return { configured: true, enqueued }
}

function readWmClientConfig(): WmClientConfig | null {
  const baseUrl =
    process.env.KNOWLEDGE_INGEST_WM_BASE_URL?.trim() ||
    process.env.WORKFLOW_MANAGER_BASE_URL?.trim()
  if (!baseUrl) {
    return null
  }

  const timeoutMs = Math.min(
    60_000,
    Math.max(
      1000,
      Number.parseInt(process.env.KNOWLEDGE_INGEST_WM_TIMEOUT_MS ?? `10000`, 10) ||
        10_000,
    ),
  )

  return {
    baseUrl: baseUrl.replace(/\/+$/, ``),
    bearer:
      process.env.KNOWLEDGE_INGEST_WM_BEARER?.trim() ||
      process.env.WORKFLOW_MANAGER_API_TOKEN?.trim(),
    systemRegistrationSecret:
      process.env.KNOWLEDGE_INGEST_WM_SYSTEM_REGISTRATION_SECRET?.trim(),
    timeoutMs,
  }
}

function resolveDefinitionVersion(): string {
  return process.env.KNOWLEDGE_INGEST_WM_DEFINITION_VERSION?.trim() ||
    DEFAULT_DEFINITION_VERSION
}

async function startWmInstance(
  cfg: WmClientConfig,
  input: {
    tenantId: string
    userId: string
    definitionKey: string
    definitionVersion: string
    idempotencyKey: string
    inputPayloadJson: Record<string, unknown>
  },
): Promise<{ instanceId?: string; accepted: boolean } | null> {

  const headers: Record<string, string> = {
    'Content-Type': `application/json`,
    'Idempotency-Key': input.idempotencyKey.slice(0, 256),
    'X-Correlation-Id': input.idempotencyKey.slice(0, 256),
  }
  if (cfg.bearer) {
    headers.Authorization = `Bearer ${cfg.bearer}`
  }
  if (cfg.systemRegistrationSecret) {
    headers[`X-WM-System-Registration`] = cfg.systemRegistrationSecret
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/instances`, {
      method: `POST`,
      headers,
      body: JSON.stringify({
        tenantId: input.tenantId,
        definitionKey: input.definitionKey,
        definitionVersion: input.definitionVersion,
        userId: input.userId,
        inputPayloadJson: input.inputPayloadJson,
        idempotencyKey: input.idempotencyKey.slice(0, 256),
        registrationSource: REGISTRATION_SOURCE,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      console.warn(
        `WM start failed for ${input.definitionKey}: HTTP ${res.status}`,
      )
      return { accepted: false }
    }

    const body = await res.json() as { instance?: { id?: string } }
    const instanceId = body.instance?.id
    return {
      instanceId: typeof instanceId === `string` ? instanceId : undefined,
      accepted: Boolean(instanceId),
    }
  } catch (error) {
    console.warn(`WM start error for ${input.definitionKey}`, error)
    return { accepted: false }
  } finally {
    clearTimeout(timeout)
  }
}
