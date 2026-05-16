# Agent Mem (`apps/agent-mem`)

Next.js (App Router) service that exposes an HTTP API for Gentic **memory nodes and links**: Redis-backed storage, retrieval (keyed / graph / Q&A / semantic graph), embeddings, reinforcement and suppression scores, bounded recency sweeps, and **best-effort workflow egress** after writes so downstream processors (Workflow Manager, `agent-runtime`, or a webhook) can run async enrichment.

Implementation core lives in **`@repo/lib/gentic/mem`** (`packages/lib`). This app wires env, Redis, auth, embedding/rerank providers, and CMS-driven space metadata.

---

## Quick start

```bash
cd apps/agent-mem
export REDIS_URL='redis://127.0.0.1:6379'
export AGENT_MEM_API_TOKEN='your-long-shared-secret'
npm install
npm run dev
```

- App listens on **`http://localhost:3010`** (see `package.json` scripts).
- Every mem API request needs **`Authorization: Bearer <token>`** and **`X-Tenant-Id: <tenant>`** unless you use JWT mode (below).

**Cloud Run:** from repo root, `cp apps/agent-mem/Dockerfile-mem ./Dockerfile` then `gcloud run deploy askable-mem --source . --project=gentic-451209 --region=us-central1 --allow-unauthenticated` (set **`REDIS_URL`**, **`AGENT_MEM_API_TOKEN`**, etc. on the service).

Smoke test:

```bash
TOKEN=... TENANT_ID=tenant-dev BASE_URL=http://localhost:3010

curl -sS -X POST "$BASE_URL/api/mem/add" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Tenant-Id: $TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"userId":"u1","spaceName":"conversation:summary","nodeType":"conversation_summary","content":{"text":"Summary text."}}'

curl -sS -X POST "$BASE_URL/api/mem/query" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Tenant-Id: $TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"mode":"keyed","userId":"u1","spaceName":"conversation:distilled","limit":50}'
```

Distilled/preferences nodes only appear after a **successful async workflow consume** pointing at **the same `REDIS_URL`** as agent-mem and a valid **`mem.node.added`** envelope (UUID `nodeId`, matching `tenantId`). See **`apps/agent-runtime/README.md`**.

---

## Environment variables

Validated at runtime via **`src/lib/env.ts`** (startup fails fast on invalid config).

### Required

| Variable | Purpose |
|----------|---------|
| **`REDIS_URL`** | Persistent memory graph (Redis). |
| **`AGENT_MEM_API_TOKEN`** | Static bearer accepted for mem APIs (minimum length enforced). |

### Tenant and auth tightening

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_FIXED_TENANT_ID`** | If set, rejects `X-Tenant-Id` that does not match (single-tenant deployments). |
| **`AGENT_MEM_ALLOWED_SCOPES`** | Comma-separated ceiling for static token scopes (omit → full **`mem:*`** vocabulary). |
| **`AGENT_MEM_JWT_HS256_SECRET`** | Enables **`Bearer`** HS256 JWTs; JWT `tenantId` / `tenant_id` must match **`X-Tenant-Id`**. |
| **`AGENT_MEM_JWT_ISSUER`** | Optional JWT `iss` check. |
| **`AGENT_MEM_JWT_AUDIENCE`** | Optional JWT `aud` check. |

### Sweeps / cron

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_SWEEP_CRON_SECRET`** | Bearer secret for **`POST /api/mem/sweep/recency-decay`** without sweep scope on the main API token. |
| **`AGENT_MEM_SWEEP_CRON_SCOPE`** | **`mem:sweep`** (default) or **`mem:*`** for cron identity. |

### Space governance

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_ENFORCE_SPACE_ALLOWLIST`** | When truthy (**`1`**, **`true`**, etc.), restricts `spaceName` to CMS allowlist (**`src/cms/agent-mem-spaces.ts`**). |

### Embedding provider

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_EMBEDDING_PROVIDER_URL`** | Optional remote **`POST`** endpoint (see contract below). |
| **`AGENT_MEM_EMBEDDING_PROVIDER_BEARER`** | Bearer for embedding service. |
| **`AGENT_MEM_EMBEDDING_TIMEOUT_MS`** | Request timeout (ms). |

