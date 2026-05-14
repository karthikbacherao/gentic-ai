# Workflow Manager (`apps/workflow-manager`)

Next.js **App Router** service for **Phase 1**:

- **Definitions** — list and create Markdown workflow files under `content/workflows/`.
- **Editor** — server-backed Markdown editor (server actions save to disk and optionally **register** compiled definitions in Supabase — see env below).
- **Workflow as a Service (v1)** — REST **`/api/v1/*`** for durable definitions, instances, and completion ingest (see [Askable-Workflow-Manager-Design-Specification.md](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md)).
- **Observability** — stub summary + `GET /api/observability/summary` until deeper metrics land (**W16**).

## Run

```bash
cd apps/workflow-manager
npm install
npm run dev
```

Default URL: **http://localhost:3020**

**Unit tests:** `npm run test` (Vitest; **`src/**/*.test.ts`**). WM sequential-dispatch completion: **`src/lib/wm-complete-sequential-dispatch.test.ts`**; internal tick routes: **`src/app/api/v1/internal/dispatch-consumer/tick/route.test.ts`**, **`dispatch-worker/tick/route.test.ts`**. Shared WM library tests live in **`packages/lib`**: `npm run test -- --run src/gentic/wm/` (dispatch stream/consumer, completion message/stream).

Optional: with Redis + WM running, **`npm run wm:dispatch-worker-sample`** drains one batch from **`askable-wm-dispatch-workers`** and posts **`workflow-completions`** (see **Redis step dispatch** below).

## Environment

| Variable | Purpose |
|----------|---------|
| `WORKFLOW_MANAGER_DEFINITIONS_DIR` | Optional absolute path to Markdown definitions folder (default: `./content/workflows` under this app). |
| `WORKFLOW_MANAGER_API_TOKEN` | If set, mutating **`/api/v1/*`** routes require `Authorization: Bearer <token>`. |
| `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ` | If `1`, **GET** on **`/api/v1/*`** also requires the Bearer token. |
| `WORKFLOW_MANAGER_REDIS_URL` | If set, completion ingest can **XADD** fan-out envelopes; **`POST /api/v1/internal/completion-consumer/tick`** reads the completion stream. The same URL is used to **XADD** step **dispatch** messages to **`askable:wm:dispatch:v1`** (see below). |
| `WORKFLOW_MANAGER_CONSUMER_NAME` | Optional stable consumer name for completion **`XREADGROUP`** (default includes process id). |
| `WORKFLOW_MANAGER_DISPATCH_CONSUMER_NAME` | Optional consumer name for **`dispatch-consumer/tick`** (default: completion name + **`-dispatch`**). |
| `WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB` | Set to **`1`** to allow **`POST /api/v1/internal/dispatch-consumer/tick`** to auto-append **`STEP_COMPLETED`** for **`sequential`** dispatches only (off by default). |
| `WORKFLOW_MANAGER_DISPATCH_WORKER_TICK` | Set to **`1`** to allow **`POST /api/v1/internal/dispatch-worker/tick`** to drain consumer group **`askable-wm-dispatch-workers`** and complete **`sequential`** steps in-process (off by default). |
| `WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME` | Optional consumer name for **`dispatch-worker/tick`** and the sample script (default: completion name + **`-dispatch-worker`**). |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL` | Base URL for **`npm run wm:dispatch-worker-sample`** (default **`http://127.0.0.1:3020`**). |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_COUNT` | Max messages per sample script run (default **10**, max **100**). |
| `WORKFLOW_MANAGER_SAMPLE_WORKER_BLOCK_MS` | **`XREADGROUP` `BLOCK`** for sample script (default **3000**). |
| `WORKFLOW_MANAGER_GEMINI_API_KEY` | Preferred Gemini key for the LLM workflow compiler (see also `GEMINI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GOOGLE_API_KEY`). |
| `WORKFLOW_MANAGER_COMPILER_MODEL` | Gemini model id for compilation (default `gemini-2.0-flash`). |
| `WORKFLOW_MANAGER_WM_TENANT_ID` | Tenant id used when registering operator definitions from the dashboard (default `workflowManagerLocal`). |
| `WORKFLOW_MANAGER_MAX_STEP_RETRIES` | Max **re-dispatches** after a failed sequential `STEP_COMPLETED` (default **3**; **0** = fail on first failure). |
| `WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX` | Upper bound for random **`suggestedBackoffMs`** on `STEP_RETRY_SCHEDULED` (default **5000**; workers may delay before retry). |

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

- **Executors** should validate with that schema, run the step, then call **`POST /api/v1/workflow-completions`** with **`completionDedupeKey`** = **`wmDispatchSequentialCompletionDedupeKey(redisStreamId)`** from **`@repo/lib/gentic/wm`** when correlating to the dispatch entry id (avoids double completion if an internal tick also ran).
- **Stub tick (dev):** **`POST /api/v1/internal/dispatch-consumer/tick`** (Bearer) reads consumer group **`askable-wm-dispatch-stub`**. Requires **`WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB=1`**; **`system`** actor; **acks** non-sequential / skips.
- **Worker tick (dev / sidecar):** **`POST /api/v1/internal/dispatch-worker/tick`** (Bearer) reads **`askable-wm-dispatch-workers`**. Requires **`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`**; **`executor`** actor; same dedupe key as HTTP workers.
- **Sample HTTP worker:** **`npm run wm:dispatch-worker-sample`** — one **`XREADGROUP`** batch on **`askable-wm-dispatch-workers`**, **`POST /workflow-completions`** per **`sequential`** message, then **XACK**. Run beside a live WM process; set **`WORKFLOW_MANAGER_REDIS_URL`**, optional **`WORKFLOW_MANAGER_API_TOKEN`**.

Do **not** enable stub tick and worker tick together to “double-run” the same logical completion in different processes without understanding dedupe: both paths share **`wm-dispatch-seq:<redisStreamId>`** so the second append is skipped, but you still pay duplicate work and risk confusion—pick one consumer path per environment.

## API (operator — Markdown)

- `GET /api/health` — liveness JSON.
- `GET /api/workflow-definitions` — list `{ definitions: [{ id, href }] }`.
- `POST /api/workflow-definitions` — body `{ id, content? }` create file (409 if exists).
- `GET|PUT /api/workflow-definitions/[id]` — read / replace Markdown body `{ content }`.
- `GET /api/observability/summary` — stub JSON for operators and future dashboards.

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
