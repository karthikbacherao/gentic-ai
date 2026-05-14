import { createHash, randomUUID } from 'node:crypto';

type WorkflowManagerClientConfig = {
  baseUrl: string;
  bearer?: string;
  timeoutMs: number;
};

type WorkflowManagerDurableConfig = {
  maxAttempts: number;
  baseBackoffMs: number;
  reconcileStatus: boolean;
  pollMaxAttempts: number;
  pollIntervalMs: number;
};

export type WorkflowManagerStartMemoryEventRequest = {
  event: Record<string, unknown>;
  envelope?: {
    idempotencyKey: string;
    emittedAt: string;
    source: 'agent-mem';
    attempt: number;
    maxAttempts: number;
  };
};

export type WorkflowManagerStartMemoryEventResponse = {
  instanceId: string;
  accepted: boolean;
};

export type WorkflowManagerRegisterDefinitionRequest = {
  /** Required for **`POST /api/v1/definitions`** when not inferable from env (see **`resolveWmTenantId`**). */
  tenantId?: string;
  key: string;
  version: string;
  displayName?: string;
  schema?: Record<string, unknown>;
  steps?: Array<Record<string, unknown>>;
  /** When using WM **v1**, persisted as **`sourceMarkdown`** (defaults to **`AGENT_MEM_INGEST_WORKFLOW_MARKDOWN`**). */
  sourceMarkdown?: string | null;
};

export type WorkflowManagerRegisterDefinitionResponse = {
  definitionId: string;
  key: string;
  version: string;
};

export type WorkflowManagerInstanceStatus = {
  instanceId: string;
  status: string;
};

export type WorkflowManagerDefinitionSummary = {
  definitionId: string;
  key: string;
  version: string;
  status?: string;
};

export type WorkflowManagerMemoryDefinitionRegistrationStatus = {
  wmConfigured: boolean;
  definitionKey: string;
  definitionVersion: string;
  registrationCached: boolean;
};

export type WorkflowManagerDurableStartResult = {
  configured: boolean;
  accepted: boolean;
  attempts: number;
  instanceId?: string;
  terminalStatus?: string;
};

const DEFAULT_MEM_EVENT_DEFINITION_KEY = 'agent-mem.events.ingest';
const DEFAULT_MEM_EVENT_DEFINITION_VERSION = 'v1';
const registrationCache = new Map<string, Promise<boolean>>();

/** Minimal Markdown compiled by WM into a single sequential step (Gemini required on WM). */
export const AGENT_MEM_INGEST_WORKFLOW_MARKDOWN = `# AgentMem event ingress

1. **ingest_event** — Receive the AgentMem workflow envelope from instance \`inputPayloadJson\` and record it for downstream automation (Phase 1 control-plane stub).
`;

export type WorkflowManagerClient = {
  listDefinitions: () => Promise<WorkflowManagerDefinitionSummary[] | null>;
  getDefinition: (key: string, version: string, tenantId?: string) => Promise<WorkflowManagerDefinitionSummary | null>;
  registerDefinition: (
    req: WorkflowManagerRegisterDefinitionRequest,
  ) => Promise<WorkflowManagerRegisterDefinitionResponse | null>;
  startMemoryEvent: (
    req: WorkflowManagerStartMemoryEventRequest,
  ) => Promise<WorkflowManagerStartMemoryEventResponse | null>;
  getInstanceStatus: (instanceId: string, tenantId?: string | null) => Promise<WorkflowManagerInstanceStatus | null>;
};

function getMemoryEventDefinitionKeyVersion(): { key: string; version: string; cacheKey: string } {
  const key = process.env.AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_KEY?.trim() || DEFAULT_MEM_EVENT_DEFINITION_KEY;
  const version =
    process.env.AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_VERSION?.trim() || DEFAULT_MEM_EVENT_DEFINITION_VERSION;
  return { key, version, cacheKey: `${key}:${version}` };
}

function readWorkflowManagerClientConfig(): WorkflowManagerClientConfig | null {
  const baseUrl = process.env.AGENT_MEM_WORKFLOW_MANAGER_BASE_URL?.trim();
  if (!baseUrl) return null;
  const timeoutMs = Math.min(
    60_000,
    Math.max(1000, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_MANAGER_TIMEOUT_MS ?? '10000', 10) || 10_000),
  );
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    bearer: process.env.AGENT_MEM_WORKFLOW_MANAGER_BEARER?.trim() || undefined,
    timeoutMs,
  };
}