Resolution order:

1. Remote provider when URL is configured.
2. Deterministic local fallback (**`embedTextToVector`** from **`@repo/lib/gentic/mem`**).

Used by **`POST /api/mem/add`** (stores **`content.attributes.memEmbedding`**) and query modes **`qna`** / **`graph_semantic`** when **`queryEmbedding`** is omitted.

### Optional reranking (queries)

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_GEMINI_RERANK_URL`** | Optional rerank endpoint. |
| **`AGENT_MEM_GEMINI_RERANK_TIMEOUT_MS`** | Timeout clamp. |
| **`AGENT_MEM_GEMINI_RERANK_BEARER`** | Bearer for rerank API. |

### Workflow egress (after writes)

Order in **`src/lib/workflow-stub.ts`**: **Workflow Manager v1** (when **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** set; **`POST /api/v1/instances`** + definition register on **`POST /api/v1/definitions`**) → **`apps/agent-runtime`** **`POST /jobs`** (if configured and not skipped by **`AGENT_MEM_WORKFLOW_SKIP_RUNTIME_WHEN_WM_CONFIGURED`**) → webhook (if not skipped by **`AGENT_MEM_WORKFLOW_SKIP_WEBHOOK_WHEN_WM_CONFIGURED`**). When **`AGENT_MEM_WORKFLOW_WM_STRICT=1`**, WM failures do not reach runtime or webhook.

| Prefix | Typical use |
|--------|--------------|
| **`AGENT_MEM_WORKFLOW_WM_STRICT`** | When **`1`** / **`true`** / **`yes`**: if WM is configured but **`POST /api/v1/instances`** does **not** accept the event (e.g. missing **`tenantId`** on v1, or retries exhausted), **do not** call agent-runtime or webhook — log and drop (**W14** single-plane egress). |
| **`AGENT_MEM_WORKFLOW_SKIP_RUNTIME_WHEN_WM_CONFIGURED`** | When **`1`** / **`true`** / **`yes`** and **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** is set: if WM does not accept the event and strict mode is off, **skip** **`POST /jobs`** to agent-runtime (**W14**; use with webhook skip for WM-only legacy egress). |
| **`AGENT_MEM_WORKFLOW_SKIP_WEBHOOK_WHEN_WM_CONFIGURED`** | When **`1`** / **`true`** / **`yes`** and WM base URL is set: if WM does not accept the event and strict mode is off, **skip** **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`** (**W14**). |
| **`AGENT_MEM_WM_AUTO_COMPLETE_MEM_INGEST_STEP`** | When **`1`** / **`true`** / **`yes`** and WM returns **accepted** with **`instanceId`**: **`POST /api/v1/workflow-completions`** (**`STEP_COMPLETED`**) for the mem-ingest step so the graph advances without a separate executor (**W14**). Off by default to avoid surprising double completion if a dispatch worker also completes the same step. |
| **`AGENT_MEM_WM_MEM_INGEST_STEP_ID`** | Step id for the auto-complete path (default **`ingest_event`**, matching bundled ingest Markdown). |
| **`AGENT_MEM_WORKFLOW_MANAGER_*`** | Durable WM **`apps/workflow-manager`** **v1** REST under **`/api/v1/*`** (default). Set **`AGENT_MEM_WORKFLOW_MANAGER_API_MODE=legacy`** only if you still run the old **`/v1/workflows/*`** shim. **`AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID`** (or **`AGENT_MEM_FIXED_TENANT_ID`**) supplies tenant when an event omits **`tenantId`**. Bearer must match **`WORKFLOW_MANAGER_API_TOKEN`**. When WM sets **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`**, set **`AGENT_MEM_WORKFLOW_MANAGER_SYSTEM_REGISTRATION_SECRET`** to the same value so v1 **`POST /definitions`** and **`POST /instances`** send **`X-WM-System-Registration`**; bodies include **`registrationSource: agent-mem`** (**W12**/**W13**). WM needs Gemini to compile the bundled AgentMem ingest Markdown on first register. See **`src/lib/workflow-manager-client.ts`**. |
| **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`** | Base URL of agent-runtime super (**trailing slashes stripped**). **`POST`** **`{ payload: <workflow event JSON> }`** to **`/jobs`**. |
| **`AGENT_MEM_WORKFLOW_RUNTIME_BEARER`** | Optional auth to super. |
| **`AGENT_MEM_WORKFLOW_RUNTIME_TIMEOUT_MS`** | Submit timeout (clamped **1000–60000**, default **15000**). |
| **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`** | Generic HTTP egress; retries, signatures, idempotency — see **`src/lib/workflow-webhook-client.ts`**. |

If none of these accept the event, **`console.warn`** may fire (**`enqueueWorkflowEventBestEffort`** fallback path).

---

## HTTP API overview

Unless noted, endpoints expect **`Authorization: Bearer …`**, **`X-Tenant-Id`**, JSON where applicable.

| Route | Methods | Notes |
|-------|---------|--------|
| **`/api/health`** | GET | Liveness. |
| **`/api/health/ready`** | GET | Dependency readiness snapshot. |
| **`/api/mem/add`** | POST | Create **`MemNode`**; may enqueue **`mem.node.added`**. Requires **`mem:write`** scope. |
| **`/api/mem/query`** | POST | **`mode`**: **`keyed`**, **`graph`**, **`qna`**, **`graph_semantic`**. **`memQueryInputSchema`** in **`@repo/lib`**. **`mem:query`**. |
| **`/api/mem/node/[id]`** | GET | Read node by id. |
| **`/api/mem/node/[id]/links`** | GET | Edge listing. |
| **`/api/mem/link`** | POST | Create/link upsert → may emit **`mem.link.upserted`**. |
| **`/api/mem/link/[id]`** | DELETE | May emit **`mem.link.deleted`**. |
| **`/api/mem/reinforce`** | POST | **`mem.node.updated`** (reason **`reinforce`**). |
| **`/api/mem/suppress`** | POST | **`mem.node.updated`** (reason **`suppress`**). |
| **`/api/mem/spaces`** | GET | Configured / allowed spaces surfacing. |
| **`/api/mem/user/[userId]`** | DELETE | Hard-delete all nodes (+ links) for **`tenantId` + user** (debug/admin; narrow scopes with **`AGENT_MEM_ALLOWED_SCOPES`**). |
| **`/api/mem/sweep/recency-decay`** | POST | Bounded sweep (cron-capable alternate auth). |
| **`/api/mem/sweep/last`** | GET | Checkpoint-style metadata. |
| **`/api/mem/sweep/progress`** | GET | Sweep progress. |
| **`/api/mem/sweep/status`** | GET | Operational status (cron/webhook hints). |
| **`/api/mem/operator/overview`** | GET | Operator dashboard payload. |
| **`/api/mem/workflow/definitions`** | GET | WM proxy shim when **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** set. |
| **`/api/mem/workflow/definition/[key]/[version]`** | GET | Single definition lookup. |
| **`/api/mem/workflow/instance/[id]`** | GET | Instance status proxy. For WM **v1**, pass **`?tenantId=`** (or set **`AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID`** / **`AGENT_MEM_FIXED_TENANT_ID`**). |

Scopes are enforced per route via **`src/lib/mem-auth.ts`** and **`src/lib/mem-scopes.ts`**.

---

## Managed embedding provider contract

**Request (`POST`):**

```json
{
  "text": "user text to embed",
  "dims": 256
}
```

**Response (`200`):**

```json
{
  "embedding": [0.01, -0.02, 0.13]
}
```

- **`embedding`** must be a finite number array length ≥ **2**.
- **`agent-mem`** clamps values to **`[-1, 1]`**.
- Non-2xx / invalid payload triggers local deterministic embedding.

Provider smoke:

```bash
curl -sS -X POST "$AGENT_MEM_EMBEDDING_PROVIDER_URL" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AGENT_MEM_EMBEDDING_PROVIDER_BEARER" \
  -d '{"text":"hello world","dims":256}'
