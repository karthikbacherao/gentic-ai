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
  return m && m.length > 0 ? m : 'gemini-3-flash-preview';
}

/**
 * **`registry_tools`** (default) — **D1.2** compile path: Gemini **function calling** + packaged **Agents/Skills/Models** registries.
 * **`legacy_json`** — original single-shot JSON **`compileWorkflowWithLlm`** (no tool loop).
 */
export function getWorkflowCompilerMode(): 'legacy_json' | 'registry_tools' {
  const v = process.env.WORKFLOW_MANAGER_WORKFLOW_COMPILER_MODE?.trim().toLowerCase();
  if (v === 'legacy_json' || v === 'legacy') return 'legacy_json';
  return 'registry_tools';
}

/** Default tenant for operator-authored definitions registered from this app. */
export function getWorkflowManagerDefaultTenantId(): string {
  const t = process.env.WORKFLOW_MANAGER_WM_TENANT_ID?.trim();
  return t && t.length > 0 ? t : 'workflowManagerLocal';
}

/**
 * When non-empty (comma-separated **`tenantId`** values), restricts tenant-bearing **`/api/v1/*`** operations
 * to that set: definition list, instance list/get, instance start, definition register, and workflow completions
 * (including public **HITL** resume paths). Omit or leave empty for no extra gate (**W4** Phase 1).
 */
export function getWorkflowManagerMutatingTenantAllowlist(): readonly string[] | undefined {
  const raw = process.env.WORKFLOW_MANAGER_MUTATING_TENANT_IDS?.trim();
  if (!raw) return undefined;
  const parts = raw.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  return parts.length > 0 ? parts : undefined;
}

/**
 * When set to a positive integer and **`WORKFLOW_MANAGER_REDIS_URL`** is used for completion fan-out,
 * **`POST /api/v1/workflow-completions`** returns **429** if **`askable:wm:completion:v1`** **XLEN** ≥ this value (**W17**).
 */
export function getWorkflowManagerCompletionStreamMaxXlenBefore429(): number | undefined {
  const raw = process.env.WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429?.trim();
  if (!raw) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.min(10_000_000, Math.floor(n));
}

/**
 * When set and **`WORKFLOW_MANAGER_REDIS_URL`** is used, **`POST /api/v1/instances`** rejects with **429** if
 * **`askable:wm:dispatch:v1`** **XLEN** ≥ this value before enqueueing the first step (**W17** dispatch path).
 */
export function getWorkflowManagerDispatchStreamMaxXlenBefore429(): number | undefined {
  const raw = process.env.WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429?.trim();
  if (!raw) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.min(10_000_000, Math.floor(n));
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

/**
 * **W10** — Optional **`POST`** target when **`HITL_REQUESTED`** is written (instance start or advance into **`human_approval`**).
 * JSON body only (no plaintext resume token); use **`resumeTokenSha256`** for correlation with operator systems.
 */
export function getWorkflowManagerHitlNotifyWebhookUrl(): string | undefined {
  const u = process.env.WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL?.trim();
  return u && u.length > 0 ? u : undefined;
}

/** Optional **`Authorization: Bearer`** for **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`**. */
export function getWorkflowManagerHitlNotifyWebhookBearer(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_BEARER?.trim();
  return t && t.length > 0 ? t : undefined;
}

/**
 * When **`1`**, HITL notify webhook JSON may include plaintext **`resumeToken`** for trusted integrators (e.g. Askable mailer).
 * Default **off** — only **`resumeTokenSha256`** is sent.
 */
export function getWorkflowManagerHitlNotifyIncludeResumeToken(): boolean {
  return process.env.WORKFLOW_MANAGER_HITL_NOTIFY_INCLUDE_RESUME_TOKEN?.trim() === '1';
}
