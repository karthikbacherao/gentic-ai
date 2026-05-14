import path from 'node:path';

/** Root-relative default: `content/workflows` under this app (committed samples + local edits). */
export function getWorkflowDefinitionsDir(): string {
  const override = process.env.WORKFLOW_MANAGER_DEFINITIONS_DIR;
  if (override && override.trim()) {
    return path.resolve(override.trim());
  }
  return path.join(process.cwd(), 'content', 'workflows');
}

/** If set, mutating API routes require `Authorization: Bearer <token>`. GET remains open unless `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ=1`. */
export function getWorkflowManagerApiToken(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_API_TOKEN;
  return t?.trim() || undefined;
}

export function requireAuthForRead(): boolean {
  return process.env.WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ === '1';
}

/** HS256 secret for **`Authorization: Bearer <jwt>`** on mutating routes (optional; use with or without **`WORKFLOW_MANAGER_API_TOKEN`**). */
export function getWorkflowManagerJwtHs256Secret(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_JWT_HS256_SECRET?.trim();
  return t && t.length > 0 ? t : undefined;
}

export function getWorkflowManagerJwtIssuer(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_JWT_ISSUER?.trim();
  return t && t.length > 0 ? t : undefined;
}

export function getWorkflowManagerJwtAudience(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_JWT_AUDIENCE?.trim();
  return t && t.length > 0 ? t : undefined;
}

/** True when mutating routes require **`Authorization`** (static token and/or JWT secret configured). */
export function isWorkflowManagerApiAuthConfigured(): boolean {
  return Boolean(getWorkflowManagerApiToken() || getWorkflowManagerJwtHs256Secret());
}

/** If set, WM publishes orchestrator wake / completion envelopes to this Redis (stream `askable:wm:completion:v1`). */
export function getWorkflowManagerRedisUrl(): string | undefined {
  const u = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
  return u && u.length > 0 ? u : undefined;
}

/** Consumer name for XREADGROUP (default stable per host/process). */
export function getWorkflowManagerConsumerName(): string {
  const n = process.env.WORKFLOW_MANAGER_CONSUMER_NAME?.trim();
  if (n && n.length > 0) return n;
  return `wm-${process.pid}`;
}

/** Consumer name for dispatch-stub **`XREADGROUP`** (defaults to completion consumer name + `-dispatch`). */
export function getWorkflowManagerDispatchConsumerName(): string {
  const n = process.env.WORKFLOW_MANAGER_DISPATCH_CONSUMER_NAME?.trim();
  if (n && n.length > 0) return n;
  return `${getWorkflowManagerConsumerName()}-dispatch`;
}

/**
 * When **`1`**, **`POST /api/v1/internal/dispatch-consumer/tick`** may apply sequential stub completions.
 * Off by default so production does not auto-complete steps without real executors.
 */
export function isWorkflowManagerSequentialDispatchStubEnabled(): boolean {
  return process.env.WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB?.trim() === '1';
}

/**
 * When **`1`**, **`POST /api/v1/internal/dispatch-worker/tick`** reads **`askable-wm-dispatch-workers`**
 * and applies sequential completions in-process (executor actor). Off by default.
 */
export function isWorkflowManagerDispatchWorkerTickEnabled(): boolean {
  return process.env.WORKFLOW_MANAGER_DISPATCH_WORKER_TICK?.trim() === '1';
}

/** Consumer name for dispatch-worker **`XREADGROUP`** (default: completion name + **`-dispatch-worker`**). */
export function getWorkflowManagerDispatchWorkerConsumerName(): string {
  const n = process.env.WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME?.trim();
  if (n && n.length > 0) return n;
  return `${getWorkflowManagerConsumerName()}-dispatch-worker`;
}

/** Gemini API key for LLM workflow compiler (first non-empty wins). */
export function getWorkflowCompilerGeminiApiKey(): string | undefined {
  const candidates = [
    process.env.WORKFLOW_MANAGER_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_API_KEY,
  ];
  for (const c of candidates) {
    const t = c?.trim();
    if (t) return t;
  }
  return undefined;
}

/** Gemini model id for workflow compilation. */
export function getWorkflowCompilerGeminiModel(): string {
  const m = process.env.WORKFLOW_MANAGER_COMPILER_MODEL?.trim();
  return m && m.length > 0 ? m : 'gemini-2.0-flash';
}

/** Default tenant for operator-authored definitions registered from this app. */
export function getWorkflowManagerDefaultTenantId(): string {
  const t = process.env.WORKFLOW_MANAGER_WM_TENANT_ID?.trim();
  return t && t.length > 0 ? t : 'workflowManagerLocal';
}

/** Max **re-dispatches** after a failed `STEP_COMPLETED` per step (0 = fail on first failure). Clamped 0–50. */
export function getWorkflowManagerMaxStepRetries(): number {
  const raw = process.env.WORKFLOW_MANAGER_MAX_STEP_RETRIES?.trim();
  const n = raw !== undefined && raw.length > 0 ? Number(raw) : 3;
  if (!Number.isFinite(n)) return 3;
  return Math.min(50, Math.max(0, Math.floor(n)));
}

/** Upper bound (ms) for random `suggestedBackoffMs` on **`STEP_RETRY_SCHEDULED`** (workers may sleep before retry). Default 5000. */
export function getWorkflowManagerRetryJitterMsMax(): number {
  const raw = process.env.WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX?.trim();
  const n = raw !== undefined && raw.length > 0 ? Number(raw) : 5000;
  if (!Number.isFinite(n)) return 5000;
  return Math.min(300_000, Math.max(0, Math.floor(n)));
}

/**
 * When set, **`GET /api/v1/internal/metrics`** also accepts header **`X-WM-Metrics-Token: <value>`** without mutating
 * Bearer / JWT (**W16** Prometheus scrape ergonomics). Use a long random secret; do not reuse **`WORKFLOW_MANAGER_API_TOKEN`**.
 */
export function getWorkflowManagerMetricsScrapeToken(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN?.trim();
  return t && t.length > 0 ? t : undefined;
}

/**
 * **W6 dev only:** when **`1`**, the HTTP dispatch executor (**`wm:dispatch-executor`** / sample) posts synthetic
 * **`STEP_SHARD_COMPLETED`** rows for **`parallelMap`** dispatch entries so join can complete without real shard workers.
 * **Never** enable for production crawl/content workflows — use real shard executors instead.
 */
export function isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled(): boolean {
  return process.env.WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP?.trim() === '1';
}
