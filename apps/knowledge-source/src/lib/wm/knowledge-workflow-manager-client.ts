/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/wm/knowledge-workflow-manager-client
 *
 * I4b WM client: register knowledge definitions and start/query instances.
 */

import {
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION,
  KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY,
  KNOWLEDGE_WM_DEFAULT_TENANT_ID,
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

let defaultRegistrationInFlight: Promise<{ configured: boolean; registered: Array<{ key: string; ok: boolean }> }> | null =
  null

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

function resolveDefinitionVersion(definitionKey?: KnowledgeWmDefinitionKey): string {
  if (definitionKey === KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY) {
    return (
      process.env.KNOWLEDGE_INGEST_SITE_CRAWL_WM_DEFINITION_VERSION?.trim() ||
      KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION
    )
  }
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

async function registerDefinitionsForTenant(input: {
  tenantId: string
  compile?: boolean
}): Promise<{ configured: boolean; registered: Array<{ key: string; ok: boolean }> }> {
  const cfg = readWmClientConfig()
  if (!cfg) {
    return { configured: false, registered: [] }
  }

  const definitionVersion = resolveDefinitionVersion(undefined)
  const registered: Array<{ key: string; ok: boolean }> = []

  for (const definitionKey of KNOWLEDGE_WM_DEFINITION_KEYS) {
    const sourceMarkdown = KNOWLEDGE_WM_MARKDOWN_BY_KEY[definitionKey]
    const compiledGraphJson = KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY[definitionKey]
    if (!sourceMarkdown || !compiledGraphJson) {
      registered.push({ key: definitionKey, ok: false })
      continue
    }

    const isSiteCrawl = definitionKey === KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY
    const version = isSiteCrawl
      ? KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION
      : definitionVersion

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

    try {
      const res = await fetch(`${cfg.baseUrl}/api/v1/definitions`, {
        method: `POST`,
        headers: buildHeaders(cfg),
        body: JSON.stringify({
          tenantId: input.tenantId,
          definitionKey,
          definitionVersion: version,
          workflowClass: `SYSTEM`,
          sourceMarkdown,
          status: `PUBLISHED`,
          inputFormat: `markdown`,
          compile: input.compile === true,
          compiledGraphJson,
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
 * Ensures pre-compiled default tenant bindings exist (idempotent, de-duped in-process).
 */
export async function ensureDefaultKnowledgeWmDefinitions(): Promise<{
  configured: boolean
  registered: Array<{ key: string; ok: boolean }>
}> {
  if (!defaultRegistrationInFlight) {
    defaultRegistrationInFlight = registerDefinitionsForTenant({
      tenantId: KNOWLEDGE_WM_DEFAULT_TENANT_ID,
      compile: false,
    }).finally(() => {
      defaultRegistrationInFlight = null
    })
  }
  return defaultRegistrationInFlight
}

/** Fire-and-forget default bindings — safe on hot paths (add website, tenant switch). */
export function scheduleDefaultKnowledgeWmDefinitions(): void {
  void ensureDefaultKnowledgeWmDefinitions().catch((error) => {
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`[wm-registration] default tenant bind failed: ${message}`)
  })
}

/**
 * Registers knowledge WM definitions.
 * Standard tenants use default pre-compiled bindings; per-tenant registration runs only
 * when `forceTenantRegistration` is set (admin KG schema customization).
 */
export async function registerKnowledgeWorkflowDefinitions(input: {
  tenantId: string
  forceTenantRegistration?: boolean
}): Promise<{ configured: boolean; registered: Array<{ key: string; ok: boolean }> }> {
  scheduleDefaultKnowledgeWmDefinitions()

  if (!input.forceTenantRegistration) {
    return { configured: true, registered: [] }
  }

  return registerDefinitionsForTenant({
    tenantId: input.tenantId,
    compile: false,
  })
}

/**
 * Starts a WM instance for a knowledge definition.
 */
export async function startKnowledgeWorkflowInstance(input: {
  tenantId: string
  userId: string
  definitionKey: KnowledgeWmDefinitionKey
  definitionVersion?: string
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
        definitionVersion:
          input.definitionVersion?.trim() || resolveDefinitionVersion(input.definitionKey),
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

export type CompleteKnowledgeWorkflowStepResult = {
  ok: boolean
  reason?: `not_configured` | `http_error` | `network_error`
  httpStatus?: number
}

/**
 * Posts STEP_COMPLETED so WM can advance past a sequential site-crawl step after KS auto-advance.
 */
export async function completeKnowledgeWorkflowStep(input: {
  tenantId: string
  instanceId: string
  stepId: string
  completionDedupeKey: string
  correlationId?: string
  payloadJson?: Record<string, unknown>
}): Promise<CompleteKnowledgeWorkflowStepResult> {
  const cfg = readWmClientConfig()
  if (!cfg) {
    return { ok: false, reason: `not_configured` }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs)

  try {
    const headers = buildHeaders(cfg, input.completionDedupeKey)
    if (input.correlationId?.trim()) {
      headers[`X-Correlation-Id`] = input.correlationId.trim().slice(0, 256)
    }

    const res = await fetch(`${cfg.baseUrl}/api/v1/workflow-completions`, {
      method: `POST`,
      headers,
      body: JSON.stringify({
        tenantId: input.tenantId,
        instanceId: input.instanceId,
        type: `STEP_COMPLETED`,
        stepId: input.stepId,
        actorType: `executor`,
        actorId: `knowledge-source`,
        executionStatus: `succeeded`,
        completionDedupeKey: input.completionDedupeKey.slice(0, 256),
        payloadJson: {
          source: `knowledge-source-site-crawl-reconcile`,
          ...(input.payloadJson ?? {}),
        },
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      return { ok: false, reason: `http_error`, httpStatus: res.status }
    }
    return { ok: true }
  } catch {
    return { ok: false, reason: `network_error` }
  } finally {
    clearTimeout(timeout)
  }
}
