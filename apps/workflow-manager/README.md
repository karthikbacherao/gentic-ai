# Workflow Manager (`apps/workflow-manager`)

Next.js **App Router** service for **Phase 1**:

- **Definitions** — list and create Markdown workflow files under `content/workflows/`.
- **Editor** — server-backed Markdown editor (server actions save to disk and optionally **register** compiled definitions in Supabase — see env below).
- **Workflow as a Service (v1)** — REST **`/api/v1/*`** for durable definitions, instances, and completion ingest (see [Askable-Workflow-Manager-Design-Specification.md](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md)).
- **Observability** — **`GET /api/observability/summary`** returns stub instance counts plus **`deployment`**, **`process`**, **`httpMetrics`**, and (when **`WORKFLOW_MANAGER_REDIS_URL`** is set) live **`redisStreams`** / **`queues`** depth from Redis (**W16**). Dashboard observability page uses the same async summary. **`GET /api/v1/internal/metrics`** exposes Prometheus text (HTTP counters + optional Redis stream / XPENDING gauges when Redis is configured; Bearer or **`X-WM-Metrics-Token`** when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`** is set).

## Run

```bash
cd apps/workflow-manager
npm install
npm run dev
```

Default URL: **http://localhost:3020**

**Unit tests:** `npm run test` (Vitest; **`src/**/*.test.ts`**): **`api-auth`**, **`wm-http`**, **`wm-apply-completion.classify`**, **`wm-register-definition.unit`**, **`wm-complete-sequential-dispatch`**, **`wm-dispatch-worker-process-batch`**, **`api/v1/instances`**, **`api/v1/workflow-completions`**, internal **`dispatch-consumer` / `dispatch-worker` / `metrics` tick** routes. Opt-in **`wm-w18-replay.integration.test.ts`** (**`WM_REPLAY_INTEGRATION=1`** + **`DATABASE_URL`**). **CI:** **`.github/workflows/wm-and-lib-wm-unit-tests.yml`** runs **`workflow-manager`** tests and **`packages/lib`** **`src/gentic/wm/`** on relevant diffs. Shared WM library: **`npm run test --workspace=@repo/lib -- --run src/gentic/wm/`**.

**W18 replay (opt-in):** With Postgres **`DATABASE_URL`** set, run **`WM_REPLAY_INTEGRATION=1 npm run test:replay-integration`** to assert **`parallelMap`** join state stays consistent when the same Redis completion **`redisStreamId`** is applied twice after join (**S2 / WM8** spike).

Optional: with Redis + WM running, **`npm run wm:dispatch-worker-sample`** drains one batch from **`askable-wm-dispatch-workers`** and posts **`workflow-completions`** (see **Redis step dispatch** below). For a continuous loop (real executor path off Redis), use **`npm run wm:dispatch-executor`** (**`WORKFLOW_MANAGER_REDIS_URL`** required; **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BASE_URL`** / **`WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL`**; **`WORKFLOW_MANAGER_API_TOKEN`** when WM auth is on; optional **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** for **dev** **`parallelMap`** only).

## Environment