/** When set, v1 **`POST /definitions`** and **`POST /instances`** send **`X-WM-System-Registration`** (must match WM **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** — **W12**). */
function readAgentMemWorkflowManagerSystemRegistrationSecret(): string | undefined {
  const s = process.env.AGENT_MEM_WORKFLOW_MANAGER_SYSTEM_REGISTRATION_SECRET?.trim();
  return s && s.length > 0 ? s : undefined;
}

/** `v1` (default): **`/api/v1/*`** on **`apps/workflow-manager`**. `legacy`: pre-WaaS shim paths under **`/v1/workflows/*`**. */
export function readWorkflowManagerApiMode(): 'v1' | 'legacy' {
  const raw = process.env.AGENT_MEM_WORKFLOW_MANAGER_API_MODE?.trim().toLowerCase();
  return raw === 'legacy' ? 'legacy' : 'v1';
}

/**
 * When **`1`**, **`true`**, or **`yes`**: after a **configured** Workflow Manager client fails to accept
 * **`POST /api/v1/instances`** (including missing **`tenantId`** on v1), AgentMem **does not** fall back to
 * **`POST /jobs`** or **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`**. Use when WM is the sole control plane (**W14**).
 */
export function isAgentMemWorkflowWmStrictEgressEnabled(): boolean {
  const v = process.env.AGENT_MEM_WORKFLOW_WM_STRICT?.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/**
 * When **`1`** and **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** is set: after WM egress does not accept the event
 * (and strict mode is off), **do not** **`POST /jobs`** to agent-runtime (**W14** single-plane with WM + optional webhook).
 */
export function isAgentMemWorkflowSkipRuntimeWhenWmConfigured(): boolean {
  const v = process.env.AGENT_MEM_WORKFLOW_SKIP_RUNTIME_WHEN_WM_CONFIGURED?.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/**
 * When **`1`** and **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** is set: after WM egress does not accept the event
 * (and strict mode is off), **do not** call **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`** (**W14**).
 */
export function isAgentMemWorkflowSkipWebhookWhenWmConfigured(): boolean {
  const v = process.env.AGENT_MEM_WORKFLOW_SKIP_WEBHOOK_WHEN_WM_CONFIGURED?.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/** True when durable WM base URL is configured (v1 or legacy). */
export function isAgentMemWorkflowManagerBaseUrlConfigured(): boolean {
  return Boolean(readWorkflowManagerClientConfig());
}

/**
 * When **`1`**: after WM **`POST /api/v1/instances`** accepts, **`POST /api/v1/workflow-completions`** for the
 * bundled mem-ingest sequential step so instances advance without a separate dispatch worker (**W14**).
 */
export function isAgentMemWmAutoCompleteMemIngestStepEnabled(): boolean {
  const v = process.env.AGENT_MEM_WM_AUTO_COMPLETE_MEM_INGEST_STEP?.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/** Step id for **`AGENT_MEM_INGEST_WORKFLOW_MARKDOWN`** (compiler slug; override if Markdown changes). */
export function getAgentMemWmMemIngestStepId(): string {
  return process.env.AGENT_MEM_WM_MEM_INGEST_STEP_ID?.trim() || 'ingest_event';
}

/**
 * Tenant id used for **`POST /api/v1/definitions`** and **`POST /api/v1/instances`** when the caller does not pass one explicitly.
 */
export function resolveWmTenantId(explicitTenantId?: string | null): string | null {
  const a = explicitTenantId?.trim();
  if (a) return a;
  const b = process.env.AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID?.trim();
  if (b) return b;
  const c = process.env.AGENT_MEM_FIXED_TENANT_ID?.trim();
  if (c) return c;
  return null;
}

function readWorkflowManagerDurableConfig(): WorkflowManagerDurableConfig {
  const reconcileRaw = process.env.AGENT_MEM_WORKFLOW_MANAGER_RECONCILE_STATUS?.trim().toLowerCase();
  const reconcileStatus = reconcileRaw === '1' || reconcileRaw === 'true' || reconcileRaw === 'yes';
  return {
    maxAttempts: Math.min(
      8,
      Math.max(1, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_MANAGER_MAX_ATTEMPTS ?? '3', 10) || 3),
    ),
    baseBackoffMs: Math.min(
      10_000,
      Math.max(50, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_MANAGER_BASE_BACKOFF_MS ?? '250', 10) || 250),
    ),
    reconcileStatus,
    pollMaxAttempts: Math.min(
      20,
      Math.max(1, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_ATTEMPTS ?? '6', 10) || 6),
    ),
    pollIntervalMs: Math.min(
      5000,
      Math.max(100, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_INTERVAL_MS ?? '300', 10) || 300),
    ),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shortenIdempotencyKey(raw: string): string {
  const max = 240;
  if (raw.length <= max) return raw;
  const h = createHash('sha256').update(raw, 'utf8').digest('hex');
  return `${raw.slice(0, max - h.length - 1)}:${h}`;
}

function buildMemoryEventIdempotencyKey(event: Record<string, unknown>): string {
  const eventType = typeof event.eventType === 'string' ? event.eventType : 'event';
  const tenantId = typeof event.tenantId === 'string' ? event.tenantId : 'tenant';
  const nodeId = typeof event.nodeId === 'string' ? event.nodeId : '';
  const linkId = typeof event.linkId === 'string' ? event.linkId : '';
  const userId = typeof event.userId === 'string' ? event.userId : '';
  const ts = new Date().toISOString().slice(0, 16);
  const raw = ['agent-mem', eventType, tenantId, userId, nodeId || linkId, ts].filter(Boolean).join(':');
  return shortenIdempotencyKey(raw);
}

function normalizeWmInstanceStatus(status: string): string {
  return status.trim().toLowerCase();
}

function isTerminalWorkflowStatus(status: string): boolean {
  const s = normalizeWmInstanceStatus(status);
  return [
    'completed',
    'succeeded',
    'success',
    'failed',
    'cancelled',
    'canceled',
    'terminated',
    'timed_out',
    'interrupted',
    'compensating',
    'paused',
  ].includes(s);
}

async function reconcileWorkflowInstanceTerminalStatus(
  client: WorkflowManagerClient,
  instanceId: string,
  cfg: WorkflowManagerDurableConfig,
  tenantId?: string | null,
): Promise<string | undefined> {
  for (let i = 0; i < cfg.pollMaxAttempts; i++) {
    const status = await client.getInstanceStatus(instanceId, tenantId);
    if (status?.status && isTerminalWorkflowStatus(status.status)) {
      return normalizeWmInstanceStatus(status.status);
    }
    if (i < cfg.pollMaxAttempts - 1) await sleep(cfg.pollIntervalMs);
  }
  return undefined;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ac.signal });
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}

