# Askable by Gentic — Phase 1 Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan for Phase 1 platform capabilities aligned with [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) |
| **Status** | Active — integrations **COMPLETE (Phase 1)**; other streams per master table |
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
13. **Integrations** — **COMPLETE (Phase 1)**: **worker-hosted** tool runners (**Design Spec §14**) for **CRM**, **email**, **calendar (meeting create/cancel)**, **telephony**; tenant secrets via **GCP Secret Manager** (default) or **Supabase Vault** (`INTEGRATION_SECRET_BACKEND`); **`IntegrationAuditEvent`** + **`IntegrationChangelogFact`**, explicit **`connectionId`**; B7 tiers ([§H](#h-integrations), **H1–H13**).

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
| 13 | **Integrations (tool runners)** — **COMPLETE** | CRM, email, **meeting-scope calendar**, telephony (**internal tenant token**) as registered ops; **multi-tenant key management:** **GCP Secret Manager** (default) or **Supabase Vault** (**H12**); **normalized profiles + changelog facts**; **dedicated audit** rows; **`run*`** on **worker pods**; explicit **`connectionId`**; B7.3 tiers ([**§H**](#h-integrations)) | 3, 4, 2 | B7.3, Design Spec [**§1.7**](./design-docs/Askable-Integrations-Design-Specification.md), trust boundaries |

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

Normative **Workflow Manager** implementation design: [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md). **Phase 1 operator UI (Markdown + instances + observability stub):** [`apps/workflow-manager`](../../../workflow-manager/README.md) (`npm run dev` in that app, port **3020**; **`/dashboard/instances`** for transition timelines). Platform contract: [B5-Workflow-Architecture-Design.md](./design-docs/B5-Workflow-Architecture-Design.md); runtime: [B6-Runtime-Execution-Architecture-Design.md](./design-docs/B6-Runtime-Execution-Architecture-Design.md).

#### D.1 Workflow engine and Workflow as a Service (Phase 1 implementation)

This table is the **Phase 1 implementation plan** for master row **4** (and cross-cuts rows **6**, **8**, **9**, **11**, **12** where shown). Persistence and messaging follow **§1.6 D7** in the WM spec (**Supabase** durable, **Redis** control).

**Status legend:** **Not started** — no implementation yet. **In progress** — partial code or schema in repo; may need DB migrate, hardening, or follow-on tasks. **Done** — meets the row outcome for Phase 1 as written (subject to review).

| # | Status | Task | Outcome | Depends on | Notes |
|---|--------|------|---------|------------|--------|
| **W1** | **Phase 1 complete** | **Supabase durable schema** | Tables (or RPCs) for **definitions**, **instances**, append-only **transition / completion** events; **join** / shard counters for `parallelMap`; **HITL** wait markers (`awaiting_human`, resume token metadata) | 2, 3 | **Migrations:** `20260513180000_askable_wm_phase1_tables`, `20260514051350_wm_phase1_tables`, **`20260514120000_wm_w1_instance_checkpoint_fields`** (optional **`checkpointRef`**, **`checkpointUpdatedAt`** on **`askable_wm_instances`** for data-plane checkpoint handoff / WM spec §12.2). **Normative modeling:** **`parallelMap`** join and shard outcomes from **`STEP_SHARD_COMPLETED`** / **`JOIN_SATISFIED`** / **`STEP_FAILED`** transitions; **HITL** from **`HITL_*`** + instance **`AWAITING_HUMAN`**. Prisma **`AskableWmInstance`** / **`AskableWmTransition`** comments document **W1**. Notification: **`migration-notifications/20260514120000_wm_w1_instance_checkpoint_fields.md`**. |
| **W2** | **Phase 1 complete** | **Redis control channels** | Queues/streams for **`WorkflowCompletionMessage`**, retry scheduling, orchestrator wake-ups; **not** sole source of recovery truth | W1 | Stream **`askable:wm:completion:v1`**: **`XADD`** (HTTP ingest, orchestrator **`ORCHESTRATOR_WAKE`**, **`wm-redis`**); **`XREADGROUP`** + **`XACK`** on **`POST /api/v1/internal/completion-consumer/tick`**. **Retry path:** after **`STEP_RETRY_SCHEDULED`** + dispatch **`XADD`**, **`tryPublishOrchestratorWake`** publishes **`ORCHESTRATOR_WAKE`** on the same stream (**`wm-step-retry`**). Dispatch work queue: **`askable:wm:dispatch:v1`**. Dedupe via **`payloadJson.redisStreamId`** and **`completionDedupeKey`**. Pending entries left unacked when instance missing. **`@repo/lib/gentic/wm`** **`redis-completion-stream.ts`** comment references **W2**. |
| **W3** | **Phase 1 complete** | **Workflow as a Service HTTP API** | `POST/GET` definitions; `POST/GET` instances; **`Idempotency-Key`** on start; **`X-Correlation-Id`**; list/filter instances | W1 | `apps/workflow-manager` **`GET /api/v1/definitions`**, **`GET /api/v1/definitions/[definitionKey]/[definitionVersion]?tenantId=`** (single version; URL-encoded keys), **`POST /api/v1/definitions`** (**POST** → **`registerAskableWmDefinition`**), **`POST /api/v1/definitions/compile`**, **`GET /api/v1/instances`** (optional **`definitionVersion`** filter), **`POST /api/v1/instances`**, **`GET /api/v1/instances/[instanceId]?tenantId=&transitionLimit=`** (append-only **transitions**, default 500, max 500), **`/api/v1/workflow-completions`** (**`STEP_COMPLETED`** + optional **`executionStatus`** `failed`\|`retry`, **`STEP_SHARD_COMPLETED`**, **`STEP_FAILED`**, **`completionDedupeKey`**; responses may include **`stepRetry`**), internal completion-consumer **tick**. |
| **W4** | **Phase 1 complete** | **WM service authentication** | **Bearer** or **JWT** on WM APIs (per deploy); tenant-scoped mutating routes | W3 | Bearer **`WORKFLOW_MANAGER_API_TOKEN`**. Optional HS256 JWT **`WORKFLOW_MANAGER_JWT_HS256_SECRET`** (+ optional **`WORKFLOW_MANAGER_JWT_ISSUER`** / **`WORKFLOW_MANAGER_JWT_AUDIENCE`**); **`assertCanMutate`** / **`assertWorkflowCompletionAuthorized`**. **Tenant allowlist:** optional **`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`** (comma-separated) gates **`tenantId`** on definition list/register, instance list/get/start, and workflow completions (**`assertMutatingTenantIdAllowed`**). **Deferred:** JWT **`tenant_id`** (or custom claim) must match body **`tenantId`** when both present. |
| **W5** | **Phase 1 complete** | **Compiler / bind (Phase 1 minimal)** | **Sequential** step graph from Markdown/YAML; **`parallelMap`** descriptor on steps that need it; **minimal** `policySnapshot` (empty default **D10**); **new `definitionVersion` per material change** (**D11**) | W3 | **LLM compiler (Gemini):** `@repo/lib/gentic/wm` **`compileWorkflowWithLlm`** — accepts **Markdown** or **plain text**; **`inputFormat`**: `markdown` \| `text` \| `auto` (heuristic). **`compiledWorkflowGraphSchema`** includes **`policySnapshot`** (default `{}`); **`computePolicySnapshotHashFromCompiledGraph`** → **`AskableWmDefinition.policySnapshotHash`** on register. Env: `WORKFLOW_MANAGER_GEMINI_API_KEY` or `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`; optional `WORKFLOW_MANAGER_COMPILER_MODEL` (default `gemini-3-flash-preview`). **`POST /api/v1/definitions/compile`** (`workflowSource` or `sourceMarkdown`). **`POST /api/v1/definitions`**: compiles **`sourceMarkdown`** when **`compile` ≠ false**; **bind** path accepts **`compiledGraphJson`** (**`compile: false`**, or graph-only without markdown/artifact). |
| **W6** | **Phase 1 complete** | **K8s execution dispatch** | Step jobs run on **system** / **worker** pods with **B5.3 envelope**; payload refs only on control path | 2, W3 | **In-repo:** Redis **`askable:wm:dispatch:v1`** **`json`** envelope **`schemaVersion` 2** (**`buildWorkflowStepDispatchPayload`**). **Ticks / workers:** **`dispatch-consumer/tick`** (stub sequential **`STEP_COMPLETED`** when **`WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB=1`**), **`dispatch-worker/tick`** (**`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`**), **`npm run wm:dispatch-worker-sample`**, **`npm run wm:dispatch-executor`** (**`wm-dispatch-worker-process-batch.ts`**: **sequential** completions; optional **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** for **dev** synthetic **`STEP_SHARD_COMPLETED`** on **`parallelMap`** parents; **`human_approval`** ack-only on HTTP path). **K8s:** **`k8s/cronjob-completion-consumer-tick.yaml`**, **`k8s/cronjob-dispatch-consumer-tick.yaml`**, **`k8s/cronjob-dispatch-worker-tick.yaml`**, **`k8s/deployment-dispatch-executor.yaml`**. **Deferred:** production per-shard / per-URL workers and platform job submitters (deployer-owned). |
| **W7** | **Phase 1 complete** | **Async completion pipeline** | Worker → **Redis** completion message → **durable consumer** appends **Supabase** → orchestrator advances / retries | W1, W2, W6 | **HTTP ingest** **`POST /api/v1/workflow-completions`** + **`POST /api/v1/internal/completion-consumer/tick`** persist completions with the same downstream behaviour (**`appendCompletionAndUpdateInstance`** → **`advanceAfterStepCompleted`**, **`maybeRetryStepAfterFailedCompletion`**, **`maybeSatisfyParallelMapJoinAfterShard`**, **`finalizeStepFailureAfterAppend`**, **`finalizeHitlResolutionAfterAppend`**). **`applyRedisStreamCompletionEnvelope`** mirrors HTTP for **W10** optional **`hitl_requested`** webhook after advance (sequential, parallel-map join, HITL approve). Dedupe: **`redisStreamId`**, **`completionDedupeKey`**. **Deferred:** long-running consumer soak; CI Redis for every PR. |
| **W8** | **Phase 1 complete** | **Retries & idempotency** | Bounded retries + jitter per step; **dedupe** completion keys `(instanceId, stepId, shardId?, seq)`; non-idempotent steps use idempotency templates | W7 | **`completionDedupeKey`** + **`redisStreamId`** dedupe in **`appendCompletionAndUpdateInstance`** (**`wm-apply-completion`**). **`maybeRetryStepAfterFailedCompletion`** (**`wm-step-retry`**): **`STEP_RETRY_SCHEDULED`** + **`STEP_ENQUEUED`** for **sequential** steps after failed **`STEP_COMPLETED`** (**`executionStatus`** / envelope **`failed` \| `retry`**), capped by **`WORKFLOW_MANAGER_MAX_STEP_RETRIES`** (default **3**; **0** = fail on first failure); **`suggestedBackoffMs`** random **0…`WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX`** (default **5000**); **`tryPublishStepDispatch`** + **`tryPublishOrchestratorWake`**. Exhaustion → **`STEP_FAILED`** (`retry_exhausted`) + instance **`FAILED`**. Skips **`parallelMap`** / **`human_approval`**. Unit tests: **`wm-step-retry.unit`**, **`workflow-completions`** route. **Deferred:** per-definition **retryPolicy** / idempotency templates beyond global max. WM spec §8 |
| **W9** | **Phase 1 complete** | **`parallelMap` join (crawl-scale)** | Fan-out **N** shard jobs (e.g. **50** URLs); **`STEP_SHARD_COMPLETED`** → **`JOIN_SATISFIED`** → **`STEP_COMPLETED`** → next sequential step | W5, W7 | **`maybeSatisfyParallelMapJoinAfterShard`** (**`wm-parallel-join`**): **`parallelMap.maxShards`** = distinct successful **`STEP_SHARD_COMPLETED`** (**`shardStatus`** ≠ **`failed`**; HTTP/Redis map failed status). **`all_succeeded`:** any failed shard → **`STEP_FAILED`** + instance **`FAILED`**. Per-`(instanceId, stepId, shardId)` dedupe in **`appendCompletionAndUpdateInstance`**. **`SELECT … FOR UPDATE`** instance row before join. **`POST /api/v1/workflow-completions`** requires **`stepId` + `shardId`** for shards; response **`parallelMapJoin`** (`joined` \| `join_pending` \| `map_failed` \| `skipped`). External **`STEP_COMPLETED`** on a **`parallelMap`** step skipped (**join path only**, **`wm-orchestrate`**). Unit tests: **`wm-parallel-join.unit`**, **`workflow-completions`** route; opt-in **W18** replay. **Deferred:** production per-shard workers (**W6** deferred). WM spec §1.6 D3, §8 |
| **W10** | **Phase 1 complete** | **HITL definition step** | Step type **`human_approval`** (email + token); **`HITL_REQUESTED` / `HITL_RESOLVED`** events; **`awaiting_human`** instance state; timeout branches | W1, W7 | **`resumeToken`** / **`resumeTokenSha256`**; **`timeoutSeconds`** / **`onTimeout`**; **`hitl-expiry/tick`**; **`HITL_RESOLVED`** via **`resumeToken`** when API token set and no Bearer; **`finalizeHitlResolutionAfterAppend`**; **`advance.hitlAwaiting`** / instance **`hitl`**. **W10 notify:** optional **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`** (**`POST`** JSON **`hitl_requested`**, **`resumeTokenSha256`**, no plaintext token) on **`HITL_REQUESTED`** (start + advance). **Deferred:** WM-native outbound **SMTP** / template email (**integrations** own delivery using webhook or product mailer). WM spec §10.1 |
| **W11** | **Phase 1 complete** | **Pause / interrupt / resume** | Durable **interrupt**; operator **pause** distinct from HITL; **resume** paths audited | W3, W7 | **`POST /api/v1/instances/[instanceId]/pause`** (**`RUNNING` → `PAUSED`**, transition **`PAUSE`**). **`POST …/interrupt`** (**`RUNNING` \| `AWAITING_HUMAN` → `INTERRUPTED`**, **`INTERRUPT`** + **`reason`**). **`POST …/resume`** (**`PAUSED` \| `INTERRUPTED` → `RUNNING`**, or **`INTERRUPTED` + `human_approval` → `AWAITING_HUMAN`**; **`RESUME`** transition). Resume may **re-dispatch** current step when returning to **`RUNNING`** and Redis is set. Prometheus **`wm_http_instance_*`**. See [workflow-manager README](../../../workflow-manager/README.md). WM spec §11 |
| **W12** | **Phase 1 complete** | **System vs tenant class enforcement** | `workflowClass` authoring rules; stronger audit fields on **system** instances | W3 | Optional **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`**: when set, **`POST /api/v1/definitions`** with **`workflowClass: SYSTEM`** requires **`X-WM-System-Registration`**; **`POST /api/v1/instances`** for **SYSTEM** definitions requires the same header plus body **`registrationSource`**. **`wm-system-class`**. WM spec §9 |
| **W13** | **Phase 1 complete** | **Owning-component definition registration** | Each **`definitionKey`** registered by owning service (`packages/lib` **AgentMem**, **`knowledge-source`**, etc.); handlers live in owner codebase (**§9.1**) | W5, W3 | Nullable **`registrationSource`** on **`AskableWmDefinition`** / **`AskableWmInstance`**; migration **`20260515120000_wm_w12_w13_registration_source`**. Dashboard / CI / AgentMem populate labels (**`workflow-manager-dashboard`**, **`workflow-manager-ci`**, **`agent-mem`**). WM spec §1.6 D9 |
| **W14** | **Phase 1 complete** | **AgentMem → durable WM** | Replace or narrow **stub** egress: definitions pre-registered; instances durable; optional **webhook** / **`POST /jobs`** fallback; **completion** via **W7** | W3, W7, 5 | **`workflow-manager-client`** (**v1** default): **`POST /definitions`** / **`POST /instances`**, **`registrationSource`**, optional **`X-WM-System-Registration`** (**W12**). **`workflow-stub`**: pre-register + durable start + opt-in **`AGENT_MEM_WM_AUTO_COMPLETE_MEM_INGEST_STEP`** (**`agent-mem-wm-ingest-auto:`** dedupe) + strict / skip-runtime / skip-webhook flags. **`apps/agent-runtime`**: **`maybePostWorkflowManagerStepCompletedAfterMemJob`** on **`payload.wmStepCompletion`** (**`wm-step-completion.test.ts`**). Unit tests: **`workflow-stub.test.ts`**. WM §12.3 |
| **W15** | **Phase 1 complete** | **`workflow-manager` app + registry** | Operator Markdown in **`apps/workflow-manager`**; **publish/register** definitions into WM on save or CI; verify registered keys | W3, W5 | **`wm-register-definition`** + dashboard **`registrationSource`**: **`workflow-manager-dashboard`**. **CI:** **`npm run wm:ci-register-definitions`** (**`registrationSource`**: **`workflow-manager-ci`**, optional **`WM_CI_SYSTEM_REGISTRATION_SECRET`** / **`WM_CI_WORKFLOW_CLASS`**). **Verify:** **`npm run wm:verify-definitions-registered`** (**`WORKFLOW_MANAGER_VERIFY_DEFINITIONS_*`**). **`WORKFLOW_MANAGER_DISABLE_WM_REGISTER`**. [workflow-manager README](../../../workflow-manager/README.md) |
| **W16** | **Phase 1 complete** | **Observability (WM)** | Metrics (starts, failures, queue depth, handler latency histograms); logs with **correlationId**; **S5** key redaction helper | W7, 3 | **`GET /api/observability/summary`** + dashboard JSON; **`httpMetrics`** includes counters + **`completionLatencyObservations`**, **`instanceStartLatencyObservations`** (+ sums). **`GET /api/v1/internal/metrics`**: Prometheus counters, **`wm_http_workflow_completions_accepted_duration_seconds`** / **`wm_http_instance_start_duration_seconds`** histograms, **`wm_redis_*`** when Redis set; **`X-WM-Metrics-Token`**. **`wm-log-redaction`** (**`redactSensitivePlainJson`**) for operator logging (**S5**). **Deferred:** distributed tracing; log pipeline auto-redaction. WM spec §14 |
| **W17** | **Phase 1 complete** | **Backpressure** | WM surfaces **429** / queue-depth signals when Redis streams are saturated (**B5.4**) | W2, W3 | **`POST /api/v1/workflow-completions`**: **`WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429`** → **`XLEN`** **`askable:wm:completion:v1`**, **429** + **`Retry-After: 5`**, **`wm_http_completion_backpressure_429_total`**. **`POST /api/v1/instances`**: **`WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429`** → **`XLEN`** **`askable:wm:dispatch:v1`** before first-step dispatch, **`wm_http_dispatch_stream_backpressure_429_total`**. **`wm-completion-backpressure`**, route tests. **Deferred:** executor CPU saturation; richer **B5.4** policies. WM spec §4 |
| **W18** | **Phase 1 complete** | **Replay & chaos (spike S2 / WM8)** | Redis consumer killed mid-stream → **no corrupt joins**; replay from **Supabase** + redelivered messages | W1–W9 | **Opt-in** **`wm-w18-replay.integration.test.ts`** (**`WM_REPLAY_INTEGRATION=1`** + **`DATABASE_URL`**): **`parallelMap`** (after join, before join, three-shard order, **`redisStreamId`** before join); **`STEP_COMPLETED`** / **`STEP_FAILED`** **`redisStreamId`** dedupe; with **`WORKFLOW_MANAGER_REDIS_URL`**, isolated **`XADD` → `XREADGROUP` → apply → `XACK`**, **PEL** **`0`**, **`parallelMap`** + sequential **`STEP_COMPLETED`** on real ids. See **`apps/workflow-manager/README.md`**. **Deferred:** long-running HTTP **`completion-consumer/tick`** soak; CI Redis optional. |
| **W19** | **Phase 1 complete** | **Schedulers invoke WM** | Row **8**: cron/timer triggers call same **start/status** APIs with **dedupe** and **cancel** | 8, W3 | **`npm run wm:scheduler-tick`** (**`WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON`**, **`Idempotency-Key`** via **`wm-scheduler.ts`**); optional per-job **`interruptInstanceId`** → **`POST …/interrupt`** before start; **`WORKFLOW_MANAGER_SCHEDULER_X_WM_SYSTEM_REGISTRATION`** for **SYSTEM** starts. **`k8s/cronjob-wm-scheduler-tick-example.yaml`** (single-job curl). B6.4 |
| **W20** | **Phase 1 complete** | **Askable operator workflow UX** | Row **12**: instance timeline, step traces, failures/retries in product admin (may embed or link **`workflow-manager`**) | 12, W3 | **WM dashboard:** **`/dashboard/instances`** (tenant-scoped list) + **`/dashboard/instances/[instanceId]`** (transition table: seq, type, step, shard, actor, payload preview). **`GET /api/v1/instances/[instanceId]`** remains the machine timeline API. Askable product may deep-link to WM (same port **3020** in dev). B5.1, B5.4 |
| **W21** | **Phase 1 complete** | **Workflow Manager automated tests** | **`apps/workflow-manager`** and **`@repo/lib/gentic/wm`** covered by **unit** tests (pure helpers, Zod schemas, orchestration guards) and **integration** tests (HTTP **`/api/v1/*`**, internal ticks, Redis streams when URL set); CI runs unit suite every PR; integration gated on env / testcontainers or shared dev DB + Redis as chosen | W3 | **PR CI:** **`.github/workflows/wm-and-lib-wm-unit-tests.yml`** + **`packages/lib`** **`gentic/wm`**. **Route / tick tests (mocked):** **`/api/v1/instances`**, **`/api/v1/instances/[instanceId]`** (get + **pause** / **interrupt** / **resume**), **`/api/v1/definitions`**, **`/api/v1/definitions/[definitionKey]/[definitionVersion]`**, **`/api/v1/definitions/compile`**, **`/api/v1/workflow-completions`** (incl. **W17** backpressure, **W8**/**W9** retry + shard join wiring mocks); **`wm-step-retry.unit`**, **`wm-parallel-join.unit`**, **`wm-scheduler.unit`**; internal **`dispatch-consumer`**, **`dispatch-worker`**, **`completion-consumer`**, **`hitl-expiry`**, **`metrics`** ticks; **`wm-completion-backpressure`**, **`wm-hitl-notify`**, **`wm-log-redaction.unit`**. Opt-in **`WM_REPLAY_INTEGRATION`** (**W18**). **Deferred:** run **W18** replay suite in CI with **Testcontainers** Redis/Postgres (optional). |

##### D.1.1 WM progress snapshot and next steps

**In repo (control plane + operator, 2026):** Shared **Supabase** models **`AskableWmDefinition`**, **`AskableWmInstance`**, **`AskableWmTransition`** with migrations (**W1**: optional **`checkpointRef`** / **`checkpointUpdatedAt`** via **`20260514120000_wm_w1_instance_checkpoint_fields`**); **Redis** completion stream + **XREADGROUP** consumer tick (**W2**: **`ORCHESTRATOR_WAKE`** after bounded **retry** re-dispatch); **LLM** workflow compile in **`@repo/lib/gentic/wm`** (includes **`human_approval`** + optional **`timeoutSeconds`** / **`onTimeout`**); **W5** **`policySnapshot`** on compiled graph + **`policySnapshotHash`** on definition register; **`computePolicySnapshotHashFromCompiledGraph`** exported from **`@repo/lib/gentic/wm`**. **`apps/workflow-manager`** **v1** REST (`/api/v1/*`) for definitions (**W3**: list, **GET by key/version**, register on save via **`wm-register-definition`**, **`compiledGraphJson`** bind on **POST**), instances (list with optional **`definitionVersion`**, start with idempotency, **GET** includes transition timeline), workflow completions (**`STEP_COMPLETED`** with optional **`executionStatus`** / bounded **`stepRetry`**, **`STEP_SHARD_COMPLETED`**, **`STEP_FAILED`**, **`HITL_RESOLVED`** + **`hitlApproved`** + optional **`resumeToken`**, dedupe keys); **`advanceAfterStepCompleted`** + Redis **dispatch** with **B5.3** **`schemaVersion` 2** envelope (**W6**); **`applyRedisStreamCompletionEnvelope`** (**W7**) matches HTTP orchestration and **W10** **`hitl_requested`** webhook after advance from Redis; **W8** **`maybeRetryStepAfterFailedCompletion`** + dedupe keys; **W9** **`maybeSatisfyParallelMapJoinAfterShard`** + **`parallelMapJoin`** responses; **`parallelMap`** join (**`JOIN_SATISFIED`**) and **shard / sequential failure → instance `FAILED`**; **HITL** approve/reject / timeout (**`finalizeHitlResolutionAfterAppend`**, **`hitl-expiry/tick`**); optional **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`** stub for **`hitl_requested`** (**W10** Phase 1). **W11:** **`POST …/instances/[id]/pause|interrupt|resume`** (durable **`PAUSE`**, **`INTERRUPT`**, **`RESUME`** transitions). **W12/W13:** optional **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** gates **`workflowClass: SYSTEM`** on **`POST /definitions`** and SYSTEM instance **`POST /instances`** (**`X-WM-System-Registration`**, **`registrationSource`**); Prisma **`registrationSource`** on definitions/instances; migration **`20260515120000_wm_w12_w13_registration_source`**. correlation headers on mutating routes. **`apps/agent-mem`** **`workflow-manager-client`** (default **v1** WM base URL + Bearer) registers the memory-ingest definition and starts instances on workflow egress (**W14** Phase 1); optional skip-runtime/webhook flags when WM URL is set; **`traceId`** on events maps to WM **`X-Correlation-Id`** where passed through payloads. **`apps/agent-runtime`** can **`POST /api/v1/workflow-completions`** after mem jobs when **`payload.wmStepCompletion`** is set (**W14**). WM mutating auth: static **`WORKFLOW_MANAGER_API_TOKEN`** and/or HS256 JWT (**`WORKFLOW_MANAGER_JWT_HS256_SECRET`**, optional **`iss`/`aud`**); optional **`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`** tenant allowlist on v1 tenant-bearing routes (**W4** Phase 1). Observability: summary + Redis stream snapshot, **`httpMetrics`** (counters + latency observation totals), Prometheus **`GET /api/v1/internal/metrics`** with scrape token, **W16** latency **histograms** (**`wm_http_workflow_completions_accepted_duration_seconds`**, **`wm_http_instance_start_duration_seconds`**), Redis gauges, and **`wm-log-redaction`** (**S5**). **W17:** completion **XLEN** cap (**`WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429`**) and instance-start dispatch **XLEN** cap (**`WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429`**) → **429** + **`Retry-After`**; **`publishToRedis: false`** bypasses completion cap path. **W18:** opt-in integration tests (**`parallelMap`**, **`STEP_COMPLETED`**/**`STEP_FAILED`** **`redisStreamId`** dedupe; isolated Redis **XREADGROUP**/**XACK**/**PEL** when **`WORKFLOW_MANAGER_REDIS_URL`** is set). **W19:** **`wm-scheduler`** helpers + **`npm run wm:scheduler-tick`** + example **`k8s/cronjob-wm-scheduler-tick-example.yaml`**. **W20:** WM dashboard **`/dashboard/instances`** + per-instance transition timeline. **W21:** **`/api/v1/instances`**, **`/api/v1/instances/[instanceId]`** (get + **pause** / **interrupt** / **resume**), **`/api/v1/definitions`**, **`/api/v1/definitions/[definitionKey]/[definitionVersion]`**, **`/api/v1/definitions/compile`**, **`/workflow-completions`** route tests (incl. **W17** backpressure, **W8**/**W9** wiring); **`wm-completion-backpressure`**, **`wm-hitl-notify`**; **`wm-step-retry.unit`**, **`wm-parallel-join.unit`**, **`wm-scheduler.unit`**; internal **`dispatch-consumer`**, **`dispatch-worker`**, **`completion-consumer`**, **`hitl-expiry`**, **`metrics`** ticks; CI **`wm-and-lib-wm-unit-tests.yml`**; **`wm-http`**, envelope classification, definition version helper, **`@repo/lib/gentic/wm`** (**`first-step`**, **`graph-nav`**, **`hitl-resume`**, **`policy-snapshot-hash`**).

**Next (recommended order):** **(1)** **W4** — **Phase 1** tenant allowlist (**`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`**) landed; **deferred:** JWT tenant claim vs body **`tenantId`**. **(2)** **W18 / S2** — **Phase 1 spike complete** (opt-in integration suite). **Deferred:** long-running **`completion-consumer/tick`** soak; CI **Testcontainers** Redis. **(3)** **W8** follow-on — per-definition **retryPolicy** / idempotency templates (not only global max). **(4)** **W10** follow-on — native **SMTP** / product email templates (use **`HITL_NOTIFY_WEBHOOK`** until then). **(5)** **W21** — keep CI green; extend mocked routes as new WM surfaces ship. **Deferred:** CI **Testcontainers** for opt-in **W18** replay.

**Cross-stream notes:** **Memory workflows (row 6)** depend on **W14** + processors on **system** workers. **Knowledge ingestion I3–I4–I8 (row 9)** depend on **W3, W7, W9** for crawl/orchestration. **Knowledge processing (row 11)** depends on **W3** + **G2** handoff. **Global defaults** for retention/retry ceilings: WM spec **§1.6 D6** (configure in Supabase seed or WM config table).

#### D.1.2 Agentic workflow compilation and registries (Phase 1+)

**Goal:** evolve workflow **authoring and compilation** so **agent workflows** (Markdown / natural language) are compiled into **`compiledWorkflowGraph`** steps by a **named workflow-compiler agent** that selects **`agentId`** values from **AgentsRegistry** and fills **per-step task instructions** and **`knowledgeScope`**. **Skills** and **model presets** stay on the **agent definition** in the registry (and on the **ModelRegistry** / **SkillsRegistry** catalogs); the **runtime** resolves them from **`agentId`** at dispatch. **System workflows** remain **code-registered**, **SYSTEM** class, **system** pods—see **D1.2-9**.

**Pinned decisions (owner Q&A, 2026):**

| Topic | Decision |
|-------|----------|
| **Monorepo path** | Canonical code under **`packages/lib/src/gentic/registry/**`**; **`/gentic/registry`** is the **logical** name only. |
| **Def file format** | **`defs/*.yaml`** for agents and skills (human-reviewable). |
| **Compiled step shape (agent workflows)** | Each step includes **only**: **`agentId`**, **task** (details including **instructions** for this step), optional **stepConfig** (free-form / typed extension as needed), and **`knowledgeScope`**. **No** duplicate embedding of full agent prompts, skill lists, or model presets on the step—**`agentId`** → **AgentsRegistry** supplies those to **agent-runtime**. |
| **Compiler invocation** | **Single compile operation** (e.g. one **`POST /definitions/compile`** or internal equivalent) driven by the **named workflow-compiler** agent, using **LLM tool calls** to read **Agents / Skills / Models** registries during that session (tool loop **inside** compile, not a separate long-running service). |
| **System events vs WM** | **Normative:** system workflows such as **`mem.node.added`** **must** eventually create a **SYSTEM** **WM instance** for observability and durable correlation. **Schedule:** acceptable to **defer instance creation to Phase 2** while handlers stay in-process; document migration when turning the flag on. |

**Execution alignment (normative with B6 / agent-runtime):** **Agent workflow** steps run on **worker** pods; **system workflow** steps on **system** pods. **Dispatch (B5.3)** carries at minimum **`agentId`**, **task** payload (instructions + details), optional **stepConfig**, and **`knowledgeScope`** for agent steps; **agent-runtime** loads the **agent definition** from **AgentsRegistry**, attaches **skills** / **model preset** from registries, and reads **orchestration / step state** from existing **WM instance + Redis** paths (**`instanceId`**-scoped durable store and mirrors). This section does not redefine WM as source of truth for transitions.

**Canonical repo layout (monorepo, not a filesystem root `/gentic`):**

| Path | Purpose |
|------|---------|
| **`packages/lib/src/gentic/registry/agents/index.ts`** | Loads and exports **AgentsRegistry** (catalog + lookup helpers). |
| **`packages/lib/src/gentic/registry/agents/definitions/`** | Aggregated / generated index of agent ids (optional codegen or barrel). |
| **`packages/lib/src/gentic/registry/agents/defs/*.yaml`** | **One YAML file per system agent** — name, description (selection), suggested use, example, system prompt, **model mapping by task association**, **`skillIds`** (and other defaults owned by the agent). |
| **`packages/lib/src/gentic/registry/skills/index.ts`** | **SkillsRegistry** — instruction skills vs tool skills, validation, versioning. |
| **`packages/lib/src/gentic/registry/skills/definitions/`** | Barrel / index of skill ids. |
| **`packages/lib/src/gentic/registry/skills/defs/*.yaml`** | Per-skill: name, description, **instructions** text, optional **tool** descriptor (tool id, JSON schema, safety tier). |
| **`packages/lib/src/gentic/registry/models/index.ts`** | **ModelRegistry** — model ids, provider routing, **task → preset** map (temperature, max tokens, reasoning flags, etc.). |
| **`packages/lib/src/gentic/registry/models/definitions/`** | Preset bundles and compatibility matrix (optional). |
| **`packages/lib/src/gentic/registry/agents/defs/workflow-compiler.agent.yaml`** (name TBD) | **Workflow compiler agent** — uses **tool calls** in compile to read registries and emit **graph steps** shaped per **Pinned decisions** above. |

**Workflow classes (product + WM schema):**

| Class | Definition surface | Compilation | Runs on |
|-------|-------------------|---------------|---------|
| **Agent workflow** | Text / Markdown | **Named compiler agent** + **registry tool calls** → **`compiledWorkflowGraph`**: each step = **`agentId`** + **`task`** (instructions + details) + optional **`stepConfig`** + **`knowledgeScope`** (+ existing WM **`policySnapshot`** / **HITL** step kinds unchanged). | **Worker** pods (agent-runtime) unless an explicit cross-plane exception is documented. |
| **System workflow** | **Code** (registered handler) or tightly curated platform-owned graph | **No** LLM compile; **code registration** + stable **`definitionKey`** (e.g. **`agent-mem.events.ingest`**) and **SYSTEM** **`workflowClass`** per **W12**. | **System** pods |

**Task list (implement in order; statuses tracked here as the track lands):**

| # | Status | Task | Outcome | Depends on | Notes |
|---|--------|------|---------|------------|--------|
| **D1.2-1** | **Complete** | **Registry package skeleton** | **`packages/lib/src/gentic/registry/{agents,skills,models}/`** each exports **`index.ts`**, **`definitions/`** id barrels, typed Zod schemas for catalog entries | **W5** (graph schema stability) | **YAML** loaders for **`defs/`**; **`npm test`** in **`packages/lib`** covers loaders. |
| **D1.2-2** | **Complete** | **ModelRegistry** | Task → **model preset** map (`draft_email`, `extract_structured`, `browse`, `crm_write`, …); provider id + params in **`models/defs/registry.yaml`** | D1.2-1 | Presets are **defaults**; tenant overrides deferred (WM spec **§1.6 D6**). |
| **D1.2-3** | **Complete** | **SkillsRegistry** | Each skill: **name**, **description**, **instructions** and/or **tool** block; **`version`** in YAML | D1.2-1 | Align with **B7.3** when tool skills invoke runners. |
| **D1.2-4** | **Complete** | **AgentsRegistry + `defs/*.yaml`** | Packaged agents: **email draft**, **structured extract**, **web fetch**, **CRM update**, **generic**, **workflow-compiler** | D1.2-2, D1.2-3 | Stable **`agentId`** strings; **`PACKAGED_AGENT_IDS`** in **`definitions/index.ts`**. |
| **D1.2-5** | **Complete** | **Workflow compiler agent def** | **`agents/defs/workflow-compiler.agent.yaml`**: prompts + **tool declarations** for registry reads | D1.2-4 | **Output contract** for extended graph: see **D1.2-6** (**`compiledStepSchema`**). |
| **D1.2-6** | **Complete** | **Agent workflow compile pipeline** | **`compileWorkflowWithRegistryToolLoop`** (**Gemini** tool calls → packaged registries) + **`WORKFLOW_MANAGER_WORKFLOW_COMPILER_MODE`** (**`registry_tools`** default); **`compileWorkflowWithLlm`** **`compilerMode`** | **W5**, D1.2-5 | **`registerAskableWmDefinition`** passes **`getWorkflowCompilerMode()`**; **`POST /definitions/compile`** accepts **`compilerMode`**. |
| **D1.2-7** | **Complete** | **Dispatch + agent-runtime contract** | Dispatch envelope + **`hydrateWmDispatchAgentPayload`**; **agent-runtime** **`tryHydrateWmDispatchFromRegistries`** | **W6**, **W14**, D1.2-6 | Optional fields on Redis **B5.3** payload; hydration is pure lib + thin runtime helper. |
| **D1.2-8** | **Complete** | **Tests + docs** | Unit tests (**hydrate**, **system catalog**, WM **§7.2** note); **WM README** env **`WORKFLOW_MANAGER_WORKFLOW_COMPILER_MODE`** | D1.2-6 | Live Gemini integration compile remains manual / CI when key present. |
| **D1.2-9** | **Phase 2 (catalog)** | **System workflows as code + WM observability** | **`KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS`** in **`@repo/lib/gentic/wm`** (**`system-workflow-catalog.ts`**) documents **`agent-mem.events.ingest`**; **SYSTEM WM instance** for every mem event still **Phase 2** | **W12**, **W13**, **W14** | In-process **`mem.node.added`** handlers unchanged; normative WM instance deferred per pinned **D1.2** schedule. |

**D1.2 implementation progress (in-repo, rolling):** Registry (**D1.2-1–5**) under **`packages/lib/src/gentic/registry/`**. **D1.2-6:** **`compileWorkflowWithRegistryToolLoop`** + env **`WORKFLOW_MANAGER_WORKFLOW_COMPILER_MODE`** (**`registry_tools`** default). **D1.2-7:** **`hydrateWmDispatchAgentPayload`**, **agent-runtime** **`wm-dispatch-hydrate.ts`**. **D1.2-8:** WM spec **§7.2** cross-reference, **README** env, Vitest coverage. **D1.2-9:** catalog constant for SYSTEM definition keys; **SYSTEM WM instance** creation for mem events remains **Phase 2** (see table).

**References:** [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md); [B5-Workflow-Architecture-Design.md](./design-docs/B5-Workflow-Architecture-Design.md); [B6-Runtime-Execution-Architecture-Design.md](./design-docs/B6-Runtime-Execution-Architecture-Design.md); [B7-Tooling-Design.md](./design-docs/B7-Tooling-Design.md) (tool tiers); [agent-runtime README](../../../agent-runtime/README.md).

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

### H. Integrations — **COMPLETE (Phase 1)**

| Doc | Status | Purpose |
|-----|--------|---------|
| [Askable-Integrations-Management-Plan.md](./design-docs/Askable-Integrations-Management-Plan.md) | **COMPLETE** | Requirements, phased product plan, Phase 1 catalog, admin UX policy, exit criteria |
| [Askable-Integrations-Design-Specification.md](./design-docs/Askable-Integrations-Design-Specification.md) | **APPROVED** | **Normative Phase 1** engineering design (**§1–§14**, **Appendix A–B**) — **`packages/integrations`**, **`authType`/OAuth columns**, CMS scoping, **§9.2** metrics, worker runtime (**§14**); **GCP SM** default + **Supabase Vault** alternative (**§1.7**, **§4**, **H12**) |

Implementation tasks (**Phase 1**); trace to design spec sections as noted (normative locks: **Design Spec §1.7**).

#### Tenant secret backends (multi-tenant key management)

| Backend | Phase 1 role | When to use |
|---------|--------------|-------------|
| **GCP Secret Manager** | **Default** for GKE / worker pods with workload identity (**H2**) | Production Askable on GCP; secrets colocated with integration workers in GCP |
| **Supabase Vault** | **Alternative** (**H12**, **COMPLETE**) | Supabase-hosted Postgres stacks; tenant integration keys in **Vault** (pgsodium) with same **opaque ref** + fail-closed runner semantics |

Select backend per environment via **`INTEGRATION_SECRET_BACKEND`** (`gcp_secret_manager` \| `supabase_vault`). Application tables store **references only**—never plaintext API keys (Plan **§4.3.1**).

| # | Status | Task | Outcome | Design / plan refs |
|---|--------|------|---------|--------------------|
| **H1** | **COMPLETE** | **Prisma + migrations** — `IntegrationConnection` (**opaque `secretRef`**, **`secretBackend`**); **`authType`** default **`api_key`**; OAuth columns for P2; **`IntegrationProfile`** + **`IntegrationProfileOpConfig`**; **`IntegrationChangelogFact`**; **`IntegrationSyncState`**; **`IntegrationAuditEvent`**; all **`tenantId`**-scoped | Migrations **`20260521043340_askable_integration_phase1_tables`** (incl. **`secretBackend`**), **`20260521043400_askable_integration_secret_backend`** (idempotent); Prisma client regenerated | Design **§3**, **§1.6**, **§1.7**; Appendix **A** |
| **H2** | **COMPLETE** | **GCP Secret Manager (default backend)** — `GcpSecretManagerCredentialsProvider`, `IntegrationConnectionCredentialsService` (validate → persist → DB pointer); soft-delete **fail-closed**; `rotateValidatedSecret` | Workload identity / ADC; env **`INTEGRATION_GCP_PROJECT_ID`** | Design **§1.7**, **§4**; Plan **§4.3.1**, **§4.5.2** |
| **H3** | **COMPLETE** | **`IntegrationCredentialsProvider`** + **`resolveCredentialsProvider(prisma)`** — GCP SM or Supabase Vault via **`INTEGRATION_SECRET_BACKEND`** | **`createIntegrationStack`** / **`createIntegrationRunnerStack`** | Design **§1.6**, **§12** |
| **H4** | **COMPLETE** | **`IntegrationOutboundClient`** in **`packages/integrations`** — **env-configurable** timeouts, read retry/backoff, `429` / `Retry-After`, per-tenant **concurrency / RPM**; **`mutatingRetryPolicy`**; emit **API-layer metrics** (attempt counts, **`httpStatus`**, granular **`vendorErrorCode`** / **`errorClass`**) per **§9.2** | `src/outbound/*` + unit tests; exported via `@repo/integrations` / `./outbound` | Design **§8**, **§9.2** |
| **H5** | **COMPLETE** | **Runner registry** in **`packages/integrations`** — **worker pods** (**§14**, unchanged); **`connectionId`** + **`profileContentHash`**; B7.3; **`IntegrationAuditEvent`**; **action counters** + **minimal** `integration_run_duration_ms` per **§9.2** | `createIntegrationRunnerStack`, `IntegrationRunner`, `IntegrationRunnerRegistry`, audit service; ops register in **H6** | Design **§2**, **§6**, **§9**, **§9.2**, **§11**, **§14** |
| **H6** | **COMPLETE** | **`packages/integrations/src/ops/`** — P1 **`opId`** set + **`mutatingRetryPolicy`** + **`connectorVersion`** pins (same catalog as before) | Seven ops + `registerPhase1Operations`; adapters deferred to **H7** | Design **§1.7**, **§6**, **§7**; Plan **§4.6** |
| **H7** | **COMPLETE** | **`packages/integrations/src/adapters/`** + router — full Plan **§4.6** vendor list | Live L7 handlers for all Phase 1 vendors | Design **§2**, **§7** |
| **H12** | **COMPLETE** | **Supabase Vault credentials backend** — **`SupabaseVaultCredentialsProvider`**; **`secretBackend`** on connection rows; Vault uuid in **`secretResourceName`**; env **`INTEGRATION_SECRET_BACKEND=supabase_vault`**; backend mismatch fail-closed; same validate-on-save / rotation / soft-delete semantics as **H2** | Migration **`20260521043400_askable_integration_secret_backend`** (or column from **`20260521043340`**); runbook [`packages/integrations/docs/runbooks/supabase-vault.md`](../../../../packages/integrations/docs/runbooks/supabase-vault.md) | Design **§4**, **§1.7**; Plan **§4.3.1** |
| **H8** | **COMPLETE** | **Askable Admin** + **`/cms/*` scoping bundles** — permissions from **vendor official API docs**, mapped to **Phase 1 `opId`s** only (**§5.1**); **§4.5.2** validate-on-save, write-only mask, Replace key, soft delete; profile UI + **`profileContentHash`** | Least-privilege onboarding traceable to vendor docs | Plan **§4.5.1**; Design **§3**, **§5**, **§5.1** |
| **H9** | **COMPLETE** | **Pull sync + cadence** — WM / scheduler ticks on **workers**; job envelope carries **`tenantId`**, **`connectionId`**, **`opId`**, **`profileContentHash`**, **`connectorVersion`**, idempotency key; persist **cursors** + append **`IntegrationChangelogFact`** (upsert/tombstone, dedupe index) | Durable incremental sync trail | Plan **§2.1**, **§8** exit; Design **§3.5**, **§10**, **§14** |
| **H10** | **COMPLETE** | **Skills / registry** — `toolCall` → **`opId`**; tool / WM payloads require **explicit `connectionId`** when multiple connections match (**fail closed** if ambiguous); dispatch via **agent-runtime** to integration workers | Multi-connection CRM correctness | [`Agent-Skills-Design-Doc.md`](./design-docs/Agent-Skills-Design-Doc.md); Design **§1.7**, **§11**, **§10** |
| **H11** | **COMPLETE** | **Unit tests + runbooks** — **106** unit tests in **`@repo/integrations`** (incl. **`phase1-vendor-catalog.test.ts`** H31); per-vendor runbooks under **`packages/integrations/docs/runbooks/`** | `npm test` in **`packages/integrations`** | Design **§4**, **§8**, **§9.2**; Plan **§8** |
| **H13** | **COMPLETE** | **Integration tests (Phase 1)** — opt-in DB + HTTP suites: **`INTEGRATIONS_PHASE1_INTEGRATION=1`** + **`DATABASE_URL`**; **`@repo/integrations`** Prisma fixtures (eligible connections, connection context, cadence skip); Askable worker routes (**auth**, **eligible-connections**, **scheduler-tick**, **pull-sync** 404, **tool-dispatch** 404) + admin **scoping** (mocked session); shared **`@repo/integrations/test-utils`** seed/cleanup | **`npm run test:integration`** in **`packages/integrations`** and **`apps/askable`**; CI unit job **`integrations-unit-tests.yml`** | Design **§14**; Plan **§8**; parity with WM **W21** / **W18** gating |

**H1–H13** deliver the **integration platform**. **H14–H34** deliver the **full Phase 1 vendor catalog**, WM integration agents, exit criteria (**H33**), tests (**H31**), and operator runbooks (**H32**).

#### Phase 1 vendor catalog (H14+) — **COMPLETE**

| # | Status | Vendor / system | Category | Phase 1 `opId`s | Depends on | Outcome |
|---|--------|-----------------|----------|------------------|------------|---------|
| **H14** | **COMPLETE** | **HubSpot** | CRM | `crm.contacts.read`, `crm.contacts.update` | **H7** | Reference path: validate ping, canonical field maps + write allowlist, list/patch, pull-sync, tool dispatch; runbooks [`hubspot-crm-reference.md`](../../../../packages/integrations/docs/runbooks/hubspot-crm-reference.md), [`phase1-operator-e2e.md`](../../../../packages/integrations/docs/runbooks/phase1-operator-e2e.md) |
| **H15** | **COMPLETE** | **Salesforce** | CRM | `crm.contacts.read`, `crm.contacts.update` | **H7** | SOQL list + PATCH; validate ping when secret JSON includes `instanceUrl`; profile `filters.instanceUrl` |
| **H16** | **COMPLETE** | **LeadSquared** | CRM | `crm.contacts.read`, `crm.contacts.update` | **H7** | Leads.Get + Lead.Update; JSON secret `{ accessKey, secretKey, apiHost? }`; CMS `leadsquared-crm` |
| **H17** | **COMPLETE** | **Zoho CRM** | CRM (+ mail/cal on same vendor) | `crm.contacts.*`, `email.send`, `calendar.meeting.*` | **H7** | Zoho CRM v3 + Mail + Calendar APIs; `Zoho-oauthtoken` auth; CMS `zoho-crm` |
| **H18** | **COMPLETE** | **SendGrid** | Email | `email.send` | **H7** | `sendEmailRaw`; validate ping GET `/v3/scopes`; CMS `sendgrid-api`; profile `filters.fromEmail`; runbook [`sendgrid-email-reference.md`](../../../../packages/integrations/docs/runbooks/sendgrid-email-reference.md) |
| **H19** | **COMPLETE** | **Resend** | Email | `email.send` | **H7** | POST `/emails`; GET `/domains` validate ping; CMS `resend-api` |
| **H20** | **COMPLETE** | **SMTP** | Email | `email.send` | **H7** | JSON SMTP secret + nodemailer send/verify; CMS `smtp-config` |
| **H21** | **COMPLETE** | **Google** | Email + calendar | `email.send`, `calendar.meeting.*` | **H7** | Service account JWT or access token; Gmail send + Calendar events; CMS `google-workspace` |
| **H22** | **COMPLETE** | **Zoho** (Mail + Calendar) | Email + calendar | `email.send`, `calendar.meeting.*` | **H17** | Shipped in **`zoho`** adapter (same connection as CRM) |
| **H23** | **COMPLETE** | **Calendly** | Calendar | `calendar.meeting.create`, `calendar.meeting.cancel` | **H7** | Invitee create + scheduled event cancel; GET `/users/me` ping; CMS `calendly-api` |
| **H24** | **COMPLETE** | **Cal.com** | Calendar | `calendar.meeting.create`, `calendar.meeting.cancel` | **H7** | Cal.com v2 bookings; validate ping GET `/v2/me`; CMS `cal-com-api`; runbook [`cal-com-calendar-reference.md`](../../../../packages/integrations/docs/runbooks/cal-com-calendar-reference.md) |
| **H25** | **COMPLETE** | **HubSpot** (native meetings) | Calendar (optional) | `calendar.meeting.create`, `calendar.meeting.cancel` | **H14** | CRM meetings v3 create + PATCH cancel; runbook [`hubspot-calendar-reference.md`](../../../../packages/integrations/docs/runbooks/hubspot-calendar-reference.md) |
| **H26** | **COMPLETE** | **Salesforce** (Events) | Calendar (optional) | `calendar.meeting.create`, `calendar.meeting.cancel` | **H15** | Event create + DELETE cancel on same `instanceUrl` profile filter |
| **H27** | **COMPLETE** | **Askable telephony** | Phone | `phone.call.trigger`, `phone.transcription.accept` | **H7**, Askable APIs | Exotel via internal routes; `tenantToken` ↔ connection secret; MANUAL changelog on accept; runbook [`askable-telephony-reference.md`](../../../../packages/integrations/docs/runbooks/askable-telephony-reference.md) |

#### Cross-cutting integration tasks (H28+)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **H28** | **COMPLETE** | **WM / agent-runtime → `tool-dispatch`** | **`agent-runtime`** passes **`tools`** + **`toolContext`** on **`workflow-llm`**; Askable **`completeAgentMemWorkflowLlmWithTools`** runs Gemini tool loop → in-process **`tool-dispatch`** | **H10**, **H29**, **H34** |
| **H29** | **COMPLETE** | **Packaged integration skills** in `packages/lib` registry | Seven **`tool.*`** skills in **`skills/defs/`**; **`PHASE1_INTEGRATION_TOOL_BY_ID`** in **`@repo/lib/gentic/wm`** | **H10** |
| **H30** | **COMPLETE** | **CMS scoping coverage** for all Admin vendors | Bundles for all Phase 1 vendors in `apps/askable/cms/integration-scoping/` | **H8** |
| **H31** | **COMPLETE** | **Per-vendor integration tests** | **`phase1-vendor-catalog.test.ts`** — mocked HTTP for all live vendors (H14–H27); unit suite **100+** tests in `@repo/integrations` | **H11**, **H13** |
| **H32** | **COMPLETE** | **Operator runbooks per category** | Reference runbook per vendor under [`packages/integrations/docs/runbooks/`](../../../../packages/integrations/docs/runbooks/README.md) | **H11** |
| **H33** | **COMPLETE** | **Phase 1 exit check** (Plan §8) | Tier 1–2 demo paths: **CRM** HubSpot (**H14**), **email** SendGrid (**H18**), **calendar** Cal.com (**H24**), **phone** Askable (**H27**) | **H14**, **H18**, **H24**, **H27** |
| **H34** | **COMPLETE** | **Integration category agents (workflow steps)** | **`askable.integration.{crm,email,calendar,telephony}`** in **`agents/defs/`**; WM steps set **`agentId`** + **`stepConfig.connectionId`** | **H29**, **H28**, **D1.2-4**, **D1.2-7** |

#### Integration category agents (H34 detail)

Workflow steps reference a stable **`agentId`**; **agent-runtime** hydrates system prompt, **skillIds**, and model presets (**D1.2-7**). Each agent below is **category-scoped** (not per-vendor): vendor choice stays on **`connectionId`** + profile **`opConfigs`** + CMS scoping from **H8** / **H30**.

| Agent | Proposed `agentId` | Phase 1 tools (`toolCall` → `opId`) | Scoping / behavior | Registry deliverables |
|-------|-------------------|-------------------------------------|--------------------|------------------------|
| **CRM Agent** | `askable.integration.crm` | `crm.contacts.read`, `crm.contacts.update` | **Read:** list/detail via tenant profile field maps. **Update:** only **write-allowlisted** fields (Plan **§4.6.1** — call summary, notes, transcript metadata); require explicit **`connectionId`** when ambiguous; never delete records. | `agents/defs/integration-crm.agent.yaml`; skills `tool.crm.read_contacts`, `tool.crm.update_contact` in **`packages/lib`** (mirror **`@repo/integrations/skills`**); model preset e.g. **`crm_read`** / **`crm_write`**. |
| **Email Agent** | `askable.integration.email` | `email.send` | **Send-only** in P1 (no mailbox read/sync). Enforce tenant sender policy + templates from step **`task`** / **`stepConfig`**; **`idempotencyKey`** when provider supports dedupe; do not simulate send in prose. | `integration-email.agent.yaml`; skill `tool.email.send`; preset **`email_send`**. Distinct from **`askable.email_drafter`** (draft-only) and **`askable.wm_lead_email`** (WM lead path). |
| **Calendar Agent** | `askable.integration.calendar` | `calendar.meeting.create`, `calendar.meeting.cancel` | **Schedule** meetings via provider-native APIs (**create** / **cancel** only in P1). Calendar **read** / free-busy deferred P2; respect profile scopes and **`connectionId`**. | `integration-calendar.agent.yaml`; skills `tool.calendar.meeting.create`, `tool.calendar.meeting.cancel`; preset **`calendar_schedule`**. |
| **Telephony Agent** | `askable.integration.telephony` | `phone.call.trigger`, `phone.transcription.accept` | **Outbound:** trigger Askable-internal calls (**`phone.call.trigger`**) with tenant bearer + correlation ids. **Ingress:** accept verified transcription payloads (**`phone.transcription.accept`**) for audit/changelog; optional handoff to CRM agent for allowlisted writes. | `integration-telephony.agent.yaml`; skills `tool.phone.call.trigger`, `tool.phone.transcription.accept`; preset **`telephony_ops`**. |

**H34 acceptance:** each agent listed in **`PACKAGED_AGENT_IDS`** (incl. **`askable.wm_lead_email`**); workflow compiler / operator docs show which **`agentId`** to use per step kind; WM sample [`integration-crm-email-notify.md`](../../../workflow-manager/content/workflows/integration-crm-email-notify.md) binds **CRM Agent** then **Email Agent**; unit tests for YAML load + hydration with expected **skillIds**.

#### Vendor × operation matrix (current)

| Vendor | `crm.contacts.read` | `crm.contacts.update` | `email.send` | `calendar.meeting.*` | `phone.*` | Validate ping | CMS scoping |
|--------|---------------------|------------------------|--------------|----------------------|-----------|---------------|-------------|
| **HubSpot** | **Live** | **Live** | Stub | **Live** | Stub | **Live** | Yes |
| **Salesforce** | **Live** | **Live** | — | **Live** | — | **Live** (with `instanceUrl` in secret JSON) | Yes |
| **LeadSquared** | **Live** | **Live** | — | — | — | **Live** | Yes |
| **Zoho** | **Live** | **Live** | **Live** | **Live** | — | **Live** | Yes |
| **SendGrid** | — | — | **Live** | — | — | **Live** | Yes |
| **Resend** | — | — | **Live** | — | — | **Live** | Yes |
| **SMTP** | — | — | **Live** | — | — | **Live** (VERIFY) | Yes |
| **Google** | — | — | **Live** | **Live** | — | **Live** | Yes |
| **Calendly** | — | — | — | **Live** | — | **Live** | Yes |
| **Cal.com** | — | — | — | **Live** | — | **Live** | Yes |
| **Askable** | — | — | — | — | **Live** | Token length | Yes |

**Suggested build order:** ~~**H14–H34** full integrations backlog (vendors + WM agents + H31–H32 + H25–H26)~~ **done**. Optional follow-up: sandbox credentials in CI for **H13** `INTEGRATIONS_PHASE1_INTEGRATION=1` per vendor.

#### Testing Phase 1 integrations (what to set up)

**You do not need every vendor** to validate the platform. Minimum path: one-time **platform** setup (below), then per-vendor **connection + profile + tool-dispatch** (or WM sample workflow). Normative walkthrough: [`packages/integrations/docs/runbooks/phase1-operator-e2e.md`](../../../../packages/integrations/docs/runbooks/phase1-operator-e2e.md). Per-vendor secrets, scopes, and curl bodies: [`packages/integrations/docs/runbooks/README.md`](../../../../packages/integrations/docs/runbooks/README.md).

| Layer | Required once per environment | Notes |
|-------|------------------------------|--------|
| **Database** | `packages/database` — `prisma migrate deploy` (migrations **`20260521043340`**, **`20260521043400`**) | Without tables, Admin + worker routes return **503** |
| **Secrets backend** | **GCP SM (default):** `INTEGRATION_GCP_PROJECT_ID` + ADC (`gcloud auth application-default login`) **or** **`INTEGRATION_SECRET_BACKEND=supabase_vault`** + Vault setup | API keys never stored in Postgres plaintext |
| **Askable app** | `DATABASE_URL`, Supabase auth (`NEXT_PUBLIC_SUPABASE_*`), `INTEGRATION_WORKER_CRON_SECRET` | Worker routes: Bearer cron secret |
| **Tenant** | Sign in → `AskbUserRole.tenantId` (default `askable-<userId>`) or SQL admin row | All connections/profiles scoped by `tenantId` |
| **Admin UI** | `http://localhost:3000/askable/admin/integrations` (after login) | Validate & save key → profile JSON → note `connectionId` + `profileContentHash` |
| **Live vendor call** | Real API key / token per vendor you test | **H33 demo path:** HubSpot, SendGrid, Cal.com, Askable telephony only |
| **Automated (no vendor)** | `cd packages/integrations && npm test` (**106** unit tests, mocked HTTP) | Default CI |
| **Automated (DB, no vendor)** | `INTEGRATIONS_PHASE1_INTEGRATION=1` + `DATABASE_URL` → `npm run test:integration` in **`packages/integrations`** and **`apps/askable`** | Opt-in; fake secret refs |

**Worker verification (any live vendor):** `GET …/eligible-connections` → `POST …/tool-dispatch` → optional `POST …/pull-sync` → optional `POST …/scheduler-tick`. See [worker-operations.md](../../../../packages/integrations/docs/runbooks/worker-operations.md).

**WM + category agents (H28–H34):** Registry agents `askable.integration.{crm,email,calendar,telephony}`; sample workflow [`integration-crm-email-notify.md`](../../../workflow-manager/content/workflows/integration-crm-email-notify.md). Requires WM + Gemini env on Askable/agent-runtime for full LLM tool loop (see **§D.1** **W3–W5**, **H28**).

**Per-vendor live test checklist** (repeat Admin connection + profile + tool-dispatch; use runbook column):

| Vendor | Category | Credential shape | Primary `toolName` / ops | Runbook |
|--------|----------|------------------|--------------------------|---------|
| HubSpot | CRM (+ optional calendar) | Private app token | `crm.contacts.read`, `crm.contacts.update`, `calendar.meeting.*` | [hubspot-crm](../../../../packages/integrations/docs/runbooks/hubspot-crm-reference.md), [hubspot-calendar](../../../../packages/integrations/docs/runbooks/hubspot-calendar-reference.md) |
| Salesforce | CRM + calendar | Bearer token + `instanceUrl` in secret JSON / profile | Same CRM + Event create/cancel | [salesforce-crm](../../../../packages/integrations/docs/runbooks/salesforce-crm-reference.md) |
| LeadSquared | CRM | JSON `{ accessKey, secretKey, apiHost? }` | `crm.contacts.*` | [leadsquared-crm](../../../../packages/integrations/docs/runbooks/leadsquared-crm-reference.md) |
| Zoho | CRM + email + calendar | OAuth/API token (`Zoho-oauthtoken`) | `crm.*`, `email.send`, `calendar.meeting.*` | [zoho](../../../../packages/integrations/docs/runbooks/zoho-reference.md) |
| SendGrid | Email | API key | `email.send` | [sendgrid-email](../../../../packages/integrations/docs/runbooks/sendgrid-email-reference.md) |
| Resend | Email | API key | `email.send` | [resend-email](../../../../packages/integrations/docs/runbooks/resend-email-reference.md) |
| SMTP | Email | JSON host/user/pass | `email.send` | [smtp-email](../../../../packages/integrations/docs/runbooks/smtp-email-reference.md) |
| Google | Email + calendar | Service account JSON or access token | `email.send`, `calendar.meeting.*` | [google-workspace](../../../../packages/integrations/docs/runbooks/google-workspace-reference.md) |
| Cal.com | Calendar | API key | `calendar.meeting.create`, `calendar.meeting.cancel` | [cal-com-calendar](../../../../packages/integrations/docs/runbooks/cal-com-calendar-reference.md) |
| Calendly | Calendar | Personal access token | `calendar.meeting.*` | [calendly-calendar](../../../../packages/integrations/docs/runbooks/calendly-calendar-reference.md) |
| Askable | Phone | Tenant token (≥16 chars) + `EXOTEL_*` on app | `phone.call.trigger`, `phone.transcription.accept` | [askable-telephony](../../../../packages/integrations/docs/runbooks/askable-telephony-reference.md) |

**Integration implementation status (2026-05-20):** Platform **H1–H13** and vendor catalog **H14–H34** are **COMPLETE** in code. **Live** = adapter calls vendor APIs when credentials are valid; **Stub** = op registered but handler returns not-implemented for that vendor/op pair (see matrix below). **Production build:** `apps/askable` `npm run build` succeeds after UTF-8 fix on `integration-runner.ts` and type alignment on field maps / connection secrets.

**Architecture anchors:** Master row **13**; **B7.3**; integration **`run*`** placement matches **worker** pool topology (row **2** — **§A** manifests); **tenant secrets:** **GCP Secret Manager** (default, **H2**) or **Supabase Vault** (**H12**).

| Task | Outcome | Notes |
|------|---------|--------|
| Tool runner framework | Level 1–2 default; elevation path audited | B7.3; **H4–H6** (+ **H5** worker placement) |
| Multi-tenant key management | Opaque refs in DB; material in **GCP SM** or **Supabase Vault** | **H2** (default), **H12** (alternative); env **`INTEGRATION_SECRET_BACKEND`** |
| CRM / email / calendar / phone connectors | At least one end-to-end per category on **Tier 1–2** demo path | **HubSpot** (**H14**), **SendGrid** (**H18**), **Cal.com** (**H24**), **Askable** telephony (**H27**); **H33** exit met; more vendors **H15–H23** |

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
| **Integrations** | First **CRM, email, calendar (meeting create/cancel), telephony** paths; OAuth vs API keys; secret storage and rotation | [**Design Spec §1.7**](./design-docs/Askable-Integrations-Design-Specification.md): **`packages/integrations`**, **`authType`** column (**`api_key`** in P1), **GCP Secret Manager** (default) + **Supabase Vault** (alternative multi-tenant key store — **§H** **H12**), normalized profile + changelog/audit, worker **`run*`**, metrics **§9.2**, CMS scoping from vendor docs (**§5.1**). **OAuth connect** → Phase 2. | Task [**§H**](#h-integrations) **H1–H13** |
| **Integration secret backend** | Per-environment **GCP SM** vs **Supabase Vault** | **COMPLETE** — **`INTEGRATION_SECRET_BACKEND`** + per-row **`secretBackend`**; **`resolveCredentialsProvider`** | **§H** **H2**, **H3**, **H12**; Plan **§4.3.1** |
| **Crawl and URL ingestion** | Robots compliance, rate limits, retention of fetched web content, and whether **authenticated** crawl is in Phase 1 | Crawlers remain **robots.txt compliant** (honor **allow/disallow** and crawl-delay style limits where applicable). A crawl job runs only after **explicit action by the website owner/admin** (consent to crawl **their** property)—owner approval does **not** override robots; disallowed paths are skipped. **Public pages only** in Phase 1; apply **rate/volume limits**. **Default cadence:** **once per week**; admin may increase to **once per day**; **higher rates** require **Gentic admin** approval. **Roadmap:** introduce a **GenticBot** agent (or equivalent managed bot identity) so site operators can **explicitly allow or disallow** the Gentic crawler in policy and UI, in addition to robots—design TBD, not a Phase 1 blocker if robots + owner trigger suffice. | Document owner consent, robots behavior, and GenticBot roadmap in ADR / crawl design doc. |

### Time-boxed research spikes (suggested)

| Spike | Goal | Suggested output | **Status vs decisions** |
|-------|------|------------------|-------------------------|
| **S1 — K8s, sandbox, tenancy** | Choose hosting and **worker isolation** model | ADR covering rows 1–2 and worker tenancy | **Direction set:** GKE, **gVisor** sandboxes, **min 3 nodes**, super/system/worker roles and replica targets (see table A); **Cilium** → Phase 2/3. **Baseline complete:** manifests + network policies + runnable stack in [agent-runtime](../../../agent-runtime/README.md); optional follow-up: formal ADR for HA upgrades and blast-radius narrative. |
| **S2 — Workflow durability** | One **happy path** and one **failure + replay** path on candidate engine | Go/no-go + integration boundaries for Workflow as a Service | **Phase 1 (W18):** opt-in **`WM_REPLAY_INTEGRATION`** suite (**`apps/workflow-manager/src/lib/wm-w18-replay.integration.test.ts`**) covers **`parallelMap`** + **`STEP_COMPLETED`** / **`STEP_FAILED`** **`redisStreamId`** replay and (with **`WORKFLOW_MANAGER_REDIS_URL`**) isolated Redis **XREADGROUP**/**XACK**/**PEL** (**WM spec §15 WM8**). **Deferred:** production soak of live **`completion-consumer/tick`**; CI Redis. |
| **S3 — MemGraph + retrieval** | Prove **keyed read**, **QnA**, and **graph-mode** against chosen store(s) | Measured latencies + gap list vs B3 target classes | **Direction set:** app-layer graph on Redis; spike proves performance and locking. |
| **S4 — RAG for Gemini** | Chunking, metadata schema, one **grounded** answer with **provenance** | Ingestion + retrieval contract for B8/B4 | **Direction set:** Gemini multimodal **`gemini-embedding-2`** + Supabase vector layer; spike covers chunking and hybrid activation tuning. |
| **S5 — Observability and PII** | Correlation IDs across workflow, memory, retrieval, tools; **redaction** defaults | Logging/trace schema that satisfies B1.5 and Part C | **Direction set:** masking rules mandatory; spike defines log/trace redaction vs store masking. |

---

## Phase 1 “done” checklist (suggested)

- [ ] **Open decisions**: **Decision (Phase 1)** column kept current; each topic has a **linked ADR or design doc** where “finalize in task” remains, or an explicit **deferral to Phase 2+**; research spikes S1–S5 **closed or superseded** with measured outcomes where applicable.
- [ ] ADR: **GKE**, **agent sandboxes (trial)**, **three-node topology**, and **VPC / self-hosted data** posture **published** (references *Decision (Phase 1)* rows).
- [x] Cluster live with super/system/worker separation and documented network/identity controls (**Task A** — see [agent-runtime README](../../../agent-runtime/README.md)).
- [ ] Agents and skills manageable by admins; audit trail on definition changes.
- [ ] Workflow service (**row 4**): complete [§D.1](#d1-workflow-engine-and-workflow-as-a-service-phase-1) tasks **W1–W21**; **agentic compilation track** [§D.1.2](#d12-agentic-workflow-compilation-and-registries-phase-1) (registries, compiler agent, agent vs system workflow classes, runtime dispatch); start/status/monitor; system workflow agent executing bounded steps; [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md).
- [x] AgentMem / MemGraph meets **Phase 1** spec interfaces end-to-end: **keyed**, **graph**, **qna**, **graph_semantic**, service-managed embedding chain, WM-first egress, operator dashboards (see design spec §14). **Optional follow-on:** JWKS / registry-native token lifecycle hardening.
- [ ] Memory writes enqueue **durable Workflow Manager** post-processing without blocking hot path; **today:** validated **webhook egress** (`mem.node.*`, links, sweep) — processors (distillation, collective) still outstanding.
- [ ] Agent FS CRUD works over Redis; dashboard can inspect memory/learnings/knowledge refs.
- [ ] Schedulers trigger workflows with dedupe and cancellation.
- [ ] **Ingestion (row 9):** complete **§E.1** (**I1–I10**) per pinned decisions: **`apps/knowledge-source`**, **Supabase Storage** blobs, **pgvector**, **after workflows (row 4)** for WM-bound steps; **G2** or fixtures before **I8**; minimal KaaS query/retrieve (**I10**). Spec: [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md).
- [ ] **Knowledge graph (row 10) — in progress:** complete task table [§E.2](#e2-knowledge-graph-phase-1-in-progress) (G1–G8); **KnowledgeNodes** with provenance; hybrid retrieval parameters tenant-configurable ([Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md)).
- [ ] Knowledge system workflows run post-processing on new corpora.
- [ ] Operator can draft an agent workflow, assign it, run it, and read activity logs.
- [x] **Integrations (row 13 / §H):** platform **H1–H13** + full vendor catalog **H14–H34**; **H33** demo paths (HubSpot, SendGrid, Cal.com, Askable telephony); **106** unit tests; operator runbooks + [phase1-operator-e2e](../../../../packages/integrations/docs/runbooks/phase1-operator-e2e.md). **Live E2E per vendor** requires tenant credentials (checklist above)—not gated on code completion.

---

## References

- [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) — Parts B1, B3, B4, B5, B6 (Phase 1 orchestration), B7 (Phase 1 FS), B8.
- [GKE-Super-System-Worker-Runtime-Options-and-Config.md](./k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md) — GKE options, pricing/latency comparison, chosen Phase 1 topology, draft manifests (super / system / worker).
- [agent-runtime README](../../../agent-runtime/README.md) — deployed Autopilot manifests, secrets, data bridge, latency test runbook (**Task A implementation**).
- [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) — Phase 1 ingestion ETL, loaders, chunking, privacy, KaaS (**§E.1** implementation plan).
- [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) — Workflow Manager (Workflow as a Service), Phase 1 checklist.
- [workflow-manager README](../../../workflow-manager/README.md) — Phase 1 operator app (Markdown definitions, observability stub).
- [Askable-Integrations-Management-Plan.md](./design-docs/Askable-Integrations-Management-Plan.md) — phased integrations management requirements (Task **§H** / row **13**).
- [Askable-Integrations-Design-Specification.md](./design-docs/Askable-Integrations-Design-Specification.md) — Phase 1 **normative** integrations implementation design; **Appendix A–B** (phased requirements + references).
- Linked design docs under `./design-docs/` for B1–B9 implementation detail.