| Variable | Purpose |
|----------|---------|
| `WORKFLOW_MANAGER_DEFINITIONS_DIR` | Optional absolute path to Markdown definitions folder (default: `./content/workflows` under this app). |
| `WORKFLOW_MANAGER_API_TOKEN` | If set, mutating **`/api/v1/*`** routes require `Authorization: Bearer <token>`. |
| `WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN` | If set, **`GET /api/v1/internal/metrics`** also accepts header **`X-WM-Metrics-Token: <same value>`** without Bearer/JWT (**W16** scrape). Use a long random secret; do not reuse the API token. |
| `WORKFLOW_MANAGER_JWT_HS256_SECRET` | If set, mutating routes also accept **`Authorization: Bearer <jwt>`** (HS256, optional **`exp`**). Use alone for JWT-only deploys or together with **`WORKFLOW_MANAGER_API_TOKEN`**. Optional **`WORKFLOW_MANAGER_JWT_ISSUER`** / **`WORKFLOW_MANAGER_JWT_AUDIENCE`** enforce **`iss`** / **`aud`** claims (**W4**). |
| `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ` | If `1`, **GET** on **`/api/v1/*`** also requires the Bearer token. |
| `WORKFLOW_MANAGER_REDIS_URL` | If set, completion ingest can **XADD** fan-out envelopes; **`POST /api/v1/internal/completion-consumer/tick`** reads the completion stream. The same URL is used to **XADD** step **dispatch** messages to **`askable:wm:dispatch:v1`** (see below). |
| `WORKFLOW_MANAGER_CONSUMER_NAME` | Optional stable consumer name for completion **`XREADGROUP`** (default includes process id). |
| `WORKFLOW_MANAGER_DISPATCH_CONSUMER_NAME` | Optional consumer name for **`dispatch-consumer/tick`** (default: completion name + **`-dispatch`**). |
| `WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB` | Set to **`1`** to allow **`POST /api/v1/internal/dispatch-consumer/tick`** to auto-append **`STEP_COMPLETED`** for **`sequential`** dispatches only (off by default). |
| `WORKFLOW_MANAGER_DISPATCH_WORKER_TICK` | Set to **`1`** to allow **`POST /api/v1/internal/dispatch-worker/tick`** to drain consumer group **`askable-wm-dispatch-workers`** and complete **`sequential`** steps in-process (off by default). |
| `WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME` | Optional consumer name for **`dispatch-worker/tick`** and the sample script (default: completion name + **`-dispatch-worker`**). |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL` | Base URL for **`npm run wm:dispatch-worker-sample`** and default for **`wm:dispatch-executor`** when **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BASE_URL`** is unset (default **`http://127.0.0.1:3020`**). |
| `WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BASE_URL` | Base URL for **`npm run wm:dispatch-executor`** (overrides sample worker URL). |
| `WORKFLOW_MANAGER_DISPATCH_EXECUTOR_COUNT` | Max messages per read for **`wm:dispatch-executor`** (default **10**, max **100**). |
| `WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BLOCK_MS` | **`XREADGROUP` `BLOCK`** for **`wm:dispatch-executor`** (default **3000**, max **30000**). |
| `WORKFLOW_MANAGER_DISPATCH_EXECUTOR_IDLE_MS` | Sleep when no dispatch entries (default **500**). |
| `WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP` | Set to **`1`** on **`wm:dispatch-executor`** / **`wm:dispatch-worker-sample`** only: for **`parallelMap`** dispatch entries, **`POST`** synthetic **`STEP_SHARD_COMPLETED`** rows (**dev / tests** — **never** for real crawl data). Dedupe keys: **`wmDispatchParallelMapSyntheticShardDedupeKey`** in **`@repo/lib/gentic/wm`**. |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_COUNT` | Max messages per sample script run (default **10**, max **100**). |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_BLOCK_MS` | **`XREADGROUP` `BLOCK`** for sample script (default **3000**). |
| `WORKFLOW_MANAGER_GEMINI_API_KEY` | Preferred Gemini key for the LLM workflow compiler (see also `GEMINI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GOOGLE_API_KEY`). |
| `WORKFLOW_MANAGER_COMPILER_MODEL` | Gemini model id for compilation (default `gemini-2.0-flash`). |
| `WORKFLOW_MANAGER_WM_TENANT_ID` | Tenant id used when registering operator definitions from the dashboard (default `workflowManagerLocal`). |
| `WORKFLOW_MANAGER_MAX_STEP_RETRIES` | Max **re-dispatches** after a failed sequential `STEP_COMPLETED` (default **3**; **0** = fail on first failure). |
| `WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX` | Upper bound for random **`suggestedBackoffMs`** on `STEP_RETRY_SCHEDULED` (default **5000**; workers may delay before retry). |
| `WM_REPLAY_INTEGRATION` | Set to **`1`** with **`DATABASE_URL`** (Prisma) to run **`npm run test:replay-integration`** (**W18** **`parallelMap`** replay); off in default CI. |

Dashboard **server actions** (create/save Markdown) do not use `WORKFLOW_MANAGER_API_TOKEN`; restrict network access in production or add middleware auth in a follow-up.

## Redis step dispatch (**B5.3** envelope, **W6**)

When **`WORKFLOW_MANAGER_REDIS_URL`** is set, enqueueing a runnable step (instance start or **`advanceAfterStepCompleted`**) **XADD**s one JSON field **`json`** on stream **`askable:wm:dispatch:v1`**. The parsed envelope has **`schemaVersion`: 2** and includes at minimum:

- **`tenantId`**, **`instanceId`**, **`workflowInstanceId`** (same as `instanceId`), **`definitionKey`**, **`definitionVersion`**, **`correlationId`**
- **`stepId`**, **`stepOrder`**, **`stepKind`**, optional **`parallelMap`**
- **`taskId`** — default **`${instanceId}:${stepId}`**; retries append **`:retryN`**
- **`executorAgentId`** — Phase 1 default **`gentic:wm:step-executor:v1`**
- **`userId`** — from the instance row when present
- **`workflowClass`** — **`SYSTEM`** \| **`TENANT`** from the definition row
- **`knowledgeSourceScope`** — **`{ tenantId }`** plus optional **`allowedCollections`** (empty in Phase 1 unless extended)
- **`policySnapshotRefs`** — derived from **`AskableWmDefinition.policySnapshotHash`** (`wm:policy:empty:v1` when unset)

