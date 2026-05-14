# Askable by Gentic — Phase 1 Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan for Phase 1 platform capabilities aligned with [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) |
| **Status** | Draft |
| **Audience** | Engineering leads, platform squads, product |

## How to read this document

Phase 1 implements **bounded orchestration** (per architecture B6): trigger workflows, monitor step execution, and surface status without adaptive replanning. **Agent file system** Phase 1 is **simple CRUD with lightweight/in-memory backing** (B7). **Knowledge** and **memory** follow **MemNode** / **KnowledgeNode** semantics and **Workflow as a Service** boundaries (B3, B4, B5).

Work is sequenced so each stream has clear upstream contracts: **runtime substrate → agent definitions → durable workflow spine → memory → knowledge pipeline → scheduling → operator surfaces → integrations**.

Phases 2 and 3 (advisory/adaptive orchestration, durable distributed FS, deeper multimodal, full CDC breadth) are **out of scope** for this plan except where noted as follow-ons.

---

## Phase 1 delivery sequence (summary)

1. **Research and decide** Kubernetes deployment model (including agent sandbox and config patterns).
2. **Stand up** the cluster and **pod-class topology** (super / system / worker) with control-plane vs data-plane separation recommendations.
3. **Register agents** (definitions, skills visible to system admins) and minimal **audit/activity** contracts.
4. **Workflow manager** and **workflow system agent**: submit jobs, durable instances, status query, monitoring hooks.
5. **AgentMem** / **MemGraph** in Redis (**Phase 1 complete**): **memory interfaces** from the spec; **debug/verification** UI for retrieval modes.
6. **Memory workflows**: post-processing on new memory, bookkeeping, sanity checks (async, non-blocking hot path).
7. **Agent file system** (Phase 1): CRUD-style in-memory layer over the same store (or thin facade), **dashboard** to view memory, learnings, and knowledge pointers.
8. **Agent and task schedulers**: timer and cron-style triggers into the workflow service (same policy/observability path as interactive).
9. **Knowledge ingestion** Phase 1 (**starts after row 4 workflows**): extend **`apps/knowledge-source`**; uploads and blobs in **Supabase Storage**; vectors in **Supabase Postgres (pgvector)**; document formats, URL + crawl, chunking, indexing **optimized for Gemini** ([§E.1](#e1-knowledge-ingestion-phase-1)).
10. **Knowledge graph** representation (**in progress**): **KnowledgeNode** (as specialized MemNode), links/triggers aligned with B4; **retrieval** tuning (hybrid top-n + graph activation parameters). Prefer **G2 persistence** (or fixtures) before wiring **I8** handoff ([§E.2](#e2-knowledge-graph-phase-1-in-progress)).
11. **Knowledge workflows**: knowledge system agents for doc processing, post-processing, optional merge with step 10 in implementation if shared pipeline fits.
12. **Operator dashboards**: draft/assign **agent workflows**, trigger runs, **workflow** edit/view, **activity** and run monitoring (may share components with agent activity).
13. **Integrations**: agentic tool runners for **CRM**, **email**, **calendar**, **phone** (and other high-value connectors) behind capability tiers (B7 guardrail levels).

---

## Master work table — Phase 1

Rows are in **recommended build order**. **Depends on** lists immediate architectural predecessors (not every soft dependency).

| # | Work stream | Primary deliverables | Depends on | Architecture anchors |
|---|-------------|----------------------|------------|------------------------|
| 1 | **Kubernetes research & options** | Decision record: distro/hosting, deployment model for services, **agent sandbox** isolation (network/identity/resource), config/secrets/GitOps pattern, baseline HA and upgrade story — **Task A complete** (see [agent-runtime README](../../../agent-runtime/README.md)) | — | B7 (runtime topology), Part C (security, observability) |
| 2 | **Kubernetes cluster & pod classes** | Running cluster; drafted manifests/Helm (or equivalent) for **super pods** (ingress, orchestrators, schedulers API), **system pods** (privileged/system workflows), **worker pods** (tenant workload); **control plane** vs **data plane** config guidance (payload limits, reference-style messages on control path) — **Task A complete** (see [agent-runtime README](../../../agent-runtime/README.md)) | 1 | B7.1, B7.4 |
| 3 | **Agent registry & management** | Create/version agents; attach **skills**; system-admin visibility; structured **activity** and **scheduling** logs (correlation IDs) | 2 (for runtime placement of workers—can stub locally until 2 lands) | B1, B1.5 |
| 4 | **Workflow manager & workflow system agent** | **Workflow as a Service**: register definitions, start instances, list/query status, interrupts where Phase 1 allows; **workflow processor** / system agent for compile/bind/execute envelope; backpressure hooks; durable state (**Supabase** + **Redis** completion path, **K8s** executors). **Task table:** [§D.1](#d1-workflow-engine-and-workflow-as-a-service-phase-1) (**W1–W21**). Operator UI: [`apps/workflow-manager`](../../../workflow-manager/README.md). | 2, 3 | B5, B5.3–B5.4, B6.1 (Phase 1), B6.3 |
| 5 | **AgentMem (Redis) & retrieval interfaces** — **COMPLETE (Phase 1)** | **`apps/agent-mem`**: `POST /api/mem/query` (**keyed** / **graph** / **qna** / **graph_semantic**), **JWT or static Bearer**, **add**, **node** + **links**, **spaces**, **reinforcement** / **suppress**, **sweep** + checkpoints, **WM-first workflow egress** with webhook fallback; MemGraph on Redis per design spec. **Follow-on (non-blocking):** registry **JWKS** / managed key rotation | 3, 4 (for async mem workflows enqueue) | B3.1–B3.2, B3.6, B3.1.2 latency classes |
| 6 | **Memory workflows** | On **mem add**, enqueue post-processing: distillation, preference/outcome tags, summaries, sanity checks, optional promotion **gates** toward knowledge (policy-bound) | 4, 5 | B3.5, B3.9, B5.2 (system vs tenant distinction) |
| 7 | **Agent FS + dashboard (Phase 1)** | CRUD abstraction for memory/knowledge artifacts; **in-memory Redis** backing; admin/operator UI: browse namespaces (memory, learnings, knowledge refs), safe edits per policy | 5, 6 | B7.2 Phase 1, B1.4 (learnings visibility) |
| 8 | **Agent scheduler & task scheduler** | Deferred and **cron-style** scheduling; timezone-aware; dedupe/cancel; schedules invoke **workflows** (no guardrail side channel) | 4, 3 | B6.4 |
| 9 | **Knowledge ingestion (Phase 1)** | Extend **`apps/knowledge-source`**: upload + **URL**/crawl; **Supabase Storage** for all uploaded files and blob **contentRef**s; **pgvector** in **Supabase Postgres** for chunk embeddings; extract → transform → chunk → index per [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md); **Gemini** quick-extract + embeddings. **Implementation gate:** row **4** (workflows) ready before **production** crawl, orchestration (**I3–I4**), WM enqueue (**I8–I9**); persistence = **Supabase tables** (no separate object-store SKU in Phase 1). **Minimal KaaS (Phase 1):** thin service with **query + retrieval** over published corpora ([§E.1](#e1-knowledge-ingestion-phase-1) **I10**). | **4**, 3, 2 | B8.1, B8.3–B8.5 |
| 10 | **Knowledge graph & KnowledgeNode** — **IN PROGRESS** | Graph-native representation: nodes, typed links, **regions**/**triggers** (B4); **KnowledgeNode** as specialized MemNode; **authorization at query time**; hybrid retrieval (top-n + graph depth/breadth). **Sequencing:** **G2** (persistence) **before** **I8** where possible, or **graph-write fixtures** until **G2** ships. See [§E.2](#e2-knowledge-graph-phase-1-in-progress). | 5, 9 | B3.2, B4.1–B4.2 |
| 11 | **Knowledge processing workflows** | System/knowledge agents: normalization, enrichment, link inference, quality gates, post-processing; wired through workflow manager | 4, 9, 10 | B4.3, B5.2, B8.4, B8.6 |
| 12 | **Workflow & activity dashboards** | Author/draft **agent workflows** (managed definitions), assign to agents, manual/automatic triggers, run timeline, step traces, failures/retries | 4, 3, 8 | B5.1, B5.4, B6.1 |
| 13 | **Integrations (tool runners)** | CRM, email, calendar, telephony/voice hooks as needed; capability tiers; audit on every external call | 3, 4, 2 | B7.3, trust boundaries (system context) |

---

## Cross-stream dependency diagram (logical)

```mermaid
flowchart TB
  subgraph foundation [Foundation]
    K8R[K8s research]
    K8C[Cluster and pod classes]
  end
  subgraph definitions [Definitions]
    AG[Agent registry and skills]
  end
  subgraph orchestration [Orchestration]
    WF[Workflow manager and system agent]
    SCH[Schedulers]
  end
  subgraph cognition [Memory and knowledge]
    MEM[AgentMem Redis]
    MW[Memory workflows]
    FS[Agent FS Phase 1]
    ING[Knowledge ingestion]
    KG[Knowledge graph and KnowledgeNode]
    KW[Knowledge workflows]
  end
  subgraph surfaces [Operator surfaces]
    DB[Dashboards]
  end
  subgraph external [External]
    INT[Integrations]
  end
  K8R --> K8C
  K8C --> AG
  AG --> WF
  WF --> MEM
  MEM --> MW
  MEM --> FS
  MW --> FS
  WF --> SCH
  WF --> ING
  ING --> KG
  MEM --> KG
  KG --> KW
  WF --> KW
  AG --> DB
  WF --> DB
  SCH --> DB
  FS --> DB
  ING --> DB
  AG --> INT
  WF --> INT
  K8C --> INT
```

**Note (Phase 1):** **Knowledge ingestion** implementation that enqueues **Workflow Manager** jobs (**crawl, orchestration, I8–I9**) is **gated on row 4**; **Supabase Storage + pgvector** and **`knowledge-source`** DDL may proceed earlier.

---

## Detailed task tables by theme

### A. Runtime — Kubernetes — **COMPLETE**

| Task | Status | Outcome / decision | Notes |
|------|--------|-------------------|--------|
| Compare managed K8s vs self-managed; sandbox options (gVisor, Kata, namespace isolation) | **COMPLETE** | **Decision:** Run **Kubernetes** on **GKE** (or equivalent managed control plane) with **gVisor** for **agent sandboxes**. **Minimum cluster size:** **3 nodes** for Phase 1 trial topology. **Data-plane CNI:** default GKE networking for Phase 1; **Cilium** for data-plane networking is **targeted for Phase 2/3** (document migration path in ADR). | ADR: cost, ops, compliance, sandbox blast radius. **Implementation:** [agent-runtime README](../../../agent-runtime/README.md). |
| Define **super / system / worker** placement, resource profiles, network policies | **COMPLETE** | **Topology:** Three workload **classes** on a **minimum 3-node** pool (scale nodes out as replica count and load grow). **Super pods:** orchestration, **incoming workflow job submission**, **agent monitoring and reporting**, and **management** plane concerns. **System pods:** **all system workflows**—knowledge ingestion, **memory** processing, knowledge post-processing, and other **system agents**. **Worker pods:** **application / tenant agent workflows** only. **Replicas (initial targets):** super **2**, system **3**, worker **5**—tune per environment; spread across nodes with **anti-affinity** where practical. **Isolation:** the three pod types provide **separate privilege tiers** for **network** and **data** access plus **resource guarantees** for reliable execution (NetworkPolicy, quotas, gVisor where applicable—finalize in manifests). | Manifests in repo (`apps/agent-runtime/k8s/autopilot`); B7.4 no lateral escalation across classes. |
| Control plane vs data plane | **COMPLETE** | **Control plane:** keep messages **minimal**—workflow **trigger**, **monitoring**, **status** updates, and other **necessary internal agent coordination**; target **under 1 KB** typical, **hard max 3 KB** per message (enforce in code and ingress sidecars as feasible). **Data plane:** bulk reads/writes via **Redis**, **blob** stores, **vector** (Supabase/pgvector), and **Supabase** relational data as needed for Phase 1—control messages carry **references**, not payloads (B7.1). | Align with detailed **Decision (Phase 1)** row in *Open decisions*; redis/blob boundaries. |
| **K8s config + GKE baseline deploy** | **COMPLETE** | Produce **version-controlled manifests** (Helm/Kustomize or raw YAML) for **super**, **system**, and **worker** workloads; include **namespaces**, **NetworkPolicy** stubs, **RuntimeClass** / Agent Sandbox wiring for workers; **deploy a minimal working config** to a **non-prod GKE** project and capture a short **runbook** (prereqs, `gcloud`/CI steps, smoke checks). | **Options, rationale, pricing/latency tables, and draft YAML:** [GKE-Super-System-Worker-Runtime-Options-and-Config.md](./k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md). **Runbook and deploy:** [agent-runtime README](../../../agent-runtime/README.md). |

### B. Agents — creation and governance (Phase 1 depth) — **COMPLETE**

| Task | Status | Outcome | Notes |
|------|--------|---------|--------|
| Agent CRUD + versioning | **COMPLETE** | Stable agent IDs bound to tenant | B1.1; design: [Task B — Gentic Admin Page Design](./design-docs/B1-Task-B-Gentic-Admin-Page-Design.md) |
| Skills catalog + binding | **COMPLETE** | Skills visible to **system admins**; capability mapping | Distinct from workflows (B5.1); design: [Agent Skills Design Doc](./design-docs/Agent-Skills-Design-Doc.md); implementation: `/askable/admin/skills` catalog + agent skill binding |
| Activity and scheduler logs | **COMPLETE** | Queryable logs with tenant/user/session correlation | B1.5; design: [Task B — Activity and Scheduler Logs Design](./design-docs/B1-Task-B-Activity-and-Scheduler-Logs-Design.md); implementation: `/admin/logs/[agent-id]` + `/api/admin/logs/[agentId]` |

### C. AgentMem and MemGraph (Phase 1) — **COMPLETE**

| Task | Status | Outcome | Notes |
|------|--------|---------|--------|
| AgentMem + MemGraph design doc | **COMPLETE** | Detailed design aligned to B3 and B4; includes data model, retrieval, workflows, privacy, performance, and implementation tasks | Design doc: [Askable-Agent-Mem-Design-Specification.md](./design-docs/Askable-Agent-Mem-Design-Specification.md); **§14** is the live implementation checklist (keep in sync with code) |
| Redis data model for spaces, MemNodes, links | **COMPLETE** | `apps/agent-mem` Redis repository; **dual link indexes** (`lf` / `lt`); sweep **incremental cursor** + checkpoint keys; tenant/user isolation | Phase 1 MemGraph shape delivered; ongoing perf validation vs B3 targets may continue under spike **S3** without blocking “complete” for core interfaces |
| Implement retrieval modes | **COMPLETE (Phase 1+)** | **keyed**, **graph** (BFS, caps), **qna** (lexical + optional **`queryEmbedding` / `memEmbedding`** cosine blend), **graph_semantic** (semantic seed selection + graph expansion + merged ranking), optional Gemini rerank hook | REST **`POST /api/mem/query`**; embedding pipeline supports centralized provider URL integration (`AGENT_MEM_EMBEDDING_PROVIDER_URL`) with deterministic fallback + strengthened vector candidate planning (multi-probe + lexical backfill) and optional Gemini rerank adapter (`AGENT_MEM_GEMINI_RERANK_URL`). |
| Service + REST (Phase 1 slice) | **COMPLETE** | Authenticated **add**, **query**, **node GET**, **links** (**`?direction=outgoing|incoming`**), **link POST/DELETE**, **`GET /api/mem/spaces`**, **suppress**, **reinforce**, **delete-by-user**, **sweep** + **progress/last** GETs | **Deployment:** env **`AGENT_MEM_*`** (static token, optional **`AGENT_MEM_JWT_HS256_SECRET`**, optional **`AGENT_MEM_JWT_ISSUER`** / **`AGENT_MEM_JWT_AUDIENCE`**, optional fixed tenant, **scopes** ceiling, optional **space allowlist** from **`apps/agent-mem/src/cms/`**). **Optional hardening:** registry **JWKS / key rotation** (design spec §14) |
| Debug / operator pages | **COMPLETE (Phase 1+)** | **`/dashboard/retrieval`**, **`/dashboard/sweeps`**, **`/dashboard/operations`** | Query playground + node lookup + sweep controls + operator overview (`/api/mem/operator/overview`) with nodeType/tag/time-window drill-down filters and suppression CSV export; activation-graph visualization can iterate in later UX passes |
| Reinforcement + suppression + workflow egress | **COMPLETE (Phase 1+)** | REST mutations + library **`apply*`**; **WM-first egress** via typed **`workflow-manager-client`** with durable lifecycle (idempotent envelope, bounded backoff retries, optional terminal-status reconciliation), plus **agent-runtime** enqueue fallback (**`POST /jobs`**) and **`workflow-webhook-client`** fallback (**timeout**, opt-in **retries**, **`Idempotency-Key`**, optional **HMAC**) | **`mem.node.updated`** after reinforce/suppress; **`mem.node.added`**, **link** events, **sweep.completed**; async processors for distillation/collective/link/reinforcement/suppression per master row **6** |

**Landed in repo (summary):** Zod **`memWorkflowEventSchema`** including **`mem.node.updated`**; Redis repo **`listLinksTo`**; **`workflow-webhook-client`** transport options; JWT HS256 Bearer path; **`qna`** embedding blend + managed deterministic embeddings + ANN-like LSH prefilter + `graph_semantic` mode; **`AGENT_MEM_SWEEP_CRON_SECRET`** sweep path (default **`mem:sweep`**, optional **`AGENT_MEM_SWEEP_CRON_SCOPE=mem:*`**); **`GET /api/health/ready`**; sweep status view includes WM definition preflight cache posture; debug WM routes for instance + definitions (`GET /api/mem/workflow/instance/:id`, `GET /api/mem/workflow/definitions`, `GET /api/mem/workflow/definition/:key/:version`); operator overview route (`GET /api/mem/operator/overview`) + operations dashboard; route-handler coverage for WM/sweep and operator overview endpoints; opt-in running-service e2e for WM/sweep routes (`workflow-routes.e2e.integration.test.ts` with **`AGENT_MEM_E2E=1`**) and for an end-to-end add/query/link/reinforce/suppress/sweep/delete-user flow (`service-flows.e2e.integration.test.ts` with **`AGENT_MEM_E2E=1`** + Redis URL); load harness script for add/query/sweep latency sampling with optional delete-user calls (`npm run load:harness` + `AGENT_MEM_LOAD_DELETE_EVERY`); integration tests for Redis when **`REDIS_URL`** / **`AGENT_MEM_INTEGRATION_REDIS_URL`** is set.

**Phase 1 exit:** MemGraph + retrieval interfaces meet the **Phase 1** contract in the AgentMem design spec; remaining items are **hardening** (JWKS, SLO baselines, UX depth), not blocking graph semantics.

### D. Workflows (Phase 1)

Normative **Workflow Manager** implementation design: [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md). **Phase 1 operator UI (Markdown + observability stub):** [`apps/workflow-manager`](../../../workflow-manager/README.md) (`npm run dev` in that app, port **3020**). Platform contract: [B5-Workflow-Architecture-Design.md](./design-docs/B5-Workflow-Architecture-Design.md); runtime: [B6-Runtime-Execution-Architecture-Design.md](./design-docs/B6-Runtime-Execution-Architecture-Design.md).

#### D.1 Workflow engine and Workflow as a Service (Phase 1 implementation)

This table is the **Phase 1 implementation plan** for master row **4** (and cross-cuts rows **6**, **8**, **9**, **11**, **12** where shown). Persistence and messaging follow **§1.6 D7** in the WM spec (**Supabase** durable, **Redis** control).

**Status legend:** **Not started** — no implementation yet. **In progress** — partial code or schema in repo; may need DB migrate, hardening, or follow-on tasks. **Done** — meets the row outcome for Phase 1 as written (subject to review).

| # | Status | Task | Outcome | Depends on | Notes |
|---|--------|------|---------|------------|--------|
| **W1** | In progress | **Supabase durable schema** | Tables (or RPCs) for **definitions**, **instances**, append-only **transition / completion** events; **join** / shard counters for `parallelMap`; **HITL** wait markers (`awaiting_human`, resume token metadata) | 2, 3 | **Applied (shared dev):** `20260513180000_askable_wm_phase1_tables` (DDL) + `20260514051350_wm_phase1_tables` (Prisma FK/index renames). Notifications: `migration-notifications/20260513180000_askable_wm_phase1_tables.md`, `20260514051350_wm_phase1_tables.md`. **Remaining for full W1 text:** optional join/HITL-specific columns if not covered by transitions-only modeling. |
| **W2** | In progress | **Redis control channels** | Queues/streams for **`WorkflowCompletionMessage`**, retry scheduling, orchestrator wake-ups; **not** sole source of recovery truth | W1 | Stream `askable:wm:completion:v1`; XADD publisher + **XREADGROUP consumer tick** `POST /api/v1/internal/completion-consumer/tick` (Bearer, query `count` / `blockMs`). Dedupe via `payloadJson.redisStreamId` and optional **`completionDedupeKey`** (HTTP + consumer). Pending entries left unacked when instance missing. |
| **W3** | In progress | **Workflow as a Service HTTP API** | `POST/GET` definitions; `POST/GET` instances; **`Idempotency-Key`** on start; **`X-Correlation-Id`**; list/filter instances | W1 | `apps/workflow-manager` `/api/v1/definitions` (**POST** → **`registerAskableWmDefinition`**), **`POST /api/v1/definitions/compile`**, `/api/v1/instances`, **`GET /api/v1/instances/[instanceId]?tenantId=&transitionLimit=`** (append-only **transitions**, default 500, max 500), `/api/v1/workflow-completions` (**`STEP_COMPLETED`** + optional **`executionStatus`** `failed`\|`retry`, **`STEP_SHARD_COMPLETED`**, **`STEP_FAILED`**, **`completionDedupeKey`**; responses may include **`stepRetry`**), internal completion-consumer **tick**. |
| **W4** | In progress | **WM service authentication** | **Bearer** or **JWT** on WM APIs (per deploy); tenant-scoped mutating routes | W3 | Bearer via **`WORKFLOW_MANAGER_API_TOKEN`**. Optional HS256 JWT via **`WORKFLOW_MANAGER_JWT_HS256_SECRET`** (+ optional **`WORKFLOW_MANAGER_JWT_ISSUER`** / **`WORKFLOW_MANAGER_JWT_AUDIENCE`**); mutating **`assertCanMutate`** and **`assertWorkflowCompletionAuthorized`** use **`@repo/lib/gentic/jwt-hs256-verify`**. Tenant-scoped enforcement on routes still TBD. |
| **W5** | In progress | **Compiler / bind (Phase 1 minimal)** | **Sequential** step graph from Markdown/YAML; **`parallelMap`** descriptor on steps that need it; **minimal** `policySnapshot` (empty default **D10**); **new `definitionVersion` per material change** (**D11**) | W3 | **LLM compiler (Gemini):** `@repo/lib/gentic/wm` `compileWorkflowWithLlm` — accepts **Markdown** or **plain text**; `inputFormat`: `markdown` \| `text` \| `auto` (heuristic). Env: `WORKFLOW_MANAGER_GEMINI_API_KEY` or `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`; optional `WORKFLOW_MANAGER_COMPILER_MODEL` (default `gemini-2.0-flash`). **`POST /api/v1/definitions/compile`** (`workflowSource` or `sourceMarkdown`). **`POST /api/v1/definitions`** compiles `sourceMarkdown` when `compile` ≠ false. |
| **W6** | In progress | **K8s execution dispatch** | Step jobs run on **system** / **worker** pods with **B5.3 envelope**; payload refs only on control path | 2, W3 | **Partial:** Redis **`askable:wm:dispatch:v1`** **`json`** envelope **`schemaVersion` 2**. **In-repo:** stub tick **`dispatch-consumer/tick`**, worker tick **`dispatch-worker/tick`**, **`npm run wm:dispatch-worker-sample`**, **`npm run wm:dispatch-executor`** (shared **`src/lib/wm-dispatch-worker-process-batch.ts`**: **sequential** **`STEP_COMPLETED`**; optional **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** for **dev** synthetic **`STEP_SHARD_COMPLETED`** on **`parallelMap`** parents; **`human_approval`** ack-only on HTTP path). **K8s:** **`CronJob`** + **`deployment-dispatch-executor.yaml`**. Real per-shard / per-URL workers and platform job submitters remain deployer-owned. |
| **W7** | In progress | **Async completion pipeline** | Worker → **Redis** completion message → **durable consumer** appends **Supabase** → orchestrator advances / retries | W1, W2, W6 | **HTTP ingest** + **Redis consumer tick** persist completions. **`advanceAfterStepCompleted`**: on successful **`STEP_COMPLETED`**, match `currentStepId`, then **`STEP_ENQUEUED`** for next step or **`WORKFLOW_COMPLETED`**. **Failed** **`STEP_COMPLETED`** (**`executionStatus`** / envelope **`status`** `failed` \| `retry`) → **`maybeRetryStepAfterFailedCompletion`** (bounded **`STEP_RETRY_SCHEDULED`** + re-dispatch, see **W8**). **`STEP_FAILED`** on current step → instance **`FAILED`**. **`parallelMap`**: **`STEP_SHARD_COMPLETED`** → **`maybeSatisfyParallelMapJoinAfterShard`** (**W9**). |
| **W8** | In progress | **Retries & idempotency** | Bounded retries + jitter per step; **dedupe** completion keys `(instanceId, stepId, shardId?, seq)`; non-idempotent steps use idempotency templates | W7 | **Partial:** **`completionDedupeKey`** + Redis stream id dedupe; **`STEP_RETRY_SCHEDULED`** + **`STEP_ENQUEUED`** re-fire for **sequential** steps after failed completion, capped by **`WORKFLOW_MANAGER_MAX_STEP_RETRIES`** (default 3); random **`suggestedBackoffMs`** ≤ **`WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX`** (default 5000). Exhaustion → **`STEP_FAILED`** (`retry_exhausted`) + instance **`FAILED`**. **No** worker-enforced sleep in WM. WM spec §8 |
| **W9** | In progress | **`parallelMap` join (crawl-scale)** | Fan-out **N** shard jobs (e.g. **50** URLs); **`STEP_SHARD_COMPLETED`** → **`JOIN_SATISFIED`** → **`STEP_COMPLETED`** → next sequential step | W5, W7 | **Partial:** `parallelMap.maxShards` = required distinct successful **`STEP_SHARD_COMPLETED`** rows (`shardStatus` ≠ `failed`; Redis maps `status: failed` → `shardStatus: failed`). **`all_succeeded`:** any failed shard → durable **`STEP_FAILED`** + instance **`FAILED`**. Per-`(instanceId, stepId, shardId)` dedupe. **`SELECT … FOR UPDATE`** instance row before join. **`POST /api/v1/workflow-completions`** validates **`stepId` + `shardId`**; response **`parallelMapJoin`** (`joined` \| `join_pending` \| `map_failed` \| `skipped`). External **`STEP_COMPLETED`** on a **`parallelMap`** step is skipped (**join path only**). WM spec §1.6 D3, §8 |
| **W10** | In progress | **HITL definition step** | Step type **`human_approval`** (email + token); **`HITL_REQUESTED` / `HITL_RESOLVED`** events; **`awaiting_human`** instance state; timeout branches | W1, W7 | **Partial:** resume **`resumeToken`** (plaintext once; **`resumeTokenSha256`** + optional **`hitlExpiresAt`** on **`HITL_REQUESTED`**); compiled **`timeoutSeconds`** / **`onTimeout`**; **`POST /api/v1/internal/hitl-expiry/tick`** applies timeouts; **`HITL_RESOLVED`** via **`resumeToken`** when API token set and no Bearer; **`advance.hitlAwaiting`** / **`POST /instances`** **`hitl`**. **No** outbound email yet. WM spec §10.1 |
| **W11** | Not started | **Pause / interrupt / resume** | Durable **interrupt**; operator **pause** distinct from HITL; **resume** paths audited | W3, W7 | WM spec §11 |
| **W12** | Not started | **System vs tenant class enforcement** | `workflowClass` authoring rules; stronger audit fields on **system** instances | W3 | WM spec §9 |
| **W13** | Not started | **Owning-component definition registration** | Each **`definitionKey`** registered by owning service (`packages/lib` **AgentMem**, **`knowledge-source`**, etc.); handlers live in owner codebase (**§9.1**) | W5, W3 | WM spec §1.6 D9 |
| **W14** | In progress | **AgentMem → durable WM** | Replace or narrow **stub** egress: definitions pre-registered; instances durable; keep **webhook** / **`POST /jobs`** fallback until parity (**completion** still flows via **W7** contract) | W3, W7, 5 | **Partial:** **`apps/agent-mem`** **`workflow-manager-client`** uses WM **`/api/v1/definitions`** + **`/api/v1/instances`** by default (`AGENT_MEM_WORKFLOW_MANAGER_API_MODE=legacy` for old **`/v1/workflows/*`**); **`workflow-stub`** passes event **`tenantId`** into definition pre-register; optional **`AGENT_MEM_WORKFLOW_SKIP_RUNTIME_WHEN_WM_CONFIGURED`** / **`AGENT_MEM_WORKFLOW_SKIP_WEBHOOK_WHEN_WM_CONFIGURED`** narrow legacy egress when WM base URL is set; **`GET …/workflow/instance/[id]`** accepts **`tenantId`** query for v1 status. **`AGENT_MEM_WORKFLOW_WM_STRICT=1`** disables runtime/webhook fallback when WM is configured but instance start is not accepted. Opt-in **`AGENT_MEM_WM_AUTO_COMPLETE_MEM_INGEST_STEP`** completes the mem-ingest **`STEP_COMPLETED`** when WM accepts (with **`traceId`** → **`X-Correlation-Id`** on WM HTTP calls). **`apps/agent-runtime`** worker: **`AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL`** + optional Bearer; job **`payload.wmStepCompletion`** (optional **`correlationId`**) → **`POST /api/v1/workflow-completions`**. WM §12.3 |
| **W15** | In progress | **`workflow-manager` app + registry** | Operator Markdown in **`apps/workflow-manager`**; **publish/register** definitions into WM on save or CI (no orphan files in prod) | W3, W5 | **`wm-register-definition`**: `registerAskableWmDefinition`, `definitionVersionFromContent` (sha256 content id), `shouldRegisterDefinitionAfterFileSave` (`WORKFLOW_MANAGER_DISABLE_WM_REGISTER=1` skips). Dashboard **save/create** registers after disk write; tenant **`WORKFLOW_MANAGER_WM_TENANT_ID`** (default `workflowManagerLocal`). **CI:** **`npm run wm:ci-register-definitions`** + **`.github/workflows/workflow-manager-ci-register-definitions.yml`** (secrets **`WM_CI_REGISTER_*`**). [workflow-manager README](../../../workflow-manager/README.md) |
| **W16** | In progress | **Observability (WM)** | Metrics (starts/sec, failures, queue depth, p95 step latency); logs with **correlationId**; **S5** redaction; trace WM→worker | W7, 3 | **Partial:** **`GET /api/observability/summary`** + dashboard: **`deployment`** (incl. **`metricsScrapeTokenConfigured`**), **`process`**, stub instance counts, **`httpMetrics`**, live **`redisStreams`** / **`queues`** when Redis URL set. **`GET /api/v1/internal/metrics`**: Prometheus (**`wm_http_*`**, **`wm_redis_*`** stream / XPENDING gauges when Redis configured); **`X-WM-Metrics-Token`** when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`** set. AgentMem / agent-runtime forward correlation on **`workflow-completions`** where applicable. Histograms, redaction, distributed tracing still TBD. WM spec §14 |
| **W17** | Not started | **Backpressure** | WM surfaces **429** / queue-depth signals when Redis or executor saturated (**B5.4**) | W2, W3 | WM spec §4 |
| **W18** | In progress | **Replay & chaos (spike S2 / WM8)** | Redis consumer killed mid-stream → **no corrupt joins**; replay from **Supabase** + redelivered messages | W1–W9 | **Partial:** opt-in **`wm-w18-replay.integration.test.ts`** (**`WM_REPLAY_INTEGRATION=1`** + **`DATABASE_URL`**): (1) same **`STEP_SHARD_COMPLETED`** stream id after join → single **`JOIN_SATISFIED`** / **`WORKFLOW_COMPLETED`**; (2) replay same id **before** join completes → still one join after second shard. See **`apps/workflow-manager/README.md`**. Broader Redis+XACK harness TBD. |
| **W19** | Not started | **Schedulers invoke WM** | Row **8**: cron/timer triggers call same **start/status** APIs with **dedupe** and **cancel** | 8, W3 | B6.4 |
| **W20** | In progress | **Askable operator workflow UX** | Row **12**: instance timeline, step traces, failures/retries in product admin (may embed or link **`workflow-manager`**) | 12, W3 | **Partial:** **`GET /api/v1/instances/[instanceId]`** returns instance + ordered **transitions** (bounded by **`transitionLimit`**, default 500) for timeline-style clients; product UI and retries still TBD. B5.1, B5.4 |
| **W21** | In progress | **Workflow Manager automated tests** | **`apps/workflow-manager`** and **`@repo/lib/gentic/wm`** covered by **unit** tests (pure helpers, Zod schemas, orchestration guards) and **integration** tests (HTTP **`/api/v1/*`**, internal ticks, Redis streams when URL set); CI runs unit suite every PR; integration gated on env / testcontainers or shared dev DB + Redis as chosen | W3 | **Partial:** WM: **`api/v1/instances`** + **`api/v1/workflow-completions`** route tests (mocked Prisma / libs), plus prior lib tests; **`.github/workflows/wm-and-lib-wm-unit-tests.yml`** runs WM app + **`packages/lib`** **`gentic/wm`** on PRs. Opt-in **`WM_REPLAY_INTEGRATION`** (**W18**). **TBD:** broader **`/api/v1/*`** coverage; Redis in CI optional. |

##### D.1.1 WM progress snapshot and next steps

**In repo (control plane + operator, 2026):** Shared **Supabase** models **`AskableWmDefinition`**, **`AskableWmInstance`**, **`AskableWmTransition`** with migrations; **Redis** completion stream + **XREADGROUP** consumer tick; **LLM** workflow compile in **`@repo/lib/gentic/wm`** (includes **`human_approval`** + optional **`timeoutSeconds`** / **`onTimeout`**); **`apps/workflow-manager`** **v1** REST (`/api/v1/*`) for definitions (register on save via **`wm-register-definition`**), instances (start with idempotency, **GET** includes transition timeline), workflow completions (**`STEP_COMPLETED`** with optional **`executionStatus`** / bounded **`stepRetry`**, **`STEP_SHARD_COMPLETED`**, **`STEP_FAILED`**, **`HITL_RESOLVED`** + **`hitlApproved`** + optional **`resumeToken`**, dedupe keys); **`advanceAfterStepCompleted`** + Redis **dispatch** with **B5.3** **`schemaVersion` 2** envelope; **`parallelMap`** join (**`JOIN_SATISFIED`**) and **shard / sequential failure → instance `FAILED`**; **HITL** approve/reject / timeout (**`finalizeHitlResolutionAfterAppend`**, **`hitl-expiry/tick`**); correlation headers on mutating routes. **`apps/agent-mem`** **`workflow-manager-client`** (default **v1** WM base URL + Bearer) registers the memory-ingest definition and starts instances on workflow egress (**W14** partial); optional skip-runtime/webhook flags when WM URL is set; **`traceId`** on events maps to WM **`X-Correlation-Id`**. **`apps/agent-runtime`** can **`POST /api/v1/workflow-completions`** after mem jobs when **`payload.wmStepCompletion`** is set (**W14**). WM mutating auth: static **`WORKFLOW_MANAGER_API_TOKEN`** and/or HS256 JWT (**`WORKFLOW_MANAGER_JWT_HS256_SECRET`**, optional **`iss`/`aud`**). Observability: summary + Redis stream snapshot, **`httpMetrics`**, Prometheus **`GET /api/v1/internal/metrics`** with optional metrics scrape token + Redis gauges (**W16** partial). **W18:** opt-in Prisma integration tests (**`parallelMap`**: replay after join; replay before join). **W21:** **`/api/v1/instances`** + **`/workflow-completions`** route tests, CI workflow **`wm-and-lib-wm-unit-tests.yml`**, plus **`wm-http`**, envelope classification, definition version helper, **`@repo/lib/gentic/wm`** (**`first-step`**, **`graph-nav`**, **`hitl-resume`**).

**Next (recommended order):** **(1)** **W6** follow-on — production **parallelMap** / crawl executors (real **`STEP_SHARD_COMPLETED`** per shard) and platform job submitters beyond the in-repo HTTP loop; **(2)** **W14** follow-on — tune **`wmStepCompletion`** / auto-complete vs dispatch dedupe in each environment; further narrow **webhook** fallback if desired. **(3)** **W16 / W4** — extend WM metrics (latency histograms) + tenant-scoped mutating auth; JWT path landed for HS256 service tokens. **(4)** **W18 / S2** — expand replay tests (pending-before-join replay, multi-shard redelivery, Redis+XACK harness); opt-in **`parallelMap`** replay test landed. **(5)** **W8** follow-on — per-definition **retryPolicy** / idempotency templates (not only global max). **(6)** **W10** follow-on — HITL **outbound email** (templates / integration). **(7)** **W20** — embed or link timeline UI in Askable admin. **(8)** **W21** — **`apps/workflow-manager`** + **`@repo/lib/gentic/wm`** unit and integration tests (can proceed in parallel once **W3** surface exists).

**Cross-stream notes:** **Memory workflows (row 6)** depend on **W14** + processors on **system** workers. **Knowledge ingestion I3–I4–I8 (row 9)** depend on **W3, W7, W9** for crawl/orchestration. **Knowledge processing (row 11)** depends on **W3** + **G2** handoff. **Global defaults** for retention/retry ceilings: WM spec **§1.6 D6** (configure in Supabase seed or WM config table).

### E. Knowledge ingestion and graph (Phase 1)

#### E.1 Knowledge ingestion (Phase 1)

Normative design: [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) (sources, ETL, loaders, chunking, privacy, KaaS). Architecture bridge: [B8-Knowledge-and-Ingestion-Architecture-Design.md](./design-docs/B8-Knowledge-and-Ingestion-Architecture-Design.md). This table is the **Phase 1 implementation plan** for master row **9**; handoff to the knowledge graph is **I8** (feeds **§E.2** G2/G8).

**Phase 1 pinned engineering decisions**

| Topic | Decision |
|-------|----------|
| **Service boundary** | Extend **`apps/knowledge-source`** for ingestion, orchestration hooks, and (minimal) KaaS query/retrieval surfaces—**not** a new standalone ingestion app in Phase 1 unless ADR says otherwise. |
| **Blob / object storage** | **Supabase Storage** is the **Phase 1** storage layer for **all** uploaded files and staged blobs (`contentRef` in the canonical envelope). No separate S3/GCS SKU required for Phase 1. |
| **Vector index** | **pgvector** in **Supabase Postgres**; same tenancy and SQL/RPC patterns as other `knowledge-source` persistence. |
| **Persistence** | **Supabase tables** (+ Storage buckets) hold ingest jobs, checkpoints, chunk rows, embedding metadata, and publication read models. |
| **Workflow gate (row 4)** | **Start** end-to-end ingestion work that depends on **Workflow Manager** (**I3**, **I4**, **I8**, **I9**) **after** row **4** is ready. **I1–I2**, schema design, and **Supabase** DDL may proceed in parallel. |
| **I8 vs G2 (row 10)** | Prefer implementing **§E.2 G2** (`KnowledgeNode` / `KnowledgeEdge` persistence in Supabase or chosen store) **before** **I8**, **or** use **graph-write fixtures** so **I7** is testable without blocking on full graph production. |
| **KaaS (I10)** | **Minimal Phase 1:** service exposes **query + retrieval** over published corpora (manifest/freshness as needed for correctness), **not** the full multi-tenant connector marketplace UI. |

**Row 5 (AgentMem) vs ingestion:** Row **5** is **COMPLETE** and is **not** a prerequisite for **I1–I7** or for writing **`KnowledgeNode`** rows to **Supabase** from ingestion. **Row 5** remains in the **master dependency** of **row 10** for **MemNode lineage**, **hybrid retrieval** that blends organizational knowledge with **memory**, and **cross-plane** contracts (B3.2). Ingestion pipelines **do not** need to call AgentMem to persist chunks if **G2** lives in **Supabase**.

| # | Task | Outcome | Depends on | Design spec |
|---|------|---------|------------|-------------|
| **I1** | **Sources & collections (Phase 1)** | **`SourceBinding`** (or equivalent) for **file upload** and **website / URL** only; **`tenantId`** + **`knowledgeCollectionId`** on every path; sync model = upload event or URL **cadence / manual refresh**; extension fields reserved for Drive/Box/SQL/CDC (**not implemented P1**) | 2, 3 | §3, §1.6 |
| **I2** | **Upload path + blob durability** | **`contentRef`** points to objects in **Supabase Storage**; versioning / **idempotent** re-upload and **supersedes** metadata for replay | I1, 2 | §3.3, §10 |
| **I3** | **URL fetch + crawl worker** | Robots-aware behavior, configurable crawl depth/hosts, **job status** (queued/running/succeeded/failed), **errors** + **replay** from checkpoint | I1, **4** | §3, §10 |
| **I4** | **Ingest orchestration** | Durable **ingest jobs** with **correlation IDs** across stages (B1.5); **checkpoint** store (Supabase); **internal** `version` / **`supersedes`** on re-ingest (CDC-ready envelope) | **4** | §3.2, §4, §10 |
| **I5** | **Extract — classifier + loader registry** | **Low-latency classifier** routes `documentClass`; **`DocumentLoader`** registry with **quick-extract** default via **Gemini Files API**; optional **multi-format** extraction variants with explicit **authoritative-for-graph** flag; **no native per-format parsers required** in P1 | I2, I3, I4 | §4.1, §5, §11 |
| **I6** | **Transform — privacy lane v1** | Configurable **PII masking** (rule packs versioned + audit metadata); **DE-Id** for configured identifiers (**mapping** or **heuristic** mode per spec); **quarantine** or block on policy failure; **no Re-Id in ingest** (query-time only) | I5 | §4.2, §8 |
| **I7** | **Load — chunking + embeddings** | **`ChunkingConfiguration`** shipped for **fixed-token** and **structure-aware** (minimum); document **late** / **LLM-based** strategies as config options (may ship **stub** or single-tenant experiment behind flag); **parent→chunk** linkage; **`gemini-embedding-2`** (or platform successor) → **pgvector** rows / RPCs in **Supabase** | I6 | §4.3, §6, §11 |
| **I8** | **Graph handoff + enqueue node workflows** | Upsert **`source_document`** / **`source_chunk`** (or equivalent) + provenance edges per [knowledge graph spec](./design-docs/Askable-Knowledge-Graph-Design-Specification.md) into **G2**-backed tables **or** validated **fixtures**; **durable enqueue** to Workflow Manager for **kg.ingest** / derivation lane (**at-least-once**, idempotent keys) | I7, **4**, **G2 or fixtures** | §4.3, §7; ingestion spec §1.2 handoff |
| **I9** | **Node processors (P1 slice)** | Baseline **tag rules** + at least one **type-specific** processor path (e.g. chunk tagging / metadata promotion) with **idempotent** writes; richer NER/RE/region jobs may overlap **row 11** — keep contracts stable | I8, **4** | §7 |
| **I10** | **KaaS publication + observability** | **Minimal KaaS:** **query + retrieval** APIs over published corpora; **corpus manifest** + **freshness** signals + **lag / degraded-read** hooks; metrics/logs **redact** sensitive spans per S5 | I8, 3 | §9, §10 |

**Phase 1 exclusions (by design):** external **CDC** connectors, native document parsers as default, **audio/video** sources (per open decisions in this plan), non-upload/URL **connectors** — remain extension points only.

#### E.2 Knowledge graph (Phase 1, in progress)

Normative design: [Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md) (B3.2, B4). Ingestion → graph handoff stays in **B8** / ingestion row **9**; this table tracks **graph + retrieval** deliverables for row **10**.

| # | Task | Outcome | Depends on | Notes |
|---|------|---------|--------------|--------|
| G1 | **Schema & ontology registry** | Versioned **`KnowledgeGraphSchema`** (or equivalent): node/edge types, derivation hooks, activation profiles, trigger catalogs; rollout/rollback story | 4, 5 | Align Phase 3 Mem “schema-first” split where practical |
| G2 | **`KnowledgeNode` / `KnowledgeEdge` persistence** | Durable vertices and typed edges with **`tenantId`**, provenance, policy fields; idempotent upsert on re-ingest; **Supabase tables** (or chosen SQL) aligned to [knowledge graph spec](./design-docs/Askable-Knowledge-Graph-Design-Specification.md). **May land before row 9** using **fixture ingest** or manual writes; **must** be ready (or superseded by equivalent fixtures) **before** **§E.1 I8** production handoff | 5, 9 (fixtures acceptable for early milestones) | Specialized MemNode lineage **B3.2** |
| G3 | **Regions & aggregates** | **`KnowledgeRegion`** (or equivalent), **`community_summary`**, optional **`regional_learnings`** / **`regional_insights`** materialization per spec | G2, 4 | B4.1 community/region semantics |
| G4 | **Hybrid retrieval engine** | Bounded **top-n** index slice + **graph activation** (depth, breadth, caps); tenant-tunable parameters | G2, G1 | B4.2 |
| G5 | **Classification → activation profile** | Query-time classification drives effective retrieval profile; trace fields (`queryClassification`, `resolvedProfileId`, `profileMergeChain`) | G1, G4 | Per knowledge graph spec §9.1 |
| G6 | **AuthZ at query** | No retrieval without permitted collections/regions/node classes; audit denials | 3, G2 | B4 |
| G7 | **Observability & query artifacts** | **`KnowledgeQueryPlan`** / trace persistence hooks for explainability | G4 | B4 / Part C |
| G8 | **Integration test path** | Smoke: ingest fixture corpus → graph nodes → hybrid query returns attributed chunks | G2–G4, 9 | Gates “in progress” → “complete” for Phase 1 slice |

**Previously combined row (moved):** “KnowledgeNode + graph builder” from the E.1 table is decomposed into **G2–G3** above so ingestion (E.1) and graph (E.2) ownership stay distinct.

### F. Schedulers

| Task | Outcome | Notes |
|------|---------|--------|
| One-shot and cron triggers | Same observability path as interactive | B6.4 |
| Idempotency keys | Prevent duplicate side effects on retry | B6.3 |

### G. Agent file system and dashboards

| Task | Outcome | Notes |
|------|---------|--------|
| FS API | CRUD with attribution; Phase 1 in-memory backing | B7.2 |
| Unified operator UI | Memory / learnings / knowledge views; workflow authoring | Ties B5 + B7 |

### H. Integrations

| Task | Outcome | Notes |
|------|---------|--------|
| Tool runner framework | Level 1–2 default; elevation path audited | B7.3 |
| CRM / email / calendar / phone connectors | At least one end-to-end per category for Phase 1 demo path | Map to skills |

---

## Merging or splitting work (practical notes)

| Question | Recommendation |
|----------|----------------|
| Combine **knowledge ingestion** with **knowledge graph + workflows**? | **Phase 1:** implement ingestion in **`apps/knowledge-source`** (extend in place); use **stages** extract → transform → load → Supabase **Storage** + **pgvector** → graph upsert (**I8**) → WM (**4**). Keep **separate work items** for **G2** vs **I8**; prefer **G2** first or **fixtures** so **I8** has a stable write surface. |
| **Memory workflows** vs **AgentMem** | Implement **thin write path** first (durable enqueue only), then enrich processors so conversational latency stays within B3 async write expectations. |
| **Dashboards** early or late? | Build **APIs and minimal internal pages** early (debug retrieval, workflow status); **polished operator UX** after core services stabilize. |

---

## Open decisions, research, and ADRs

Original questions remain in **Decision needed** (or **What to decide**) for traceability; **Decision (Phase 1)** records the current choice. Formal **ADRs** should still capture rationale, alternatives, and compliance evidence where noted. Time-boxed **research spikes** narrow implementation detail (schemas, latencies, ontology) after these defaults.

### Already called out elsewhere in this plan

| Area | What to decide or document | Where it appears | **Decision (Phase 1)** |
|------|----------------------------|------------------|------------------------|
| **Kubernetes** | Hosting (managed vs self-managed), **agent sandbox** posture (e.g. gVisor, Kata, namespace-only isolation), deployment and secrets/GitOps, HA and upgrade story | Master table row 1; detailed task table A (**COMPLETE**) | **Kubernetes on GKE** (managed control plane) with **gVisor** **agent sandboxes**; **minimum 3 nodes** for Phase 1 trial. **Cilium** data-plane CNI **deferred to Phase 2/3** (see detailed task table A). **Status:** **baseline delivered** in [agent-runtime](../../../agent-runtime/README.md); formal ADR may still be written for ops/HA narrative. |
| **Pod topology** | Concrete **super / system / worker** placement, resource profiles, network policies, identity boundaries (no lateral privilege escalation) | Master table row 2; detailed task table A (**COMPLETE**) | **Minimum 3-node** pool; three pod **classes**—**super** (orchestration, workflow ingress, agent monitoring/reporting, management), **system** (system workflows: knowledge ingestion, **memory** processing, knowledge post-processing, other system agents), **worker** (application agent workflows). **Replicas:** super **2**, system **3**, worker **5** (initial targets). Isolation + resource tiers per B7.4. **Status:** **baseline delivered** in [agent-runtime](../../../agent-runtime/README.md). |
| **Control vs data plane** | Which components emit **small control messages with references** vs move **blobs and large retrieval payloads**; Redis vs object store roles and hard limits | Detailed task table A (**COMPLETE**) | **Control plane:** **under 1 KB** typical, **max 3 KB** per message—triggers, monitoring, status, internal coordination only (references on control path). **Data plane:** **Redis** (MemGraph, hot paths); **knowledge uploads and blob payloads (Phase 1):** **Supabase Storage**; **knowledge vectors (Phase 1):** **Supabase Postgres + pgvector** (tables/RPCs owned by **`apps/knowledge-source`** ingestion design). **Supabase** relational for other Phase 1 app data as needed. **Agent FS (Phase 1):** **admin/dashboard-only**; reads **Redis config keys** (and metadata) to display; broader Agent FS evolution later. **Status:** **encoded in manifests and app** ([agent-runtime](../../../agent-runtime/README.md)). |
| **Knowledge formats** | Final **supported document types** for Phase 1 and explicit exclusions | Detailed task table E | Support **common document formats** in Phase 1. **Exclude audio and video** sources in Phase 1. |
| **K8s + sandbox ADR** | Single approved ADR before cluster work is considered “locked” | Done checklist | Write ADR to **encode GKE + sandbox-for-trial**, ops, and security assumptions; decision direction is set above. |

### Decisions implied by the architecture but not fixed in this plan

| Topic | Decision needed | **Decision (Phase 1)** | Notes |
|-------|-----------------|------------------------|--------|
| **Workflow durability** | Engine and persistence for **durable workflow instances** (replay, idempotency, visibility APIs) | **Custom** durable workflow engine: **Supabase (Postgres)** = authoritative instance + transition log + join/HITL state; **Redis** = async **completion / retry / status** control messages and orchestrator wake-ups; step work on **K8s** pods (**B7**). See [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) **§1.6**, **§2.1**, **§12.3**. | Aligns with B5/B6.3; spike **S2** validates replay after Redis loss. |
| **MemGraph storage shape** | How **graph-mode retrieval** is implemented: application graph on Redis, separate graph or vector layer, or hybrid | **Application-layer graph on Redis**—topology and **graph semantics** specified in **AgentMem / memory-graph design tasks**. | Validate latency vs B3 targets in spike S3. |
| **Vectors and hybrid retrieval** | **Embedding model**, dimensions, and **index serving** for top-n slice; how it combines with **graph depth/breadth** (B4) | **Embeddings:** **Gemini multimodal** **`gemini-embedding-2`** (confirm exact API model identifier in integration task). **Vector store (Phase 1):** **pgvector** in **Supabase Postgres**, implemented from **`apps/knowledge-source`** (same app as ingestion). **Blob/object store (Phase 1):** **Supabase Storage** for uploaded files and staged crawl payloads—**no separate object-store SKU** for Phase 1. Keep a **pluggable storage / vector interface** in code for later migration if needed. **Knowledge-graph activations, semantics, and ontology** are **designed in the knowledge-graph task** ([§E.2](#e2-knowledge-graph-phase-1-in-progress)). | Hybrid retrieval behavior still follows B4; implementation details in design spikes. |
| **Gemini and residency** | **Vertex AI vs other** Google API surfaces, default **region**, and whether prompts/retrieval payloads may leave approved boundaries | **All customer and agent data** stay in **self-hosted data containers** inside **cloud VPCs** in approved environments; posture must remain **compliance-aligned** (document regions and subprocessors in ADR). | Model API usage must still satisfy this boundary design. |
| **Worker multi-tenancy** | Isolation model for **worker pods** (labels, quotas, namespace-per-tenant, stronger isolation tiers) | **Agent sandboxes** provide isolation semantics. **Agents are instantiated per tenant**; workers **may pool capacity per tenant** where policy allows. | Maps to B7.4 and Part C security. |
| **Workflow definition packaging** | Where **managed definitions** live for Phase 1: repo/markdown, in-product editor, API-only, or mix | Definitions are **Markdown** (or structured YAML) in Phase 1. **Versioning:** **each material change** gets a **new immutable `definitionVersion`** (simple bump—semver, content hash, or integer); no CoW sharing of version ids. **Auth:** WM APIs use **Bearer or JWT** (Phase 1). Normative: [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) **§1.6 D1, D11**. | B5.1 managed, human-readable definitions. |
| **Phase 1 interrupts** | Exact semantics for **cancel**, **pause**, and **compensation** per step class under **bounded orchestration** (B6.1) | **HITL** as **definition step** (`human_approval`, email path, **`awaiting_human`** / **`HITL_RESOLVED`**); operator **pause** / **interrupt** / **resume** (**WM spec §10–§11**). **Higher-order adaptive interruptions** deferred to **Phase 3**. **Compensation** matrix minimal in Phase 1. Bounded step timeouts (**global defaults**). | [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) |
| **Collective memory** | Phase 1 scope for **anonymized collective** paths: full pipeline, read-only stub, or **deferred** | **Supported in Phase 1.** Collective / anonymized memory is **materialized by memory-system workflows**; detailed schema and governance in **AgentMem design phase**. | B3.3; privacy review still required. |
| **Memory → knowledge promotion** | Default tenant mode: **gated approval** vs limited **auto-promotion** with audit | **Approval required** is the **default** for Phase 1. | B3.5, B3.9, B4.3. |
| **PII / masking (ingestion)** | First pipeline stage for **masking or tokenization** (rules, vendor, manual queue) even if minimal | **All stored data must be masked** at rest in governed stores. Maintain **masking definitions** and **rules** for **transform** and **controlled unmasking** (least privilege, audit). | B8.7; integrate with S5 observability redaction. |
| **Integrations** | First **CRM, email, calendar, telephony** vendors; OAuth vs API keys; secret storage and rotation | **CRM:** **HubSpot**, **LeadSquared**, **Salesforce**. **Mail:** **common providers** (top set TBD in integration task). **Calendar:** **top three** common calendar integrations. **Telephony:** **internal APIs** to trigger calls. **Scheduling:** **internal task scheduler** for integration-driven schedules. **Auth Phase 1:** **API keys** only. **Phase 2:** **OAuth**, **key rotation**, and a dedicated **integration platform**. | B7.3 capability tiers; document secret handling even for API keys. |
| **Crawl and URL ingestion** | Robots compliance, rate limits, retention of fetched web content, and whether **authenticated** crawl is in Phase 1 | Crawlers remain **robots.txt compliant** (honor **allow/disallow** and crawl-delay style limits where applicable). A crawl job runs only after **explicit action by the website owner/admin** (consent to crawl **their** property)—owner approval does **not** override robots; disallowed paths are skipped. **Public pages only** in Phase 1; apply **rate/volume limits**. **Default cadence:** **once per week**; admin may increase to **once per day**; **higher rates** require **Gentic admin** approval. **Roadmap:** introduce a **GenticBot** agent (or equivalent managed bot identity) so site operators can **explicitly allow or disallow** the Gentic crawler in policy and UI, in addition to robots—design TBD, not a Phase 1 blocker if robots + owner trigger suffice. | Document owner consent, robots behavior, and GenticBot roadmap in ADR / crawl design doc. |

### Time-boxed research spikes (suggested)

| Spike | Goal | Suggested output | **Status vs decisions** |
|-------|------|------------------|-------------------------|
| **S1 — K8s, sandbox, tenancy** | Choose hosting and **worker isolation** model | ADR covering rows 1–2 and worker tenancy | **Direction set:** GKE, **gVisor** sandboxes, **min 3 nodes**, super/system/worker roles and replica targets (see table A); **Cilium** → Phase 2/3. **Baseline complete:** manifests + network policies + runnable stack in [agent-runtime](../../../agent-runtime/README.md); optional follow-up: formal ADR for HA upgrades and blast-radius narrative. |
| **S2 — Workflow durability** | One **happy path** and one **failure + replay** path on candidate engine | Go/no-go + integration boundaries for Workflow as a Service | **Direction set:** **Supabase** durable log + **Redis** completion path + **K8s** workers; **partial:** opt-in **`WM_REPLAY_INTEGRATION`** test (**`apps/workflow-manager/src/lib/wm-w18-replay.integration.test.ts`**) covers **`parallelMap`** duplicate stream-id replay (**W18**). Full spike close still needs consumer-restart / multi-entry harness (**WM spec §15 WM8**). |
| **S3 — MemGraph + retrieval** | Prove **keyed read**, **QnA**, and **graph-mode** against chosen store(s) | Measured latencies + gap list vs B3 target classes | **Direction set:** app-layer graph on Redis; spike proves performance and locking. |
| **S4 — RAG for Gemini** | Chunking, metadata schema, one **grounded** answer with **provenance** | Ingestion + retrieval contract for B8/B4 | **Direction set:** Gemini multimodal **`gemini-embedding-2`** + Supabase vector layer; spike covers chunking and hybrid activation tuning. |
| **S5 — Observability and PII** | Correlation IDs across workflow, memory, retrieval, tools; **redaction** defaults | Logging/trace schema that satisfies B1.5 and Part C | **Direction set:** masking rules mandatory; spike defines log/trace redaction vs store masking. |

---

## Phase 1 “done” checklist (suggested)

- [ ] **Open decisions**: **Decision (Phase 1)** column kept current; each topic has a **linked ADR or design doc** where “finalize in task” remains, or an explicit **deferral to Phase 2+**; research spikes S1–S5 **closed or superseded** with measured outcomes where applicable.
- [ ] ADR: **GKE**, **agent sandboxes (trial)**, **three-node topology**, and **VPC / self-hosted data** posture **published** (references *Decision (Phase 1)* rows).
- [x] Cluster live with super/system/worker separation and documented network/identity controls (**Task A** — see [agent-runtime README](../../../agent-runtime/README.md)).
- [ ] Agents and skills manageable by admins; audit trail on definition changes.
- [ ] Workflow service (**row 4**): complete [§D.1](#d1-workflow-engine-and-workflow-as-a-service-phase-1) tasks **W1–W21**; start/status/monitor; system workflow agent executing bounded steps; [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md).
- [x] AgentMem / MemGraph meets **Phase 1** spec interfaces end-to-end: **keyed**, **graph**, **qna**, **graph_semantic**, service-managed embedding chain, WM-first egress, operator dashboards (see design spec §14). **Optional follow-on:** JWKS / registry-native token lifecycle hardening.
- [ ] Memory writes enqueue **durable Workflow Manager** post-processing without blocking hot path; **today:** validated **webhook egress** (`mem.node.*`, links, sweep) — processors (distillation, collective) still outstanding.
- [ ] Agent FS CRUD works over Redis; dashboard can inspect memory/learnings/knowledge refs.
- [ ] Schedulers trigger workflows with dedupe and cancellation.
- [ ] **Ingestion (row 9):** complete **§E.1** (**I1–I10**) per pinned decisions: **`apps/knowledge-source`**, **Supabase Storage** blobs, **pgvector**, **after workflows (row 4)** for WM-bound steps; **G2** or fixtures before **I8**; minimal KaaS query/retrieve (**I10**). Spec: [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md).
- [ ] **Knowledge graph (row 10) — in progress:** complete task table [§E.2](#e2-knowledge-graph-phase-1-in-progress) (G1–G8); **KnowledgeNodes** with provenance; hybrid retrieval parameters tenant-configurable ([Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md)).
- [ ] Knowledge system workflows run post-processing on new corpora.
- [ ] Operator can draft an agent workflow, assign it, run it, and read activity logs.
- [ ] At least one integration per major category behind tiered tool execution.

---

## References

- [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) — Parts B1, B3, B4, B5, B6 (Phase 1 orchestration), B7 (Phase 1 FS), B8.
- [GKE-Super-System-Worker-Runtime-Options-and-Config.md](./k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md) — GKE options, pricing/latency comparison, chosen Phase 1 topology, draft manifests (super / system / worker).
- [agent-runtime README](../../../agent-runtime/README.md) — deployed Autopilot manifests, secrets, data bridge, latency test runbook (**Task A implementation**).
- [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) — Phase 1 ingestion ETL, loaders, chunking, privacy, KaaS (**§E.1** implementation plan).
- [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) — Workflow Manager (Workflow as a Service), Phase 1 checklist.
- [workflow-manager README](../../../workflow-manager/README.md) — Phase 1 operator app (Markdown definitions, observability stub).
- Linked design docs under `./design-docs/` for B1–B9 implementation detail.