function buildAuthHeaders(cfg: WorkflowManagerClientConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'agent-mem/workflow-manager-client',
  };
  if (cfg.bearer) headers.Authorization = `Bearer ${cfg.bearer}`;
  return headers;
}

/**
 * **`POST /api/v1/workflow-completions`** (v1 + Bearer) for **`STEP_COMPLETED`** — used after async mem work
 * or auto-complete of the ingest step (**W14**).
 */
export async function postWorkflowManagerStepCompletedIfConfigured(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
  executionStatus?: 'succeeded';
  completionDedupeKey?: string;
  actorType?: 'system' | 'executor';
  payloadJson?: Record<string, unknown>;
  /** Propagates to WM **`X-Correlation-Id`** for logs / metrics (**W14** / **W16**). */
  correlationId?: string;
}): Promise<boolean> {
  if (readWorkflowManagerApiMode() !== 'v1') return false;
  const cfg = readWorkflowManagerClientConfig();
  if (!cfg) return false;
  const dedupe =
    params.completionDedupeKey?.trim() ||
    `agent-mem:${params.instanceId}:${params.stepId}`;
  const hdr = buildAuthHeaders(cfg);
  const correlation = params.correlationId?.trim();
  if (correlation) {
    hdr['X-Correlation-Id'] = correlation.slice(0, 256);
  }
  const res = await fetchJsonWithTimeout(
    `${cfg.baseUrl}/api/v1/workflow-completions`,
    {
      method: 'POST',
      headers: hdr,
      body: JSON.stringify({
        tenantId: params.tenantId,
        instanceId: params.instanceId,
        type: 'STEP_COMPLETED',
        stepId: params.stepId,
        actorType: params.actorType ?? 'system',
        executionStatus: params.executionStatus ?? 'succeeded',
        completionDedupeKey: dedupe,
        ...(params.payloadJson ? { payloadJson: params.payloadJson } : {}),
      }),
    },
    cfg.timeoutMs,
  );
  if (!res.ok) {
    console.warn(
      `[agent-mem] workflow-completions HTTP ${res.status} for instance ${params.instanceId} step ${params.stepId}`,
    );
    return false;
  }
  return true;
}