```

---

## Async distillation paths (conversation summaries)

After **`conversation:summary`** ingest, **`MemService.processWorkflowEvent`** in **`@repo/lib`** (invoked by **agent-runtime** when **`AGENT_MEM_REDIS_URL`** is set) materializes rows from **`packages/lib/src/gentic/mem/mem-graph.schema.ts`** (**`DEFAULT_MEM_GRAPH_SCHEMA`** → space **`conversation:summary`** → **`onNodeAdded`**): each **`distillations`** / **`derivations`** entry can use **`processor`** **`heuristic`**, **`template`** (e.g. rollup with **`{{sourceText}}`**), or **`llm`**. LLM rows require **`MemServiceDeps.workflowLlmProvider`** (wired in **agent-mem** when **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`** is set; see **`src/lib/workflow-llm-provider.ts`**). The provider receives JSON **`{ tenantId, traceId, purpose, modelId, systemPrompt, userPrompt, temperature, maxOutputChars }`** and should return **`{ text: string }`**.

**Askable-hosted LLM (recommended for shared deployments):** set **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`** to **`https://<askable-host>/api/agent-mem/workflow-llm`** and **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER`** to the same secret as **`AGENT_MEM_API_TOKEN`**. The Askable route gates with **`Authorization: Bearer <AGENT_MEM_API_TOKEN>`** and requires **`GOOGLE_GENERATIVE_AI_API_KEY`** or **`GEMINI_API_KEY`** on Askable. Derived summaries use at most two paragraphs plus an optional **Action items:** block.

