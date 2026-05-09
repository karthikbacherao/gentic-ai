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
  key: string;
  version: string;
  displayName?: string;
  schema?: Record<string, unknown>;
  steps?: Array<Record<string, unknown>>;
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

function buildMemoryEventIdempotencyKey(event: Record<string, unknown>): string {
  const eventType = typeof event.eventType === 'string' ? event.eventType : 'event';
  const tenantId = typeof event.tenantId === 'string' ? event.tenantId : 'tenant';
  const nodeId = typeof event.nodeId === 'string' ? event.nodeId : '';
  const linkId = typeof event.linkId === 'string' ? event.linkId : '';
  const userId = typeof event.userId === 'string' ? event.userId : '';
  const ts = new Date().toISOString().slice(0, 16);
  return ['agent-mem', eventType, tenantId, userId, nodeId || linkId, ts].filter(Boolean).join(':');
}

function isTerminalWorkflowStatus(status: string): boolean {
  const s = status.trim().toLowerCase();
  return ['completed', 'succeeded', 'success', 'failed', 'cancelled', 'canceled', 'terminated', 'timed_out'].includes(s);
}

async function reconcileWorkflowInstanceTerminalStatus(
  client: NonNullable<ReturnType<typeof createWorkflowManagerClientFromEnv>>,
  instanceId: string,
  cfg: WorkflowManagerDurableConfig,
): Promise<string | undefined> {
  for (let i = 0; i < cfg.pollMaxAttempts; i++) {
    const status = await client.getInstanceStatus(instanceId);
    if (status?.status && isTerminalWorkflowStatus(status.status)) {
      return status.status;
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

/**
 * Typed Workflow Manager HTTP shim used until the canonical SDK is integrated.
 * Returns **`null`** when WM env is unset.
 */
export function createWorkflowManagerClientFromEnv(): {
  listDefinitions: () => Promise<WorkflowManagerDefinitionSummary[] | null>;
  getDefinition: (key: string, version: string) => Promise<WorkflowManagerDefinitionSummary | null>;
  registerDefinition: (
    req: WorkflowManagerRegisterDefinitionRequest,
  ) => Promise<WorkflowManagerRegisterDefinitionResponse | null>;
  startMemoryEvent: (
    req: WorkflowManagerStartMemoryEventRequest,
  ) => Promise<WorkflowManagerStartMemoryEventResponse | null>;
  getInstanceStatus: (instanceId: string) => Promise<WorkflowManagerInstanceStatus | null>;
} | null {
  const cfg = readWorkflowManagerClientConfig();
  if (!cfg) return null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'agent-mem/workflow-manager-client',
  };
  if (cfg.bearer) headers.Authorization = `Bearer ${cfg.bearer}`;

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
    async getDefinition(key: string, version: string): Promise<WorkflowManagerDefinitionSummary | null> {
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
      const res = await fetchJsonWithTimeout(
        `${cfg.baseUrl}/v1/workflows/definitions:register`,
        { method: 'POST', headers, body: JSON.stringify(req) },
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
    async getInstanceStatus(instanceId: string): Promise<WorkflowManagerInstanceStatus | null> {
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

  const durable = readWorkflowManagerDurableConfig();
  const idempotencyKey = buildMemoryEventIdempotencyKey(event);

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
        terminalStatus = await reconcileWorkflowInstanceTerminalStatus(client, started.instanceId, durable);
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
 */
export async function getWorkflowManagerInstanceStatusIfConfigured(
  instanceId: string,
): Promise<WorkflowManagerInstanceStatus | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.getInstanceStatus(instanceId);
}

export async function listWorkflowManagerDefinitionsIfConfigured(): Promise<WorkflowManagerDefinitionSummary[] | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.listDefinitions();
}

export async function getWorkflowManagerDefinitionIfConfigured(
  key: string,
  version: string,
): Promise<WorkflowManagerDefinitionSummary | null> {
  const client = createWorkflowManagerClientFromEnv();
  if (!client) return null;
  return client.getDefinition(key, version);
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

/**
 * Registers the memory-event definition once per process + key/version pair when WM is configured.
 * Returns true when definition is ready (or WM disabled), false on register failure.
 */
export async function ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured(): Promise<boolean> {
  if (!readWorkflowManagerClientConfig()) return true;
  const { key, version, cacheKey } = getMemoryEventDefinitionKeyVersion();

  const existing = registrationCache.get(cacheKey);
  if (existing) return existing;

  const pending = (async () => {
    const out = await registerWorkflowDefinitionIfConfigured({
      key,
      version,
      displayName: 'AgentMem event ingress',
      steps: [{ id: 'ingest-event', kind: 'ingest_memory_event' }],
    });
    if (!out) {
      registrationCache.delete(cacheKey);
      console.warn('[agent-mem] workflow manager definition register failed');
      return false;
    }
    return true;
  })();
  registrationCache.set(cacheKey, pending);
  return pending;
}

export function getWorkflowManagerMemoryDefinitionRegistrationStatus(): WorkflowManagerMemoryDefinitionRegistrationStatus {
  const cfg = readWorkflowManagerClientConfig();
  const { key, version, cacheKey } = getMemoryEventDefinitionKeyVersion();
  return {
    wmConfigured: !!cfg,
    definitionKey: key,
    definitionVersion: version,
    registrationCached: registrationCache.has(cacheKey),
  };
}