function createLegacyWorkflowManagerClient(cfg: WorkflowManagerClientConfig): WorkflowManagerClient {
  const headers = buildAuthHeaders(cfg);

  return {
    async listDefinitions(): Promise<WorkflowManagerDefinitionSummary[] | null> {
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/definitions`,
        { method: 'GET', headers },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const rawItems = (res.body as { items?: unknown }).items;
      if (!Array.isArray(rawItems)) return null;
      const out: WorkflowManagerDefinitionSummary[] = [];
      for (const item of rawItems) {
        if (!item || typeof item !== 'object') continue;
        const i = item as Record<string, unknown>;
        if (
          typeof i.definitionId === 'string' &&
          typeof i.key === 'string' &&
          typeof i.version === 'string'
        ) {
          out.push({
            definitionId: i.definitionId,
            key: i.key,
            version: i.version,
            ...(typeof i.status === 'string' ? { status: i.status } : {}),
          });
        }
      }
      return out;
    },
    async getDefinition(
      key: string,
      version: string,
      _tenantId?: string,
    ): Promise<WorkflowManagerDefinitionSummary | null> {
      const k = encodeURIComponent(key);
      const v = encodeURIComponent(version);
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/definitions/${k}/versions/${v}`,
        { method: 'GET', headers },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as Partial<WorkflowManagerDefinitionSummary>;
      if (
        typeof body.definitionId !== 'string' ||
        typeof body.key !== 'string' ||
        typeof body.version !== 'string'
      ) {
        return null;
      }
      return {
        definitionId: body.definitionId,
        key: body.key,
        version: body.version,
        ...(typeof body.status === 'string' ? { status: body.status } : {}),
      };
    },
    async registerDefinition(
      req: WorkflowManagerRegisterDefinitionRequest,
    ): Promise<WorkflowManagerRegisterDefinitionResponse | null> {
      const legacyBody = {
        key: req.key,
        version: req.version,
        ...(req.displayName ? { displayName: req.displayName } : {}),
        ...(req.schema ? { schema: req.schema } : {}),
        ...(req.steps ? { steps: req.steps } : {}),
      };
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/definitions:register`,
        { method: 'POST', headers, body: JSON.stringify(legacyBody) },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as Partial<WorkflowManagerRegisterDefinitionResponse>;
      if (
        typeof body.definitionId !== 'string' ||
        typeof body.key !== 'string' ||
        typeof body.version !== 'string'
      ) {
        return null;
      }
      return {
        definitionId: body.definitionId,
        key: body.key,
        version: body.version,
      };
    },
    async startMemoryEvent(req: WorkflowManagerStartMemoryEventRequest): Promise<WorkflowManagerStartMemoryEventResponse | null> {
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/memory-events:start`,
        { method: 'POST', headers, body: JSON.stringify(req) },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as Partial<WorkflowManagerStartMemoryEventResponse>;
      if (typeof body.instanceId !== 'string' || typeof body.accepted !== 'boolean') return null;
      return { instanceId: body.instanceId, accepted: body.accepted };
    },
    async getInstanceStatus(
      instanceId: string,
      _tenantId?: string | null,
    ): Promise<WorkflowManagerInstanceStatus | null> {
      const id = encodeURIComponent(instanceId);
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/instances/${id}`,
        { method: 'GET', headers },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as Partial<WorkflowManagerInstanceStatus>;
      if (typeof body.instanceId !== 'string' || typeof body.status !== 'string') return null;
      return { instanceId: body.instanceId, status: body.status };
    },
  };
}

function mapV1DefinitionRow(row: Record<string, unknown>): WorkflowManagerDefinitionSummary | null {
  if (
    typeof row.id !== 'string' ||
    typeof row.definitionKey !== 'string' ||
    typeof row.definitionVersion !== 'string'
  ) {
    return null;
  }
  return {
    definitionId: row.id,
    key: row.definitionKey,
    version: row.definitionVersion,
    ...(typeof row.status === 'string' ? { status: row.status } : {}),
  };
}

function createV1WorkflowManagerClient(cfg: WorkflowManagerClientConfig): WorkflowManagerClient {
  const sysReg = readAgentMemWorkflowManagerSystemRegistrationSecret();
  const headers: Record<string, string> = {
    ...buildAuthHeaders(cfg),
    ...(sysReg ? { 'X-WM-System-Registration': sysReg } : {}),
  };
  const base = `${cfg.baseUrl}/api/v1`;

  return {
    async listDefinitions(): Promise<WorkflowManagerDefinitionSummary[] | null> {
      const res = await fetchJsonWithTimeout(`${base}/definitions`, { method: 'GET', headers }, cfg.timeoutMs);
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const raw = (res.body as { definitions?: unknown }).definitions;
      if (!Array.isArray(raw)) return null;
      const out: WorkflowManagerDefinitionSummary[] = [];
      for (const item of raw) {
        if (!item || typeof item !== 'object') continue;
        const m = mapV1DefinitionRow(item as Record<string, unknown>);
        if (m) out.push(m);
      }
      return out;
    },
    async getDefinition(key: string, version: string, tenantId?: string): Promise<WorkflowManagerDefinitionSummary | null> {
      const res = await fetchJsonWithTimeout(`${base}/definitions`, { method: 'GET', headers }, cfg.timeoutMs);
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const raw = (res.body as { definitions?: unknown }).definitions;
      if (!Array.isArray(raw)) return null;
      const wantTenant = tenantId?.trim();
      for (const item of raw) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        if (row.definitionKey !== key || row.definitionVersion !== version) continue;
        if (wantTenant && row.tenantId !== wantTenant) continue;
        return mapV1DefinitionRow(row);
      }
      return null;
    },
    async registerDefinition(
      req: WorkflowManagerRegisterDefinitionRequest,
    ): Promise<WorkflowManagerRegisterDefinitionResponse | null> {
      const tenantId = resolveWmTenantId(req.tenantId) ?? req.tenantId?.trim();
      if (!tenantId) return null;

      const sourceMarkdown = (req.sourceMarkdown ?? AGENT_MEM_INGEST_WORKFLOW_MARKDOWN).trim();
      const res = await fetchJsonWithTimeout(
        `${base}/definitions`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            tenantId,
            definitionKey: req.key,
            definitionVersion: req.version,
            workflowClass: 'SYSTEM',
            sourceMarkdown,
            status: 'PUBLISHED',
            inputFormat: 'markdown',
            compile: true,
            registrationSource: 'agent-mem',
          }),
        },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as { definition?: Record<string, unknown> };
      const def = body.definition;
      if (!def || typeof def !== 'object') return null;
      const m = mapV1DefinitionRow(def);
      if (!m) return null;
      return { definitionId: m.definitionId, key: m.key, version: m.version };
    },
    async startMemoryEvent(req: WorkflowManagerStartMemoryEventRequest): Promise<WorkflowManagerStartMemoryEventResponse | null> {
      const { key, version } = getMemoryEventDefinitionKeyVersion();
      const tenantId = resolveWmTenantId(typeof req.event.tenantId === 'string' ? req.event.tenantId : null);
      if (!tenantId) return null;

      const userId = typeof req.event.userId === 'string' ? req.event.userId : undefined;
      const inputPayloadJson = {
        ...req.event,
        ...(req.envelope ? { envelope: req.envelope } : {}),
      };

      const extraHeaders: Record<string, string> = { ...headers };
      if (req.envelope?.idempotencyKey) {
        extraHeaders['Idempotency-Key'] = shortenIdempotencyKey(req.envelope.idempotencyKey);
      }
      const trace =
        typeof req.event.traceId === 'string' && req.event.traceId.trim()
          ? req.event.traceId.trim()
          : (req.envelope?.emittedAt?.trim() ? req.envelope.emittedAt.trim().slice(0, 256) : randomUUID());
      extraHeaders['X-Correlation-Id'] = trace.slice(0, 256);

      const res = await fetchJsonWithTimeout(
        `${base}/instances`,
        {
          method: 'POST',
          headers: extraHeaders,
          body: JSON.stringify({
            tenantId,
            definitionKey: key,
            definitionVersion: version,
            userId,
            inputPayloadJson,
            registrationSource: 'agent-mem',
            ...(req.envelope?.idempotencyKey
              ? { idempotencyKey: shortenIdempotencyKey(req.envelope.idempotencyKey) }
              : {}),
          }),
        },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as { instance?: { id?: string } };
      const id = body.instance?.id;
      if (typeof id !== 'string' || !id) return null;
      return { instanceId: id, accepted: true };
    },
    async getInstanceStatus(instanceId: string, tenantId?: string | null): Promise<WorkflowManagerInstanceStatus | null> {
      const tid = resolveWmTenantId(tenantId);
      if (!tid) return null;
      const id = encodeURIComponent(instanceId);
      const res = await fetchJsonWithTimeout(
        `${base}/instances/${id}?tenantId=${encodeURIComponent(tid)}`,
        { method: 'GET', headers },
        cfg.timeoutMs,
      );
      if (!res.ok || !res.body || typeof res.body !== 'object') return null;
      const body = res.body as { instance?: { id?: string; status?: string } };
      const inst = body.instance;
      if (!inst || typeof inst.id !== 'string' || typeof inst.status !== 'string') return null;
      return { instanceId: inst.id, status: normalizeWmInstanceStatus(inst.status) };
    },
  };
}

/**
 * Typed Workflow Manager HTTP shim used until the canonical SDK is integrated.
 * Returns **`null`** when WM env is unset.
 *
 * **Default (`AGENT_MEM_WORKFLOW_MANAGER_API_MODE` unset or `v1`):** calls **`apps/workflow-manager`** **`/api/v1/*`** (WaaS).
 * Set **`AGENT_MEM_WORKFLOW_MANAGER_API_MODE=legacy`** to use pre-v1 **`/v1/workflows/*`** shim URLs.
 */
export function createWorkflowManagerClientFromEnv(): WorkflowManagerClient | null {
  const cfg = readWorkflowManagerClientConfig();
  if (!cfg) return null;
  return readWorkflowManagerApiMode() === 'legacy'
    ? createLegacyWorkflowManagerClient(cfg)
    : createV1WorkflowManagerClient(cfg);
}

/**
 * Best-effort start call; returns whether WM accepted the event.
 */
export async function startWorkflowManagerMemoryEventIfConfigured(event: Record<string, unknown>): Promise<boolean> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return false;
  const started = await client.startMemoryEvent({ event });
  if (!started || !started.accepted) {
    console.warn('[agent-mem] workflow manager start failed');
    return false;
  }
  return true;
}

/**
 * Durable WM event start:
 * - deterministic idempotency key
 * - bounded retries with exponential backoff
 * - envelope metadata for lifecycle observability
 */
export async function startWorkflowManagerMemoryEventDurableIfConfigured(
  event: Record<string, unknown>,
): Promise<boolean> {
  const out = await startWorkflowManagerMemoryEventDurableLifecycleIfConfigured(event);
  return out.accepted;
}

/**
 * Canonical durable lifecycle wrapper for WM:
 * - bounded retry at start
 * - idempotent envelope per event
 * - optional instance status reconciliation toward terminal states
 */
export async function startWorkflowManagerMemoryEventDurableLifecycleIfConfigured(
  event: Record<string, unknown>,
): Promise<WorkflowManagerDurableStartResult> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return { configured: false, accepted: false, attempts: 0 };

  if (readWorkflowManagerApiMode() === 'v1' && !resolveWmTenantId(typeof event.tenantId === 'string' ? event.tenantId : null)) {
    console.warn('[agent-mem] workflow manager v1: missing tenantId on event and AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID / AGENT_MEM_FIXED_TENANT_ID');
    return { configured: true, accepted: false, attempts: 0 };
  }

  const durable = readWorkflowManagerDurableConfig();
  const idempotencyKey = buildMemoryEventIdempotencyKey(event);
  const tenantForStatus =
    typeof event.tenantId === 'string' ? event.tenantId : resolveWmTenantId(null) ?? undefined;

  for (let attempt = 1; attempt <= durable.maxAttempts; attempt++) {
    const started = await client.startMemoryEvent({
      event,
      envelope: {
        idempotencyKey,
        emittedAt: new Date().toISOString(),
        source: 'agent-mem',
        attempt,
        maxAttempts: durable.maxAttempts,
      },
    });
    if (started?.accepted) {
      let terminalStatus: string | undefined;
      if (durable.reconcileStatus && started.instanceId) {
        terminalStatus = await reconcileWorkflowInstanceTerminalStatus(
          client,
          started.instanceId,
          durable,
          tenantForStatus,
        );
      }
      return {
        configured: true,
        accepted: true,
        attempts: attempt,
        instanceId: started.instanceId,
        ...(terminalStatus ? { terminalStatus } : {}),
      };
    }

    if (attempt < durable.maxAttempts) {
      const backoff = durable.baseBackoffMs * 2 ** (attempt - 1);
      await sleep(backoff);
    }
  }

  console.warn('[agent-mem] workflow manager durable start exhausted retries');
  return { configured: true, accepted: false, attempts: durable.maxAttempts };
}

/**
 * Best-effort status call; returns null when WM is not configured or response shape is invalid.
 * For **v1**, pass **`tenantId`** (or set **`AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID`** / **`AGENT_MEM_FIXED_TENANT_ID`**).
 */
export async function getWorkflowManagerInstanceStatusIfConfigured(
  instanceId: string,
  tenantId?: string | null,
): Promise<WorkflowManagerInstanceStatus | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.getInstanceStatus(instanceId, tenantId);
}

