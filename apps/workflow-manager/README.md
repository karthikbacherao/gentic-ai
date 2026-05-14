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

## Environment

| Variable | Purpose |
|----------|---------|
| `WORKFLOW_MANAGER_DEFINITIONS_DIR` | Optional absolute path to Markdown definitions folder (default: `./content/workflows` under this app). |
| `WORKFLOW_MANAGER_API_TOKEN` | If set, mutating **`/api/v1/*`** routes require `Authorization: Bearer <token>`. |
| `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ` | If `1`, **GET** on **`/api/v1/*`** also requires the Bearer token. |
| `WORKFLOW_MANAGER_REDIS_URL` | If set, completion ingest can **XADD** fan-out envelopes; **`POST /api/v1/internal/completion-consumer/tick`** reads the completion stream. |
| `WORKFLOW_MANAGER_CONSUMER_NAME` | Optional stable consumer name for XREADGROUP (default includes process id). |
| `WORKFLOW_MANAGER_GEMINI_API_KEY` | Preferred Gemini key for the LLM workflow compiler (see also `GEMINI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GOOGLE_API_KEY`). |
| `WORKFLOW_MANAGER_COMPILER_MODEL` | Gemini model id for compilation (default `gemini-2.0-flash`). |
| `WORKFLOW_MANAGER_WM_TENANT_ID` | Tenant id used when registering operator definitions from the dashboard (default `workflowManagerLocal`). |
| `WORKFLOW_MANAGER_MAX_STEP_RETRIES` | Max **re-dispatches** after a failed sequential `STEP_COMPLETED` (default **3**; **0** = fail on first failure). |
| `WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX` | Upper bound for random **`suggestedBackoffMs`** on `STEP_RETRY_SCHEDULED` (default **5000**; workers may delay before retry). |

Dashboard **server actions** (create/save Markdown) do not use `WORKFLOW_MANAGER_API_TOKEN`; restrict network access in production or add middleware auth in a follow-up.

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
| `POST` | `/api/v1/instances` | Start instance (`Idempotency-Key` supported). |
| `GET` | `/api/v1/instances/[instanceId]?tenantId=&transitionLimit=` | Instance detail + ordered **transitions** (default 500, max 500). |
| `POST` | `/api/v1/workflow-completions` | Append completion / shard / step failure; **`executionStatus`** `failed` \| `retry` on **`STEP_COMPLETED`** triggers bounded retry (sequential). Response may include **`advance`**, **`parallelMapJoin`**, **`stepFailure`**, **`stepRetry`**. |
| `POST` | `/api/v1/internal/completion-consumer/tick` | Drain Redis completion group (Bearer). |

Legacy **`/api/workflow-definitions*`** routes keep their own token behaviour documented above.

## Related docs

- [Askable-Workflow-Manager-Design-Specification.md](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md)
- [Askable-Platform-Phase-1-Build-Plan.md](../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) §D.1 (W1–W20) and **§D.1.1** (progress + next steps)