Builders and schema: **`@repo/lib/gentic/wm`** — **`buildWorkflowStepDispatchPayload`**, **`workflowDispatchPayloadSchema`**.

- **Executors** should validate with that schema, run the step, then call **`POST /api/v1/workflow-completions`**:
  - **Sequential:** **`completionDedupeKey`** = **`wmDispatchSequentialCompletionDedupeKey(redisStreamId)`** (avoids double completion if an internal tick also ran).
  - **`parallelMap`:** one dispatch envelope is the **parent** step; workers **`POST`** **`STEP_SHARD_COMPLETED`** per shard (real shard ids). Dedupe per shard with your own keys; for **dev-only** synthetic shards from the in-repo HTTP executor, set **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** and use **`wmDispatchParallelMapSyntheticShardDedupeKey(redisStreamId, shardId)`** from **`@repo/lib/gentic/wm`**.
  - **`human_approval`:** the HTTP executor / sample **does not** **`POST`** completions (HITL is operator-driven via WM APIs). It **XACK**s the dispatch entry so the consumer group does not stall; treat the dispatch stream as a **hint** alongside durable **`HITL_REQUESTED`** on the instance.
- **Stub tick (dev):** **`POST /api/v1/internal/dispatch-consumer/tick`** (Bearer) reads consumer group **`askable-wm-dispatch-stub`**. Requires **`WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB=1`**; **`system`** actor; **acks** non-sequential / skips.
- **Worker tick (dev / sidecar):** **`POST /api/v1/internal/dispatch-worker/tick`** (Bearer) reads **`askable-wm-dispatch-workers`**. Requires **`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`**; **`executor`** actor; same dedupe key as HTTP workers for **sequential** only.
- **Sample HTTP worker:** **`npm run wm:dispatch-worker-sample`** — one **`XREADGROUP`** batch on **`askable-wm-dispatch-workers`**, **`POST /workflow-completions`** per **`sequential`** message (and optional synthetic **`parallelMap`** shards — see env **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP`**), then **XACK**. Run beside a live WM process; set **`WORKFLOW_MANAGER_REDIS_URL`**, optional **`WORKFLOW_MANAGER_API_TOKEN`**.
- **Long-running HTTP executor:** **`npm run wm:dispatch-executor`** — batch logic lives in **`src/lib/wm-dispatch-worker-process-batch.ts`**; loops until **SIGINT** / **SIGTERM** (see env table). Example **`Deployment`** skeleton: **`k8s/deployment-dispatch-executor.yaml`**.

Do **not** enable stub tick and worker tick together to “double-run” the same logical completion in different processes without understanding dedupe: both paths share **`wm-dispatch-seq:<redisStreamId>`** so the second append is skipped, but you still pay duplicate work and risk confusion—pick one consumer path per environment.

### Kubernetes — periodic tick CronJobs (**W6**)

Example **`CronJob`** manifests (curl sidecar pattern) live under **`k8s/`**: completion consumer and dispatch worker ticks, **`Secret`** shape, and apply commands — see **`k8s/README.md`**. For **HTTP** completion of **`sequential`** dispatches without enabling **`dispatch-worker/tick`** on the WM pod, use **`k8s/deployment-dispatch-executor.yaml`** (Node image that runs **`npm run wm:dispatch-executor`**; **`WORKFLOW_MANAGER_REDIS_URL`** in-cluster).

## API (operator — Markdown)

- `GET /api/health` — liveness JSON.
- `GET /api/workflow-definitions` — list `{ definitions: [{ id, href }] }`.
- `POST /api/workflow-definitions` — body `{ id, content? }` create file (409 if exists).
- `GET|PUT /api/workflow-definitions/[id]` — read / replace Markdown body `{ content }`.
- `GET /api/observability/summary` — operator JSON: stub instance counts, **`deployment`** (includes **`metricsScrapeTokenConfigured`**), **`process`**, **`httpMetrics`**, optional **`redisStreams`** + **`queues`** when Redis URL is set.

## API (machine — Workflow as a Service v1)

Base path **`/api/v1`**. When `WORKFLOW_MANAGER_API_TOKEN` is set, send **`Authorization: Bearer <token>`** on **POST** routes (and on **GET** if `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ=1`). Responses often include **`X-Correlation-Id`**.

| Method | Path | Summary |
|--------|------|---------|
| `GET` | `/api/v1/definitions` | List recent `AskableWmDefinition` rows (bounded). |
| `POST` | `/api/v1/definitions` | Register a definition version (optional LLM compile). |
| `POST` | `/api/v1/definitions/compile` | Compile Markdown/text to graph JSON (no persist). |
| `GET` | `/api/v1/instances?tenantId=` | List instances for tenant (optional filters). |
| `POST` | `/api/v1/instances` | Start instance (`Idempotency-Key` supported). When the first step is **`human_approval`**, response includes **`hitl`** (`stepId`, **`resumeToken`**, optional **`expiresAt`**) once. |
| `GET` | `/api/v1/instances/[instanceId]?tenantId=&transitionLimit=` | Instance detail + ordered **transitions** (default 500, max 500). |
| `POST` | `/api/v1/workflow-completions` | Append completion / shard / step failure / **HITL** resolution. **`STEP_COMPLETED`** with **`executionStatus`** `failed` \| `retry` triggers bounded retry (sequential). **`type: HITL_RESOLVED`** requires **`stepId`** and **`hitlApproved`**. With **`WORKFLOW_MANAGER_API_TOKEN`**, either send **Bearer** or **`resumeToken`** (matches **`HITL_REQUESTED.resumeTokenSha256`**). Idempotent per `(instanceId, stepId)`. Graph may define **`timeoutSeconds`** / **`onTimeout`** on **`human_approval`**. Response may include **`advance`** (with optional **`hitlAwaiting`**), **`parallelMapJoin`**, **`stepFailure`**, **`stepRetry`**, **`hitlResolve`**. |
| `POST` | `/api/v1/internal/completion-consumer/tick` | Drain Redis completion group (Bearer). |
| `POST` | `/api/v1/internal/dispatch-consumer/tick` | Dispatch stream, group **`askable-wm-dispatch-stub`**; stub sequential apply when **`WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB=1`** (Bearer). |
| `POST` | `/api/v1/internal/dispatch-worker/tick` | Dispatch stream, group **`askable-wm-dispatch-workers`**; in-process sequential apply when **`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`** (Bearer). |
| `GET` | `/api/v1/internal/metrics` | Prometheus text (**`text/plain; version=0.0.4`**) — process gauges, **`wm_http_*`** counters, and when **`WORKFLOW_MANAGER_REDIS_URL`** is set Redis **`XLEN`** / **`XPENDING`** gauges (`wm_redis_*`). Auth: mutating Bearer/JWT, or **`X-WM-Metrics-Token`** when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`** is set. |
| `POST` | `/api/v1/internal/hitl-expiry/tick?limit=` | Apply **HITL** deadlines: append **`HITL_RESOLVED`** for expired waits and finalize per **`onTimeout`** (Bearer). |

Legacy **`/api/workflow-definitions*`** routes keep their own token behaviour documented above.

## CI — register operator Markdown (**W15**)

GitHub Actions: **`.github/workflows/workflow-manager-ci-register-definitions.yml`** (push to **`main`** when **`content/workflows/**`** changes, or **`workflow_dispatch`**). Configure repository **secrets** **`WM_CI_REGISTER_BASE_URL`** and **`WM_CI_REGISTER_TOKEN`** (Bearer = target WM **`WORKFLOW_MANAGER_API_TOKEN`**). Optional repo **variable** **`WM_CI_TENANT_ID`**. If secrets are unset, the script **exits 0** (no-op).

Local / pipeline (from monorepo root):

```bash
export WORKFLOW_MANAGER_CI_REGISTER_BASE_URL=https://your-wm-host
export WORKFLOW_MANAGER_CI_REGISTER_TOKEN=your-bearer
export WORKFLOW_MANAGER_CI_TENANT_ID=workflowManagerLocal   # optional
npm run wm:ci-register-definitions --workspace workflow-manager
```

Each **`*.md`** filename (without extension) becomes **`definitionKey`**; **`definitionVersion`** is **`sha256-<hex>`** from file content (same rule as dashboard register). WM must be able to **compile** new Markdown (**Gemini** keys on WM) unless the version row already exists.

## Related docs

- [Askable-Workflow-Manager-Design-Specification.md](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md)
- [Askable-Platform-Phase-1-Build-Plan.md](../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) §D.1 (W1–W21) and **§D.1.1** (progress + next steps)