export async function listWorkflowManagerDefinitionsIfConfigured(): Promise<WorkflowManagerDefinitionSummary[] | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.listDefinitions();
}

export async function getWorkflowManagerDefinitionIfConfigured(
  key: string,
  version: string,
  tenantId?: string,
): Promise<WorkflowManagerDefinitionSummary | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.getDefinition(key, version, tenantId);
}

/**
 * Best-effort definition register call; returns definition metadata when accepted.
 */
export async function registerWorkflowDefinitionIfConfigured(
  req: WorkflowManagerRegisterDefinitionRequest,
): Promise<WorkflowManagerRegisterDefinitionResponse | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.registerDefinition(req);
}

function registrationCacheCompositeKey(tenantId: string, defCacheKey: string): string {
  return `${readWorkflowManagerApiMode()}:${tenantId}:${defCacheKey}`;
}

/**
 * Registers the memory-event definition once per process + tenant + key/version when WM is configured.
 * Pass **`tenantId`** from the outbound event when available; otherwise **`resolveWmTenantId()`** must succeed for **v1**.
 */
export async function ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured(
  tenantId?: string,
): Promise<boolean> {
  if (!readWorkflowManagerClientConfig()) return true;
  const { key, version, cacheKey } = getMemoryEventDefinitionKeyVersion();
  const tenant = resolveWmTenantId(tenantId);
  if (readWorkflowManagerApiMode() === 'v1' && !tenant) {
    console.warn(
      '[agent-mem] workflow manager v1: cannot register definition without tenantId on event and without AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID / AGENT_MEM_FIXED_TENANT_ID',
    );
    return false;
  }
  const regKey = registrationCacheCompositeKey(tenant ?? '_legacy_', cacheKey);

  const existing = registrationCache.get(regKey);
  if (existing) return existing;

  const pending = (async () => {
    const out = await registerWorkflowDefinitionIfConfigured({
      tenantId: tenant ?? undefined,
      key,
      version,
      displayName: 'AgentMem event ingress',
      steps: [{ id: 'ingest-event', kind: 'ingest_memory_event' }],
      sourceMarkdown: AGENT_MEM_INGEST_WORKFLOW_MARKDOWN,
    });
    if (!out) {
      registrationCache.delete(regKey);
      console.warn('[agent-mem] workflow manager definition register failed');
      return false;
    }
    return true;
  })();
  registrationCache.set(regKey, pending);
  return pending;
}

export function getWorkflowManagerMemoryDefinitionRegistrationStatus(): WorkflowManagerMemoryDefinitionRegistrationStatus {
  const cfg = readWorkflowManagerClientConfig();
  const { key, version, cacheKey } = getMemoryEventDefinitionKeyVersion();
  const tenant = resolveWmTenantId(undefined);
  const regKey = cfg ? registrationCacheCompositeKey(tenant ?? '_legacy_', cacheKey) : cacheKey;
  return {
    wmConfigured: !!cfg,
    definitionKey: key,
    definitionVersion: version,
    registrationCached: Boolean(cfg && registrationCache.has(regKey)),
  };
}
