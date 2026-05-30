/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/wm/knowledge-workflow-manager-client
 *
 * I4b WM client: register knowledge definitions and start/query instances.
 */

import {
  KNOWLEDGE_WM_DEFINITION_KEYS,
  KNOWLEDGE_WM_DEFINITION_VERSION,
  KNOWLEDGE_WM_MARKDOWN_BY_KEY,
  type KnowledgeWmDefinitionKey,
} from '@repo/lib/gentic/wm'

const REGISTRATION_SOURCE = `knowledge-source`

type WmClientConfig = {
  baseUrl: string
  bearer?: string
  systemRegistrationSecret?: string
  timeoutMs: number
}

export type WmInstanceStatus = {
  instanceId: string
  status: string
  definitionKey: string
  definitionVersion: string
  currentStepId?: string | null
}

export type StartKnowledgeWorkflowInstanceResult = {
  accepted: boolean
  instanceId?: string
  deduped?: boolean
  reason?: `http_error` | `network_error` | `missing_instance`
  httpStatus?: number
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
      Number.parseInt(process.env.KNOWLEDGE_INGEST_WM_TIMEOUT_MS ?? `60000`, 10) ||
        60_000,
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
  return (
    process.env.KNOWLEDGE_INGEST_WM_DEFINITION_VERSION?.trim() ||
    KNOWLEDGE_WM_DEFINITION_VERSION
  )
}

function buildHeaders(
  cfg: WmClientConfig,
  idempotencyKey?: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': `application/json`,
    'User-Agent': `knowledge-source/wm-client`,
  }
  if (cfg.bearer) {
    headers.Authorization = `Bearer ${cfg.bearer}`
  }
  if (cfg.systemRegistrationSecret) {
    headers[`X-WM-System-Registration`] = cfg.systemRegistrationSecret
  }
  if (idempotencyKey) {
    headers[`Idempotency-Key`] = idempotencyKey.slice(0, 256)
    headers[`X-Correlation-Id`] = idempotencyKey.slice(0, 256)
  }
  return headers
}

/**
 * Registers all Phase 1 knowledge WM definitions (idempotent upsert via WM API).
 */
export async function registerKnowledgeWorkflowDefinitions(input: {
  tenantId: string
}): Promise<{ configured: boolean; registered: Array<{ key: string; ok: boolean }> }> {
  const cfg = readWmClientConfig()
  if (!cfg) {
    return { configured: false, registered: [] }
  }

  const definitionVersion = resolveDefinitionVersion()
  const registered: Array<{ key: string; ok: boolean }> = []

  for (const definitionKey of KNOWLEDGE_WM_DEFINITION_KEYS) {
    const sourceMarkdown = KNOWLEDGE_WM_MARKDOWN_BY_KEY[definitionKey]
    if (!sourceMarkdown) {
      registered.push({ key: definitionKey, ok: false })
      continue
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

    try {
      const res = await fetch(`${cfg.baseUrl}/api/v1/definitions`, {
        method: `POST`,
        headers: buildHeaders(cfg),
        body: JSON.stringify({
          tenantId: input.tenantId,
          definitionKey,
          definitionVersion,
          workflowClass: `SYSTEM`,
          sourceMarkdown,
          status: `PUBLISHED`,
          inputFormat: `markdown`,
          compile: true,
          registrationSource: REGISTRATION_SOURCE,
        }),
        signal: controller.signal,
      })
      registered.push({ key: definitionKey, ok: res.ok })
    } catch {
      registered.push({ key: definitionKey, ok: false })
    } finally {
      clearTimeout(timeout)
    }
  }

  return { configured: true, registered }
}

/**
 * Starts a WM instance for a knowledge definition.
 */
export async function startKnowledgeWorkflowInstance(input: {
  tenantId: string
  userId: string
  definitionKey: KnowledgeWmDefinitionKey
  idempotencyKey: string
  inputPayloadJson: Record<string, unknown>
}): Promise<StartKnowledgeWorkflowInstanceResult | null> {
  const cfg = readWmClientConfig()
  if (!cfg) {
    return null
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/instances`, {
      method: `POST`,
      headers: buildHeaders(cfg, input.idempotencyKey),
      body: JSON.stringify({
        tenantId: input.tenantId,
        userId: input.userId,
        definitionKey: input.definitionKey,
        definitionVersion: resolveDefinitionVersion(),
        inputPayloadJson: input.inputPayloadJson,
        idempotencyKey: input.idempotencyKey.slice(0, 256),
        registrationSource: REGISTRATION_SOURCE,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      return {
        accepted: false,
        reason: `http_error`,
        httpStatus: res.status,
      }
    }

    const body = (await res.json()) as {
      instance?: { id?: string }
      deduped?: boolean
    }
    const instanceId = body.instance?.id
    if (typeof instanceId !== `string`) {
      return { accepted: false, reason: `missing_instance` }
    }
    return {
      instanceId,
      accepted: true,
      deduped: body.deduped === true,
    }
  } catch (error) {
    const aborted =
      error instanceof Error &&
      (error.name === `AbortError` || error.message.includes(`aborted`))
    return {
      accepted: false,
      reason: aborted ? `network_error` : `network_error`,
    }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Fetches durable WM instance status for ingest job sync hooks.
 */
export async function getKnowledgeWorkflowInstanceStatus(input: {
  tenantId: string
  instanceId: string
}): Promise<WmInstanceStatus | null> {
  const cfg = readWmClientConfig()
  if (!cfg) {
    return null
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

  try {
    const url = new URL(`${cfg.baseUrl}/api/v1/instances/${input.instanceId}`)
    url.searchParams.set(`tenantId`, input.tenantId)

    const res = await fetch(url.toString(), {
      method: `GET`,
      headers: buildHeaders(cfg),
      signal: controller.signal,
    })

    if (!res.ok) {
      return null
    }

    const body = (await res.json()) as {
      instance?: {
        id?: string
        status?: string
        definitionKey?: string
        definitionVersion?: string
        currentStepId?: string | null
      }
    }
    const instance = body.instance
    if (!instance?.id) {
      return null
    }

    return {
      instanceId: instance.id,
      status: instance.status ?? `UNKNOWN`,
      definitionKey: instance.definitionKey ?? ``,
      definitionVersion: instance.definitionVersion ?? ``,
      currentStepId: instance.currentStepId ?? null,
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