Typical created nodes:

| Space | Node types | Typical source |
|-------|-------------|----------------|
| **`conversation:distilled`** | **`distilled_fact`**, **`insight`**, **`summary`** | Heuristic shards / template rollup **`DISTILLED: …`** / **`derivations`** |
| **`profile:preferences`** | **`preference`** | Heuristic preference phrases |
| **`workspace:general`** (user **`collective`**) | **`collective_fact`** | Anonymized rollup |

Keyed queries must use **`profile:preferences`**, not **`conversation:preferences`** (that name is not written by current processors).

Schemas and parsers: **`packages/lib/src/gentic/mem/workflow-events.ts`** (**`parseMemWorkflowEvent`**, **`memAddedWorkflowEventSchema`**, …).

---

## Dashboard and CMS

- Navigation and content anchors under **`src/cms/`** (e.g. **`agent-mem-dashboard-nav.ts`**, **`agent-mem-spaces.ts`**).
- Operational UI routes under **`src/app/dashboard/`** (operations, retrieval playground, sweeps).

---

## Tests and load tooling

```bash
npm test
```

Integration / e2e style tests may require **`REDIS_URL`** and flags such as **`AGENT_MEM_E2E=1`** (see test files). **`src/lib/workflow-stub.test.ts`** covers durable WM egress ordering (**W14**) with mocked HTTP clients.

```bash
npm run load:harness
# Preset smoke (needs artifact paths as configured in package scripts)
npm run load:slo:smoke
```

---

## Deploy notes

- **Redis** must be reachable from the Next runtime (serverless-friendly: persistent connection pooling via **`src/lib/redis.ts`** patterns).
- For async graph enrichment with **agent-runtime**, configure **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`** to the in-cluster **`super`** service and ensure **workers** use the **same Redis** as **`REDIS_URL`** here (**`agent-runtime`** env **`AGENT_MEM_REDIS_URL`**).

---

## Related

- **`packages/lib/src/gentic/mem/`** — **`MemService`**, retrieval, schemas, sweep helpers.
- **`apps/agent-runtime/`** — JetStream job bus + **`processAgentMemWorkflowEvent`** when Redis is wired.
