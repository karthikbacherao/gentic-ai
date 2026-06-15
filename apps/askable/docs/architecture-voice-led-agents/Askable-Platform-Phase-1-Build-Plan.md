# Askable by Gentic — Phase 1 Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan for Phase 1 platform capabilities aligned with [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) |
| **Status** | Active — integrations **COMPLETE (Phase 1)**; platform spine largely **COMPLETE**; **§P1X Waves 1–3** **COMPLETE** (Wave 3 verified by playground e2e + unit/integration tests); **Wave 4** optional polish **NOT STARTED** |
| **Last updated** | 2026-06-07 — Wave 3: playground voice **`schedule_workflow`** e2e (**REG-FEAT-WAVE3-001**), **`voice-proxy.js`** workflow-tool parity, Waves 1–3 test coverage |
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
8. **Agent and task schedulers** — **COMPLETE (P1X-1)**: durable **`AskbTaskSchedule`**, admin + internal tick APIs, conversational **`schedule_workflow`** voice tools.
9. **Knowledge ingestion** Phase 1: extend **`apps/knowledge-source`**; **Supabase Storage** (blobs) + **pgvector** (chunks); **parallel ingest job graph**; classification → **document class** → **markdown quick-extract**; crawl modes **Basic / Sitemap / Full** ([§E.1](#e1-knowledge-ingestion-phase-1)).
10. **Knowledge graph** Phase 1: **KnowledgeGraph** on **Redis** (AgentMem-shaped); **checked-in schemas**; **NER/RE**, **regions**, **link inference**; **reconstruct** from tenant docs + vectors + config; hybrid retrieval ([§E.2](#e2-knowledge-graph-phase-1)).
11. **Knowledge post-ingest workflows**: WM definitions for tagging, NER/RE, regions, graph projection, and reconstruction—wired through row **4** ([§E.1](#e1-knowledge-ingestion-phase-1) job catalog, [§E.2](#e2-knowledge-graph-phase-1)).
12. **Operator dashboards**: draft/assign **agent workflows**, trigger runs, **workflow** edit/view, **activity** and run monitoring (may share components with agent activity).
13. **Integrations** — **COMPLETE (Phase 1)**: **worker-hosted** tool runners (**Design Spec §14**) for **CRM**, **email**, **calendar (meeting create/cancel)**, **telephony**; tenant secrets via **GCP Secret Manager** (default) or **Supabase Vault** (`INTEGRATION_SECRET_BACKEND`); **`IntegrationAuditEvent`** + **`IntegrationChangelogFact`**, explicit **`connectionId`**; B7 tiers ([§H](#h-integrations), **H1–H13**).
14. **Phase 1 exit — product completeness** ([§P1X](#p1x-phase-1-exit--product-completeness-and-session-runtime)): tenant **dashboard** surfaces (agents, knowledge, workflows, integrations UX), **context builder** backend, **session-init retrieval** (KG + AgentMem), **schedulers** (programmatic + conversational) — **COMPLETE**; **workflow agent** tool for voice runtime — **COMPLETE** (Wave 3 playground e2e verified).

---

## Master work table — Phase 1

Rows are in **recommended build order**. **Depends on** lists immediate architectural predecessors (not every soft dependency).

| # | Work stream | Primary deliverables | Depends on | Architecture anchors |
|---|-------------|----------------------|------------|------------------------|
| 1 | **Kubernetes research & options** | Decision record: distro/hosting, deployment model for services, **agent sandbox** isolation (network/identity/resource), config/secrets/GitOps pattern, baseline HA and upgrade story — **Task A complete** (see [agent-runtime README](../../../agent-runtime/README.md)) | — | B7 (runtime topology), Part C (security, observability) |
| 2 | **Kubernetes cluster & pod classes** | Running cluster; drafted manifests/Helm (or equivalent) for **super pods** (ingress, orchestrators, schedulers API), **system pods** (privileged/system workflows), **worker pods** (tenant workload); **control plane** vs **data plane** config guidance (payload limits, reference-style messages on control path) — **Task A complete** (see [agent-runtime README](../../../agent-runtime/README.md)) | 1 | B7.1, B7.4 |
| 3 | **Agent registry & management** | Create/version agents; attach **skills**; system-admin visibility; structured **activity** and **scheduling** logs (correlation IDs) | 2 (for runtime placement of workers—can stub locally until 2 lands) | B1, B1.5 |
| 4 | **Workflow manager & workflow system agent** | **Workflow as a Service**: register definitions, start instances, list/query status, interrupts where Phase 1 allows; **workflow processor** / system agent for compile/bind/execute envelope; backpressure hooks; durable state (**Supabase** + **Redis** completion path, **K8s** executors). **Task table:** [§D.1](#d1-workflow-engine-and-workflow-as-a-service-phase-1) (**W1–W22**). Operator UI: [`apps/workflow-manager`](../../../workflow-manager/README.md). | 2, 3 | B5, B5.3–B5.4, B6.1 (Phase 1), B6.3 |
| 5 | **AgentMem (Redis) & retrieval interfaces** — **COMPLETE (Phase 1)** | **`apps/agent-mem`**: `POST /api/mem/query` (**keyed** / **graph** / **qna** / **graph_semantic**), **JWT or static Bearer**, **add**, **node** + **links**, **spaces**, **reinforcement** / **suppress**, **sweep** + checkpoints, **WM-first workflow egress** with webhook fallback; MemGraph on Redis per design spec. **Follow-on (non-blocking):** registry **JWKS** / managed key rotation | 3, 4 (for async mem workflows enqueue) | B3.1–B3.2, B3.6, B3.1.2 latency classes |
| 6 | **Memory workflows** | On **mem add**, enqueue post-processing: distillation, preference/outcome tags, summaries, sanity checks, optional promotion **gates** toward knowledge (policy-bound) | 4, 5 | B3.5, B3.9, B5.2 (system vs tenant distinction) |
| 7 | **Agent FS + dashboard (Phase 1)** | CRUD abstraction for memory/knowledge artifacts; **in-memory Redis** backing; admin/operator UI: browse namespaces (memory, learnings, knowledge refs), safe edits per policy | 5, 6 | B7.2 Phase 1, B1.4 (learnings visibility) |
| 8 | **Agent scheduler & task scheduler** — **COMPLETE (P1X-1)** | Durable **`AskbTaskSchedule`**; admin REST + **`POST /api/internal/schedules/tick`**; conversational **`schedule_workflow`** / **`schedule_task`** voice tools; dedupe/cancel; schedules start WM instances (no guardrail side channel) | 4, 3 | B6.4; [§P1X-1](#p1x-1--agent-and-task-scheduler) |
| 9 | **Knowledge ingestion (Phase 1)** | **`apps/knowledge-source`**: **parallel ingest jobs** (per file / per page); crawl modes; classification → **markdown** quick-extract; **fixed** chunking (+ configurable stubs); regex privacy + **mapping store**; **pgvector** + **Supabase Storage**; **VPC-bound** Gemini. WM-gated orchestration after row **4**. See [§E.1](#e1-knowledge-ingestion-phase-1). | **4**, 3, 2 | B8.1, B8.3–B8.5 |
| 10 | **Knowledge graph (Phase 1)** | **KnowledgeGraph** on **Redis** (MemGraph patterns); schemas in **checked-in files**; **NER/RE**, regions, link inference; **reconstruct** from Supabase corpora + config; hybrid retrieval (top-n + graph depth/breadth) + **KaaS** facade. See [§E.2](#e2-knowledge-graph-phase-1). | 5, 9 | B3.2, B4.1–B4.2 |
| 11 | **Knowledge post-ingest (WM)** | WM definitions: **tag**, **NER/RE**, **regions**, **links**, **graph.project**, **graph.reconstruct**; idempotent, parallel where safe | 4, 9, 10 | B4.3, B5.2, B8.4, B8.6 |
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

**Note (Phase 1):** **Supabase** holds blobs, vectors, ingest job rows, and **query traces**; **Redis** holds **KnowledgeGraph** topology (like AgentMem). WM-backed fan-out (**site crawl → parallel page jobs**) is **gated on row 4**; DDL and non-WM paths (**I1–I2**, **I5–I7**, **G1–G2** store) may proceed earlier.

---

## Detailed task tables by theme

### A. Runtime — Kubernetes — **COMPLETE**

| Task | Status | Outcome / decision | Notes |
|------|--------|-------------------|--------|
| Compare managed K8s vs self-managed; sandbox options (gVisor, Kata, namespace isolation) | **COMPLETE** | **Decision:** Run **Kubernetes** on **GKE** (or equivalent managed control plane) with **gVisor** for **agent sandboxes**. **Minimum cluster size:** **3 nodes** for Phase 1 trial topology. **Data-plane CNI:** default GKE networking for Phase 1; **Cilium** for data-plane networking is **targeted for Phase 2/3** (document migration path in ADR). | ADR: cost, ops, compliance, sandbox blast radius. **Implementation:** [agent-runtime README](../../../agent-runtime/README.md). |
| Define **super / system / worker** placement, resource profiles, network policies | **COMPLETE** | **Topology:** Three workload **classes** on a **minimum 3-node** pool (scale nodes out as replica count and load grow). **Super pods:** orchestration, **incoming workflow job submission**, **agent monitoring and reporting**, and **management** plane concerns. **System pods:** **all system workflows**—knowledge ingestion, **memory** processing, knowledge post-processing, and other **system agents**. **Worker pods:** **application / tenant agent workflows** only. **Replicas (initial targets):** super **2**, system **3**, worker **5**—tune per environment; spread across nodes with **anti-affinity** where practical. **Isolation:** the three pod types provide **separate privilege tiers** for **network** and **data** access plus **resource guarantees** for reliable execution (NetworkPolicy, quotas, gVisor where applicable—finalize in manifests). | Manifests in repo (`apps/agent-runtime/k8s/autopilot`); B7.4 no lateral escalation across classes. |
| Control plane vs data plane | **COMPLETE** | **Control plane:** keep messages **minimal**—workflow **trigger**, **monitoring**, **status** updates, and other **necessary internal agent coordination**; target **under 1 KB** typical, **hard max 3 KB** per message (enforce in code and ingress sidecars as feasible). **Data plane:** bulk reads/writes via **Redis**, **blob** stores, **vector** (Supabase/pgvector), and **Supabase** relational data as needed for Phase 1—control messages carry **references**, not payloads (B7.1). | Align with detailed **Decision (Phase 1)** row in *Open decisions*; redis/blob boundaries. |
| **K8s config + GKE baseline deploy** | **COMPLETE** | Produce **version-controlled manifests** (Helm/Kustomize or raw YAML) for **super**, **system**, and **worker** workloads; include **namespaces**, **NetworkPolicy** stubs, **RuntimeClass** / Agent Sandbox wiring for workers; **deploy a minimal working config** to a **non-prod GKE** project and capture a short **runbook** (prereqs, `gcloud`/CI steps, smoke checks). | **Options, rationale, pricing/latency tables, and draft YAML:** [GKE-Super-System-Worker-Runtime-Options-and-Config.md](./k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md). **Runbook and deploy:** [agent-runtime README](../../../agent-runtime/README.md). |
| **KEDA queue-depth autoscaling** | **COMPLETE** | **KEDA `ScaledObject`s** on NATS JetStream lag (worker) and Redis consumer-group **lag** (bridge); replaces CPU-only HPA; soak tuning in [§E.3 CR1](#e3-site-crawl-workflow-runtime-hardening) | [agent-runtime/k8s/autopilot](../../../agent-runtime/k8s/autopilot/); further hardening **CR6–CR7** |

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
| **W22** | **Not started** | **Workflow triggers (time + event)** | Extend **`compiledWorkflowGraph`** with a **`triggers[]`** block compiled from natural-language **trigger clauses** in workflow text. Two kinds: **(a) time-based** (`cron`, `runAt`, `timeZone`) and **(b) event-based** (canonical **`eventId`** from an allowlisted catalog). Compiler maps prose → typed trigger (e.g. *"When a new customer is created…"* → **`crm.customer.added`**). Runtime: time triggers register with scheduler (**W19** / **P1X-1**); event triggers subscribe via **`IntegrationChangelogFact`** + **system event bus** and start WM instances with **`triggerPayload`**. | **W5**, **W3**, **W19**, **13**, **D1.2-6** | Backend only in P1; see [§D.1.3](#d13-workflow-triggers-phase-1-exit). B5.1, B6.4; Integrations Design **§3.5** (changelog as event source). |

##### D.1.1 WM progress snapshot and next steps

**In repo (control plane + operator, 2026):** Shared **Supabase** models **`AskableWmDefinition`**, **`AskableWmInstance`**, **`AskableWmTransition`** with migrations (**W1**: optional **`checkpointRef`** / **`checkpointUpdatedAt`** via **`20260514120000_wm_w1_instance_checkpoint_fields`**); **Redis** completion stream + **XREADGROUP** consumer tick (**W2**: **`ORCHESTRATOR_WAKE`** after bounded **retry** re-dispatch); **LLM** workflow compile in **`@repo/lib/gentic/wm`** (includes **`human_approval`** + optional **`timeoutSeconds`** / **`onTimeout`**); **W5** **`policySnapshot`** on compiled graph + **`policySnapshotHash`** on definition register; **`computePolicySnapshotHashFromCompiledGraph`** exported from **`@repo/lib/gentic/wm`**. **`apps/workflow-manager`** **v1** REST (`/api/v1/*`) for definitions (**W3**: list, **GET by key/version**, register on save via **`wm-register-definition`**, **`compiledGraphJson`** bind on **POST**), instances (list with optional **`definitionVersion`**, start with idempotency, **GET** includes transition timeline), workflow completions (**`STEP_COMPLETED`** with optional **`executionStatus`** / bounded **`stepRetry`**, **`STEP_SHARD_COMPLETED`**, **`STEP_FAILED`**, **`HITL_RESOLVED`** + **`hitlApproved`** + optional **`resumeToken`**, dedupe keys); **`advanceAfterStepCompleted`** + Redis **dispatch** with **B5.3** **`schemaVersion` 2** envelope (**W6**); **`applyRedisStreamCompletionEnvelope`** (**W7**) matches HTTP orchestration and **W10** **`hitl_requested`** webhook after advance from Redis; **W8** **`maybeRetryStepAfterFailedCompletion`** + dedupe keys; **W9** **`maybeSatisfyParallelMapJoinAfterShard`** + **`parallelMapJoin`** responses; **`parallelMap`** join (**`JOIN_SATISFIED`**) and **shard / sequential failure → instance `FAILED`**; **HITL** approve/reject / timeout (**`finalizeHitlResolutionAfterAppend`**, **`hitl-expiry/tick`**); optional **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`** stub for **`hitl_requested`** (**W10** Phase 1). **W11:** **`POST …/instances/[id]/pause|interrupt|resume`** (durable **`PAUSE`**, **`INTERRUPT`**, **`RESUME`** transitions). **W12/W13:** optional **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** gates **`workflowClass: SYSTEM`** on **`POST /definitions`** and SYSTEM instance **`POST /instances`** (**`X-WM-System-Registration`**, **`registrationSource`**); Prisma **`registrationSource`** on definitions/instances; migration **`20260515120000_wm_w12_w13_registration_source`**. correlation headers on mutating routes. **`apps/agent-mem`** **`workflow-manager-client`** (default **v1** WM base URL + Bearer) registers the memory-ingest definition and starts instances on workflow egress (**W14** Phase 1); optional skip-runtime/webhook flags when WM URL is set; **`traceId`** on events maps to WM **`X-Correlation-Id`** where passed through payloads. **`apps/agent-runtime`** can **`POST /api/v1/workflow-completions`** after mem jobs when **`payload.wmStepCompletion`** is set (**W14**). WM mutating auth: static **`WORKFLOW_MANAGER_API_TOKEN`** and/or HS256 JWT (**`WORKFLOW_MANAGER_JWT_HS256_SECRET`**, optional **`iss`/`aud`**); optional **`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`** tenant allowlist on v1 tenant-bearing routes (**W4** Phase 1). Observability: summary + Redis stream snapshot, **`httpMetrics`** (counters + latency observation totals), Prometheus **`GET /api/v1/internal/metrics`** with scrape token, **W16** latency **histograms** (**`wm_http_workflow_completions_accepted_duration_seconds`**, **`wm_http_instance_start_duration_seconds`**), Redis gauges, and **`wm-log-redaction`** (**S5**). **W17:** completion **XLEN** cap (**`WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429`**) and instance-start dispatch **XLEN** cap (**`WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429`**) → **429** + **`Retry-After`**; **`publishToRedis: false`** bypasses completion cap path. **W18:** opt-in integration tests (**`parallelMap`**, **`STEP_COMPLETED`**/**`STEP_FAILED`** **`redisStreamId`** dedupe; isolated Redis **XREADGROUP**/**XACK**/**PEL** when **`WORKFLOW_MANAGER_REDIS_URL`** is set). **W19:** **`wm-scheduler`** helpers + **`npm run wm:scheduler-tick`** + example **`k8s/cronjob-wm-scheduler-tick-example.yaml`**. **W20:** WM dashboard **`/dashboard/instances`** + per-instance transition timeline. **W21:** **`/api/v1/instances`**, **`/api/v1/instances/[instanceId]`** (get + **pause** / **interrupt** / **resume**), **`/api/v1/definitions`**, **`/api/v1/definitions/[definitionKey]/[definitionVersion]`**, **`/api/v1/definitions/compile`**, **`/workflow-completions`** route tests (incl. **W17** backpressure, **W8**/**W9** wiring); **`wm-completion-backpressure`**, **`wm-hitl-notify`**; **`wm-step-retry.unit`**, **`wm-parallel-join.unit`**, **`wm-scheduler.unit`**; internal **`dispatch-consumer`**, **`dispatch-worker`**, **`completion-consumer`**, **`hitl-expiry`**, **`metrics`** ticks; CI **`wm-and-lib-wm-unit-tests.yml`**; **`wm-http`**, envelope classification, definition version helper, **`@repo/lib/gentic/wm`** (**`first-step`**, **`graph-nav`**, **`hitl-resume`**, **`policy-snapshot-hash`**).

**Next (recommended order):** **(1)** **W22** — workflow **triggers** (time + event compile + runtime dispatch; [§D.1.3](#d13-workflow-triggers-phase-1-exit)). **(2)** **W4** — **Phase 1** tenant allowlist (**`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`**) landed; **deferred:** JWT tenant claim vs body **`tenantId`**. **(3)** **W18 / S2** — **Phase 1 spike complete** (opt-in integration suite). **Deferred:** long-running **`completion-consumer/tick`** soak; CI **Testcontainers** Redis. **(4)** **W8** follow-on — per-definition **retryPolicy** / idempotency templates (not only global max). **(5)** **W10** follow-on — native **SMTP** / product email templates (use **`HITL_NOTIFY_WEBHOOK`** until then). **(6)** **W21** — keep CI green; extend mocked routes as new WM surfaces ship. **Deferred:** CI **Testcontainers** for opt-in **W18** replay.

**Cross-stream notes:** **Memory workflows (row 6)** depend on **W14** + processors on **system** workers. **Knowledge ingestion I3–I4–I8 (row 9)** depend on **W3, W7, W9** for crawl/orchestration and parallel page fan-out. **Knowledge post-ingest (row 11)** = **K1–K5** WM defs after **G2** projection. **Site crawl / dispatch soak hardening** → [§E.3](#e3-site-crawl-workflow-runtime-hardening) (**CR1–CR10**). **Global defaults** for retention/retry ceilings: WM spec **§1.6 D6** (configure in Supabase seed or WM config table).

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

#### D.1.3 Workflow triggers (Phase 1 exit) {#d13-workflow-triggers-phase-1-exit}

**Goal:** workflows authored in **natural language** or Markdown may declare **when** they run—not only **what** steps execute. Triggers are **compiled** alongside step graphs (**W5** / **D1.2-6**) and persisted on **`AskableWmDefinition.compiledGraphJson`**. This is a **backend** capability; tenant workflow UI surfaces compiled triggers in **P1X-4** (read-only display + validation errors).

**Trigger kinds (Phase 1):**

| Kind | Authoring (text in workflow) | Compiled shape (normative) | Runtime |
|------|------------------------------|----------------------------|---------|
| **Time-based** | *"Every Monday at 9am IST"*, *"Run once on 2026-06-15T09:00+05:30"* | `{ type: "time", cron?, runAt?, timeZone, idempotencyKeyTemplate? }` | Register with **P1X-1** / **W19** scheduler; same dedupe/cancel path as interactive starts |
| **Event-based** | *"When a new customer is created/added…"*, *"When a meeting is booked…"* | `{ type: "event", eventId, source: "system" \| "integration", connectionId?, filter? }` | **Event dispatcher** matches inbound events → **`POST /api/v1/instances`** with **`triggerPayload`** |

**Event catalog (allowlist):** the compiler **must not invent** arbitrary **`eventId`** strings. Resolution uses:

1. **System events** — platform **`MemWorkflowEvent`** types, knowledge ingest completion, WM lifecycle signals, etc., registered in **`packages/lib/src/gentic/wm/workflow-event-catalog.ts`** (new; extends **`system-workflow-catalog.ts`** naming discipline).
2. **Integration events** — normalized ids derived from **`IntegrationChangelogFact`** + connector semantics (e.g. **`crm.customer.added`**, **`crm.customer.updated`**, **`calendar.meeting.created`**) declared per **`opId`** / vendor in **`packages/integrations`** (extend changelog writer or a **`integration-event-catalog.ts`**).

**Compilation example (normative intent):**

```text
Trigger: When a new customer is created/added, send an email to sales-group@gentic.in
Steps:
  1. …
```

→ compiled graph includes:

```json
{
  "triggers": [{
    "type": "event",
    "eventId": "crm.customer.added",
    "source": "integration",
    "sourceText": "When a new customer is created/added",
    "requiredConnectionCategory": "crm"
  }],
  "steps": [ … ]
}
```

Compiler **fail-closed** when prose implies an event **not** in the allowlist (compile error with suggested nearest **`eventId`**). **P1X-4c** dependency validation ensures tenant has a **CRM connection** when **`requiredConnectionCategory: crm`** is set.

**Task list (implement in order):**

| # | Status | Task | Outcome | Depends on | Notes |
|---|--------|------|---------|------------|--------|
| **W22-1** | **Not started** | **Trigger schema + graph extension** | Zod **`workflowTriggerSchema`**; **`compiledWorkflowGraphSchema.triggers[]`**; **`triggerPayload`** on instance start body; transition type **`TRIGGER_FIRED`** | **W5**, **W1** | Version bump **`definitionVersion`** when triggers change (**D11**) |
| **W22-2** | **Not started** | **Event allowlist catalogs** | **`workflow-event-catalog.ts`**: system events; **`integration-event-catalog.ts`**: CRM/email/calendar/phone event ids mapped from **`IntegrationChangelogFact`** shapes | **W13**, **H9** | Initial P1 set: **`crm.customer.added`**, **`crm.customer.updated`**, **`calendar.meeting.created`**, **`mem.node.added`**, ingest **`knowledge.document.indexed`** (names TBD in catalog) |
| **W22-3** | **Not started** | **Trigger compile in workflow compiler** | Extend **`compileWorkflowWithLlm`** / **`compileWorkflowWithRegistryToolLoop`**: parse leading **Trigger:** / **When …** clauses; LLM tool **`resolve_workflow_event`** reads allowlist; emit **`triggers[]`** + retain **`sourceText`** for audit | **W22-1**, **W22-2**, **D1.2-6** | Example above must compile to **`crm.customer.added`** |
| **W22-4** | **Not started** | **Time trigger registration** | On definition register, upsert **P1X-1a** schedule rows (or WM-native **`AskableWmTriggerRegistration`**) per time trigger; **W19** tick starts instances | **W22-1**, **P1X-1**, **W19** | Replaces ad-hoc cron JSON for trigger-bound defs |
| **W22-5** | **Not started** | **Event trigger dispatcher** | Super/system pod consumer: match **`IntegrationChangelogFact`** (+ future webhooks) → tenant defs with matching **`eventId`** → start instance (**idempotency** on **`tenantId+eventId+externalId+definitionKey`**) | **W22-1**, **W22-2**, **W3**, **H9** | Same policy/observability path as interactive (**B6.4**) |
| **W22-6** | **Not started** | **Tests + docs** | Unit: compile examples (CRM customer add → **`crm.customer.added`**); integration: synthetic changelog row fires workflow; WM README + WM spec cross-ref | **W22-3**, **W22-5** | Add to **W21** CI suite |

**Cross-stream:** **P1X-4** displays compiled **`triggers[]`** and runs **P1X-4c** against **`requiredConnectionCategory`**. **P1X-9** **`start_workflow`** remains manual/ad-hoc; **W22** covers **automatic** starts from time/events.

### E. Knowledge ingestion and graph (Phase 1)

Normative designs:

- Ingestion: [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md)
- Graph: [Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md)
- Bridge: [B8-Knowledge-and-Ingestion-Architecture-Design.md](./design-docs/B8-Knowledge-and-Ingestion-Architecture-Design.md)

**Storage split (Phase 1):** **Supabase** = blobs (**Storage**), chunk rows + **pgvector**, ingest job/checkpoint tables, privacy **mapping store**, **query traces**. **Redis** = **KnowledgeGraph** topology (**KnowledgeNode** / **KnowledgeEdge** as specialized MemNode lineage, AgentMem patterns). **Reconstruction:** rebuild Redis graph from tenant Supabase corpora + vectors + checked-in / tenant **KnowledgeGraphSchema** config.

#### Knowledge platform decisions (Phase 1)

| # | Decision | Rationale |
|---|----------|-----------|
| **1** | **Chunking:** **fixed** strategy in production for Phase 1; **`ChunkingConfiguration`** per tenant/collection; **stubs** (no-op or flag-gated) for **late** and **LLM-based** chunkers | Ships predictable cost/latency; defers semantic chunking quality work without blocking schema or UI |
| **2** | **Extract:** single **quick-extract** path → **markdown**; **classifier → `documentClass` → `ExtractionProfile`** per class; **markdown default** for all classes in P1 | One loader path through Gemini Files API; class-specific profiles unlock later multi-format without P1 parser sprawl |
| **3** | **Privacy:** **regex** masking in P1; **persistent mapping store** (Supabase) for sensitive corpora; **DE-Id** at ingest + **Re-Id** at query; LLM may **propose** placeholder names and mapping rows (human/policy gate as needed) | Regex is fast and auditable; mapping store enables consistent Re-Id for regulated tenants |
| **4** | **Masking packs:** **platform default** rule pack + **tenant override** (merge/override semantics documented) | Consistent baseline across tenants; enterprise can tighten without forking ingestion code |
| **5** | **Crawl modes (three):** **Basic** — depth-first, **cap 25 pages**; **Sitemap** — URLs from sitemap, **cap 500 pages**; **Full site** — complete crawl (policy/rate limits still apply) | Covers marketing sites (basic), large sites (sitemap), and full mirror without three separate products |
| **6** | **KaaS:** thin **wrapper** on **hybrid knowledge + text** retrieval (**G4**); **same auth** as graph/query plane | One operator-facing API; avoids duplicate retrieval stacks |
| **7** | **VPC boundary:** all **files** and **Gemini** calls stay **inside tenant VPC** (Vertex in VPC / private endpoints per deployment ADR) | Compliance for data residency; no public-internet blob egress for ingest |
| **8** | **Ingest job graph:** **stable idempotency keys**; parent jobs **fan out** children **in parallel** (e.g. `ingest.site.crawl` → N × `ingest.page`); **each file** = **independent** ingest job per tenant; named WM definitions for ingest + **post-ingest** | Replay-safe orchestration; crawl throughput; clear ownership per artifact |
| **9** | **Tag rules** configurable **per `documentClass`**; **NER/RE**, **regions**, **link inference** in **Phase 1** (schema-driven) | Graph richness for agents without waiting for Phase 2 enrichment marketplace |
| **10** | **Supabase** for documents/vectors; **Redis** for graph; **reconstruct** graph from Supabase + config | Durable corpus + fast activation path; disaster recovery and schema migrations without losing source of truth |
| **11** | **`KnowledgeGraphSchema`** in **checked-in files** (e.g. `packages/lib/src/gentic/kg/`, CMS mirrors) like **`mem-graph.schema.ts`** | Git-reviewed ontology; same rollout pattern as AgentMem |
| **12** | **NER + relationship extraction** in P1; toggles and predicates in **schema** | Explicit graph edges for retrieval triggers; avoids hard-coded extractors per tenant |
| **13** | **K-nearest regions:** **hybrid** (vector + graph), **configurable**; **standard predicate catalog** in P1; **HITL** for low-confidence extractions → **Phase 2**; **multimodal** (audio/video) → **Phase 2/3** | Hybrid matches B4.2; defers operator review and AV pipelines |
| **14** | **Classifier:** light **low-latency LLM** and/or **rules**; **one platform default profile** + **tenant overrides** | Fast routing without per-tenant classifier training |
| **15** | **AuthZ:** reuse **existing tenant RBAC** shapes (collections, roles) at **query** and **admin** paths | No parallel permission model |
| **16** | **Query traces** persisted in **Supabase** (`KnowledgeQueryPlan` / trace tables) | Explainability and debugging without bloating Redis |

**Phase 1 pinned engineering decisions**

| Topic | Decision |
|-------|----------|
| **Service boundary** | **`apps/knowledge-source`** — ingestion, job API, graph projection hooks, **KaaS** facade (**not** a separate ingestion app in P1). |
| **Blob storage** | **Supabase Storage** for all **`contentRef`** blobs; **VPC** deployment keeps buckets/endpoints inside boundary (**#7**). |
| **Vectors** | **pgvector** in **Supabase Postgres**; chunk embeddings + hybrid retrieval slice. |
| **Graph store** | **Redis KnowledgeGraph** (AgentMem / MemGraph patterns); **not** primary durable store for topology (**#10**). |
| **Schemas** | **`KnowledgeGraphSchema`** + **`DEFAULT_KG_GRAPH_SCHEMA`** (name TBD) in **`packages/lib`** + CMS; versioned rollout (**#11**). |
| **Workflow gate (row 4)** | WM fan-out (**I3**, **I4b**, **I8–I9**, post-ingest **K1–K5**) **after** row **4**. **I0**, **I1–I2**, **I4** (DDL/repo), **I5–I7**, **G1–G2** may proceed earlier. **I10** (KaaS publication) depends on **G4** / **G8**. |
| **Vertex / VPC (I0)** | **`@google/genai`** in Vertex mode + ADC + PSC/DNS verified **before** **I5** / **I7** in any environment that touches tenant content | See ingestion spec **Phase 1 — VPC**; blocks extract + embed |
| **I8 vs G2** | **G2** Redis graph store + **projection** API should exist **before** production **I8**; **fixtures** OK for **I7** vector-only tests. |
| **KaaS** | Wrapper on **G4** + **G6** auth; manifest/freshness from Supabase publication tables (**#6**). |

**Row 5 (AgentMem) vs knowledge:** Row **5** is **COMPLETE**. **G2** reuses MemGraph **patterns** (Redis keys, link model, sweep hooks) but **separate** Redis namespace / service from conversation memory. **Hybrid retrieval** may **fuse** memory + knowledge at query time (B3.2); ingestion **does not** write AgentMem spaces.

#### Ingest job and WM definition catalog (Phase 1)

Stable **idempotency keys** (examples): `ingest:file:{tenantId}:{contentHash}`, `ingest:page:{tenantId}:{canonicalUrl}`, `ingest:crawl:{tenantId}:{siteRoot}:{crawlMode}`.

| Job / WM definition key | Role | Fan-out |
|-------------------------|------|---------|
| **`knowledge.ingest.file`** | Upload → extract → transform → chunk → index → handoff | One job per file |
| **`knowledge.ingest.page`** | Single URL → same pipeline | One job per page |
| **`knowledge.ingest.site.crawl`** | Crawl orchestrator (mode: basic / sitemap / full) | Spawns **parallel** **`knowledge.ingest.page`** (or internal page stage) per discovered URL |
| **`knowledge.post.tag`** | Tag rules per **`documentClass`** | After **I8** handoff |
| **`knowledge.post.ner_re`** | NER + relationship extraction per schema | Parallel with tag where safe |
| **`knowledge.post.regions`** | Region detection / assignment | After chunks + graph seed |
| **`knowledge.post.link_inference`** | Typed link proposals | After NER/RE |
| **`knowledge.post.quality_gate`** | Per-document gates + publication refresh (K5) | After K1–K4 |
| **`knowledge.graph.project`** | Project Supabase corpus → **Redis** nodes/edges | Idempotent upsert |
| **`knowledge.graph.reconstruct`** | Full rebuild from Supabase + processor replay (G3) | Admin / disaster recovery |

Post-ingest rows map to master row **11**; implement as WM definitions above (not ad-hoc cron).

#### E.1 Knowledge ingestion (Phase 1)

Implementation plan for master row **9**. Handoff: **I8** → **`knowledge.graph.project`** (**G2**); **I9** → **`knowledge.post.*`** (**K1–K5**); **I10** → publication + KaaS facade (**G8**).

Normative VPC / Vertex / `@google/genai` setup: [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) (**Phase 1 — VPC, Vertex AI, and Gemini client requirements**).

**Execution tracker (started):**

| Task | Status | Notes |
|------|--------|-------|
| **I0** | **COMPLETE** | `google-genai-client.ts` + Vertex env validation; embeddings path uses `@google/genai` when `GOOGLE_GENAI_USE_VERTEXAI=true`; unit tests in `google-genai-client.test.ts`. |
| **I1** | **COMPLETE** | Prisma `AskbKnowledgeCollection` + `AskbSourceBinding` (+ enums); migration `20260527100500_add_askb_source_binding_and_collection`; API `POST/GET /api/source-bindings`; crawl caps helper (`BASIC` 25, `SITEMAP` 500). Apply migration SQL when staging DB is ready (diff check skipped). |
| **I2** | **COMPLETE** | `POST /api/ingest/uploads` (multipart); `AskbIngestArtifact` + migration `20260527120000_add_askb_ingest_artifact`; Supabase Storage upload via `blob-storage.ts`; version chain + `supersedesId` on re-upload (same `contentHash`). Bucket: `KNOWLEDGE_INGEST_STORAGE_BUCKET` (default `knowledge-ingest`). |
| **I4** | **COMPLETE** | `AskbIngestJob` + migration `20260527121500_add_askb_ingest_job`; `POST/GET /api/ingest/jobs`, `GET/PATCH /api/ingest/jobs/[jobId]`; idempotent create via `ingest:file:{tenantId}:{contentHash}`; upload path auto-creates `INGEST_FILE` job row. |
| **I5** | **COMPLETE** | Classifier + quick-extract → markdown; `POST /api/ingest/extract`; `AskbIngestExtraction`; Gemini Files API per skill. |
| **I6** | **COMPLETE** | Regex + optional LLM-assist de-id; mapping store; transform/reidentify/policy APIs; env `KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST`. |
| **I7** | **COMPLETE** | Fixed-token chunking + embeddings; `POST /api/ingest/load`; `AskbIngestChunk` (pgvector `embedding[]`). |
| **I8** | **COMPLETE** | Graph handoff; `POST /api/ingest/handoff`; `AskbSourceDocument` + `AskbSourceChunk`; WM enqueue for `knowledge.graph.project` + `knowledge.post.*`. |

##### E.1.1 Ordering review

The **ETL spine** (**I5 → I6 → I7 → I8**) matches the design spec and is correct: classify/extract, then privacy transform, then chunk/embed, then graph handoff.

**Adjustments applied in this plan:**

| Topic | Assessment | Action |
|-------|------------|--------|
| **Foundation before Extract** | **I5** and **I7** call Gemini; VPC/Vertex client was implied by decision **#7** but not a task | Add **I0** (VPC + `@google/genai` Vertex mode) as a **hard prerequisite** for **I5** and **I7** |
| **Crawl vs job store** | **I3** listed only **I1** + WM; crawl fan-out needs durable parent/child job rows | **I3** now depends on **I4** (DDL/API) in addition to **I1** and row **4** |
| **Job store vs WM** | **I4** job **rows** and APIs can land before full WM fan-out; WM is required for **parallel crawl** and **I8** enqueue | Split: **I4a** (store) may start after **I2**; **I4b** (WM wiring) gated on row **4** — see start table **Wave 2–3** |
| **Graph parallel track** | **G1** / **G2** can proceed with early ingestion (**I1–I2**, **I7** vector tests with fixtures) | Unchanged; **G2** (or fixtures) still blocks **production I8** |
| **I10 vs G4** | KaaS publication correctly waits on hybrid retrieval | Unchanged |
| **Prisma DDL** | Source bindings, ingest jobs, mapping store not named explicitly | Folded into **I1** (bindings/collections) + **I4** (job store); start table calls out **I4** DDL in **Wave 1** |

**Safe parallel work once row 4 (WM) is complete:** **I3** (crawl) with **I5–I7** on different job types; **G1** with **I1–I2**; **K1–K5** after **I8** + **G2**.

##### E.1.2 Knowledge ingestion — start sequence and dependencies

Use this table to **start** row **9** implementation. **Wave** = recommended start order; within a wave, tasks may run in parallel when **Depends on** is satisfied.

| Wave | ID | Task | Depends on | Unblocks |
|------|-----|------|------------|----------|
| **0** | **I0** | **VPC + Vertex Gemini client** — `@google/genai` with `GOOGLE_GENAI_USE_VERTEXAI`, ADC, PSC/DNS verification; shared helper in **`packages/lib`** for extract + embed | **2** (cluster/VPC), deployment ADR **#7** | **I5**, **I7** |
| **0** | **G1** | **COMPLETE** — **`packages/lib/src/gentic/kg/`** schema (tag rules, NER, regions, link policy) | **4**, **5** | **G2**, **I9**, **K1–K5** |
| **1** | **I1** | Sources, collections, crawl config (+ Prisma **`SourceBinding`** / collection tables) | **2**, **3** | **I2**, **I3** |
| **1** | **I4** | Ingest job store (**DDL + repository**; status, parent/child, correlation id) | **I2** (minimal: job row without blob optional for DDL-only) | **I3**, **I5** |
| **2** | **I2** | Upload + blob durability (Supabase Storage, VPC) | **I1**, **2** | **I4** (full paths), **I5** |
| **2** | **G2** | **COMPLETE (P1)** — Redis + in-memory **`KnowledgeGraphRepository`**; projection via **`POST /api/ingest/process`** | **G1**, **5** | **I8** (production), **K*** |
| **3** | **I4b** | **COMPLETE (P1)** — WM defs + register API + agent-runtime step runner + job workflow hooks | **I4**, **4** (**W3**, **W7**, **W9** for crawl fan-out) | **I3**, **I8** |
| **3** | **I3** | **COMPLETE (P1)** — Crawl worker + page discovery (BASIC / SITEMAP / FULL_SITE), checkpoints, parallel page fan-out | **I1**, **I4**, **I4b** | End-to-end URL ingest |
| **3** | **I5** | Classifier + quick-extract → markdown | **I2**, **I4**, **I0** | **I6** |
| **4** | **I6** | Transform — regex privacy + mapping store | **I5** | **I7** |
| **4** | **I7** | Load — fixed chunking + **pgvector** embeddings | **I6**, **I0** | **I8** |
| **5** | **I8** | Graph handoff (Supabase corpus rows) + WM enqueue **`knowledge.graph.project`** / **`knowledge.post.*`** | **I7**, **I4b**, **G2** (or fixtures) | **I9**, **K1–K5**, **G3** |
| **6** | **I9** | **COMPLETE (P1)** — K1–K4 processors + idempotent runs + process API | **I8**, **G1**, **4** | Row **11** enrichment |
| **6** | **I10** | **COMPLETE (P1)** — publication manifest/freshness + KaaS query wrapper + query traces | **I8**, **G4**, **G6**, **3** | Operator-facing freshness |

**Critical path to first grounded chunk in index:** **I0** → **I1** → **I2** → **I4** → **I5** → **I6** → **I7** (single-file upload path; **no** crawl/WM required until **I8**).

**Critical path to crawl at scale:** add **I4b** + **I3** after **I4**; requires row **4** **`parallelMap`** (**W9**).

| # | Status | Task | Outcome | Depends on | Design spec |
|---|--------|------|---------|------------|-------------|
| **I0** | **COMPLETE** | **VPC + Vertex Gemini client (`@google/genai`)** | Shared **`packages/lib`** (or **`knowledge-source`**) client: **`GOOGLE_GENAI_USE_VERTEXAI=true`**, **`GOOGLE_CLOUD_PROJECT`**, **`GOOGLE_CLOUD_LOCATION`**, **ADC** only (no API keys); PSC/DNS runbook check; unit test with mocked SDK | **2**, ADR **#7** | Ingestion spec **Phase 1 — VPC** |
| **I1** | **COMPLETE** | **Sources, collections, crawl config** | **`SourceBinding`**: **file upload** + **website** only; **`tenantId`** + **`knowledgeCollectionId`**; **`CrawlMode`**: `basic` (max **25** pages), `sitemap` (max **500**), `full_site`; cadence / manual refresh; robots + allowlist hooks | 2, 3 | §3, §1.6 |
| **I2** | **COMPLETE** | **Upload + blob durability (VPC)** | **`contentRef`** → **Supabase Storage** inside VPC boundary; versioning, **`supersedes`**, idempotent re-upload | I1, 2 | §3.3, §10 |
| **I3** | **COMPLETE (P1)** | **Crawl worker + page discovery** | **`AskbIngestCrawlCheckpoint`**; Firecrawl + sitemap discovery; robots filter; **`POST /api/ingest/crawl`** + status GET; WM **`discover_pages`** / **`fan_out_pages`**; child **`knowledge.ingest.page`** with **`scrape`** → I5–I8 | I1, **I4**, **I4b** | §3, §10 |
| **I4** | **COMPLETE** | **Ingest job store + orchestration** | **`knowledge_ingest_job`** (name TBD): type, status, parent/child links, correlation IDs, replay; every **file** and **page** is its **own** job row; WM registration in **I4b** (start table) | I2, **4** (WM fan-out only) | §3.2, §4, §10 |
| **I5** | **COMPLETE** | **Classifier + extraction profiles** | Rules classifier → **`documentClass`**; **`POST /api/ingest/extract`**; Gemini **Files API** quick-extract + inline text path; **`AskbIngestExtraction`**; loader registry stub | I2, I4, **I0** | §4.1, §5, §11; VPC **Phase 1** |
| **I6** | **COMPLETE** | **Transform — privacy lane** | Regex pack + mapping store + re-id API; tenant policy overrides; LLM-assist mapping hook (`deid-llm-assist`, policy + env gated, fail-safe) | I5 | §4.2, §8 |
| **I7** | **COMPLETE** | **Load — chunking + embeddings** | Fixed-token chunker (`fixed-token-chunker`); `POST /api/ingest/load`; `AskbIngestChunk` with parent transform/artifact linkage + Vertex/Google embeddings via `embeddings.ts`; structure-aware / late / LLM chunking deferred | I6, **I0** | §4.3, §6, §11; VPC **Phase 1** |
| **I8** | **COMPLETE** | **Graph handoff + enqueue node workflows** | `AskbSourceDocument` / `AskbSourceChunk` corpus upsert; `POST /api/ingest/handoff`; WM enqueue (`knowledge.graph.project`, `knowledge.post.*`); Redis projection still via **G2** workers | I7, **4**, **G2 or fixtures** | §4.3, §7; ingestion spec §1.2 handoff |
| **I9** | **COMPLETE** | **Post-ingest processors (K1–K4):** `packages/lib/src/gentic/kg/` + `POST /api/ingest/process` (and `/process/:processorKey`); **`AskbIngestProcessorRun`** idempotency; graph-project / tag / ner-re / regions / link-inference → Redis **`knowledge:v1`** keys; WM workers call HTTP when **I4b** defs land | I8, **4**, G1 | §7 |
| **I10** | **COMPLETE (P1)** | **Publication:** `AskbKnowledgePublication` (manifestJson, freshness lag, degraded-read flags) + `/api/kaas/publication`. **KaaS (P1):** `/api/kaas/query` thin retrieval wrapper over source-chunk embeddings with per-query `AskbKnowledgeQueryTrace` observability. Hybrid activation/authz hardening remains in G4/G6/G8. | I8, **G4**, G6, 3 | §9, §10 |

**Phase 1 exclusions:** external **CDC**, Drive/Box/SQL connectors, native parsers as default, **audio/video** ingest, **HITL** extraction review, **multimodal** graph extractors — extension points only (**#13**).

#### E.3 Site crawl & workflow dispatch runtime hardening {#e3-site-crawl-workflow-runtime-hardening}

Post–Phase 1 **production soak** on GKE Autopilot (`gentic-cluster`): parallel **SITEMAP** crawls and **`crawl-benchmark.sh`** runs exposed gaps between **WM instance lifecycle**, **knowledge-source ingest job state**, **Redis dispatch PEL/lag**, and **worker autoscaling**. Core ingest path (**I3–I8**) remains **COMPLETE**; this table tracks **reliability and operability** hardening (e.g. crawl stuck at **15/17** with WM **COMPLETED** but KS stage **`loaded`** without **`handoff`**).

**Status legend:** **Complete** — shipped and verified in non-prod · **In progress** — partial · **Not started** — identified, not implemented

| # | Status | Task | Outcome | Depends on | Notes / implementation target |
|---|--------|------|---------|------------|-------------------------------|
| **CR1** | **Complete** | **KEDA queue-depth autoscaling (`agent-runtime`)** | Worker scales on **NATS JetStream lag** (`lagThreshold: 1`, +**10** pods/**60s**); bridge on Redis **consumer-group lag** (not PEL); NATS monitoring **:8222** + `account: "$G"` | **A**, **W6** | `apps/agent-runtime/k8s/autopilot/keda-scaledobjects.yaml`; [agent-runtime README](../../../agent-runtime/README.md) |
| **CR2** | **Not started** | **Hollow WM completion guard (`INGEST_PAGE`)** | Do not treat page jobs as materially complete at stage **`loaded`**; require **`handed_off`** (or successful **`reconcileIngestHandoffForJob`**) before **`COMPLETED`** and **`recordCrawlPageJobCompletion`** | **I3**, **I8**, **W7** | Tighten **`isIngestPipelineMateriallyComplete`** in `ingest-wm-orchestration.ts` (today: **`ingestChunkCount > 0`** suffices) |
| **CR3** | **Not started** | **Ingest status poll → WM sync** | **`GET /api/ingest/status`** syncs linked WM instance (or detects hollow completion) so crawl polls progress without manual **`GET /api/ingest/jobs/:id/workflow`** | **I3**, **I4**, **CR2** | `ingest-status` route; **`crawl-benchmark.sh`** / **P1X-3** job status |
| **CR4** | **Not started** | **Auto handoff reconcile on hollow completion** | When WM is **`COMPLETED`** but KS stage is **`loaded`** and corpus/handoff incomplete, auto-run **`reconcileIngestHandoffForJob`** (+ post-ingest WM enqueue) | **CR2**, **I8** | Pattern from **`POST /api/ingest/jobs/:id/workflow`** handoff reconcile block |
| **CR5** | **Not started** | **Crawl checkpoint idempotency** | **`recordCrawlPageJobCompletion`** atomically updates **`discoveredUrls[].status`** + **`pagesCompleted`**; no child **`COMPLETED`** / **`handed_off`** with parent URL still **`queued`** | **I3** | `crawl-progress.ts`; integration test for **17-page** fan-out |
| **CR6** | **Not started** | **Redis dispatch PEL orphan reclaim (bridge)** | Reclaim idle **XPENDING** on retired bridge consumer names after KEDA pod churn (**`XAUTOCLAIM`** or periodic sweep on **`askable-wm-dispatch-agent-runtime`**) | **W2**, **CR1** | `wm-dispatch-bridge.ts`; PEL can stay **>0** while **lag=0** (not a live backlog) |
| **CR7** | **Not started** | **Bridge ingress scale ceiling** | Tune bridge **`maxReplicaCount`** / **`lagCount`** so **17+** page dispatches reach NATS within soak SLO (**~60s**); avoid worker scale without Redis→NATS ingress | **CR1**, **W6** | Bridge max **3** may bottleneck burst; **`dev:queues:status`** bridge **lag** |
| **CR8** | **Not started** | **WM: terminal COMPLETED only after last sequential step** | **`knowledge.ingest.page`** instance must not reach **`COMPLETED`** until **`handoff`** **STEP_COMPLETED** is durably recorded (investigate completion after **`load`** only) | **W7**, **I4b** | WM orchestrator / dispatch enqueue after **`load`**; reproduce via parallel crawl soak |
| **CR9** | **Not started** | **Crawl / queue observability runbook** | Document **PEL vs lag**, **NATS pending**, hollow **`loaded`**, manual recovery (**workflow sync**, handoff reconcile); link **`runtime-queue-status.mjs`** + benchmark script | **CR1–CR8** | `agent-runtime/README.md`; optional **`knowledge-source`** ops section |
| **CR10** | **Not started** | **Product status: crawl vs post-ingest enrichment** | Tenant knowledge UI / APIs distinguish **crawl complete** (**handoff**, **`pagesCompleted`**) from async **`knowledge.post.*`** / **`knowledge.graph.project`** (not gating crawl poll) | **P1X-3**, **I9** | Crawl benchmark **`effectiveStatus`** can reach **COMPLETED** before KG steps finish |

**Recommended order:** **CR8** (root cause) → **CR2** / **CR4** (KS guards) → **CR3** / **CR5** (poll UX) → **CR6** / **CR7** (Redis hygiene + ingress) → **CR9** / **CR10** (ops + product clarity).

#### E.2 Knowledge graph (Phase 1)

Implementation plan for master row **10** + post-ingest (**row 11**). **KaaS** = **G8**.

| # | Task | Outcome | Depends on | Design spec |
|---|------|---------|------------|-------------|
| **G1** | **COMPLETE (P1)** | **`@repo/lib/gentic/kg`**: node/edge zod schemas, **`DEFAULT_KNOWLEDGE_GRAPH_SCHEMA`**, tag rules per **`documentClass`**, NER/regions/link policies; CMS overrides deferred | 4, 5 | §5–§6; mirror **`mem-graph.schema.ts`** |
| **G2** | **COMPLETE (P1)** | **`createRedisKnowledgeGraphRepository`** / in-memory repo; stable ids; projection via I9 **`graph-project`** processor; sweep/HNSW deferred | 5, G1 | B3.2 |
| **G3** | **COMPLETE (P1)** | **`knowledge.graph.reconstruct`** (clear / rebuild / verify WM steps); `getTenantGraphStats` + `verifyReconstructedGraph`; tenant schema overrides via env JSON; `POST /api/ingest/graph/reconstruct` | G2, I8 | §10 durability |
| **G4** | **COMPLETE (P1)** | **`runHybridKnowledgeRetrieval`** in `@repo/lib/gentic/kg`; pgvector seeds + graph BFS + nearest regions; KaaS query `retrievalMode: hybrid` + activation profile overrides | G2, G1, I7 | B4.2, §9 |
| **G5** | **COMPLETE (P1)** | Rules classifier (`classifyKnowledgeQuery`); profile merge chain (default → role → classification → hints); `buildKnowledgeQueryPlan`; KaaS trace fields | G1, G4 | §9.1 |
| **G6** | **COMPLETE (P1)** | `AskbUserRole` scope; collection + document-class filters at query + post-filter; `authzJson` denials; 403 on hard deny | 3, G2 | B4 |
| **G7** | **COMPLETE (P1)** | `planJson` on `AskbKnowledgeQueryTrace` with classification, profile chain, hybrid metrics, chunk attributions | G4, G5 | §9, **#16** |
| **G8** | **COMPLETE (P1)** | `/api/kaas/query` + `/api/kaas/publication`; hybrid retrieval + G5–G7 traces; AuthZ enforced on query | G4, G6, I10 | §9 |
| **G9** | **COMPLETE (P1)** | `kaas-pipeline-smoke.test.ts`: fixture chunks + in-memory graph → hybrid query + `planJson` trace; reconstruct processor replay smoke | G2–G8, I8 | Exit criteria P1 |

**Post-ingest processors (row 11)** — implement via WM; schema contracts in **G1**:

| # | Task | Outcome | Depends on | Notes |
|---|------|---------|------------|--------|
| **K1** | **COMPLETE (via I9)** | Per-**`documentClass`** tag application; idempotent node/chunk metadata | I8, G1, **4** | **`knowledge.post.tag`** → **`tag`** processor |
| **K2** | **COMPLETE (via I9)** | Heuristic NER; **`mentions`** edges to **`entity`** nodes | K1, G2 | **`knowledge.post.ner_re`** → **`ner-re`** |
| **K3** | **COMPLETE (via I9)** | Per-document **`knowledge_region`** + **`membership_of`** | K2, G2 | **`knowledge.post.regions`** → **`regions`** |
| **K4** | **COMPLETE (via I9)** | Sequential **`next_chunk`** links between source chunks | K2, G1 | **`knowledge.post.link_inference`** → **`link-inference`** |
| **K5** | **COMPLETE (P1)** | **`knowledge.post.quality_gate`** + `quality-gate` processor; collection gates block `publishedAt`; metrics in manifest | K1–K4 | HITL → **Phase 2** |

**Deferred to Phase 2/3 (explicit):** HITL for low-confidence extractions; multimodal (audio/video) ingest and graph extraction; full connector marketplace UI.

#### E.2.1 Knowledge graph implementation status (vs design spec) {#e2-knowledge-graph-implementation-status}

Living matrix mapping [Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md) to the current codebase. Update when implementation status changes.

**Status legend:** **Complete** = wired end-to-end for Phase 1 · **Partial** = schema/UI or P1 shortcut; runtime incomplete · **Pending** = not implemented

**Overall:** Phase 1 path is live — **ingest handoff → WM processors (K0–K5) → Redis graph → hybrid KaaS query**. Largest gaps: community detection, regional digests, knowledge triggers, HNSW/ANN indexes, full derivation ontology, dedicated neighbor/type query APIs, schema sweeps, update/delete lifecycle.

##### §1 — Introduction and scope

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §1.1 | Typed `KnowledgeNode` / `KnowledgeEdge` graph store | **Complete** | Redis-backed repository (`packages/lib/src/gentic/kg/redis-repository.ts`) persists typed nodes and edges with tenant scoping. Mint/upsert helpers are used by all K0–K5 processors. |
| §1.1 | Schema-first derivations, NER, RE configuration | **Partial** | `KnowledgeGraphSchema` in `knowledge-graph-schema.ts` declares derivations, NER, RE, and node-type generation. Runtime executes a subset: only `onDocumentIngest` derivations and LLM/heuristic NER/RE. **Pending:** `onDocumentUpdate`, `onSchemaSweep`, connector-specific overrides, and full ontology enforcement. |
| §1.3 | Region-partitioned GraphRAG topology | **Partial** | Regions exist and nodes carry `regionId`, but assignment is **one region per source document** (P1 shortcut in `regions.ts`), not community-detected clusters. **Pending:** Leiden/Louvain detection, soft membership, and multi-document topic regions. |
| §1.3 | Region aggregates (`community_summary`, `regional_learnings`, `regional_insights`) | **Partial** | `community_summary` nodes are minted on ingest (graph-project derivation + regions processor). **Pending:** `regional_learnings` and `regional_insights` digest nodes sourced from `learnings` / `insight` nodes. |
| §1.4 | Hybrid top-n + graph activation retrieval | **Complete** | `runKaasQuery` → `runHybridKnowledgeRetrieval` combines pgvector chunk seeds with BFS graph expansion (`packages/lib/src/gentic/kg/retrieval/hybrid-retrieval.ts`). Exposed via `/api/kaas/query` and `/api/knowledge-graph/query`. |
| §1.4 | Explainability via query plan and trace artifacts | **Partial** | `KnowledgeQueryPlan` persisted with classification and profile merge chain. **Pending:** full seed/expanded id lists, trigger ids fired, dynamic query ids, and provenance chains in trace. |

##### §2 — Topology and indexes

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §2.1 | `tenantId` mandatory on all knowledge artifacts | **Complete** | All nodes and edges require `tenantId`; Redis keys are tenant-scoped. Enforced in `schema.ts` and repository layer. |
| §2.1 | `knowledgeCollectionId`, `regionId` on nodes | **Complete** | Optional fields on `KnowledgeNode`; set during graph-project and regions processors. Used in retrieval filters and dashboard APIs. |
| §2.1 | Authorization at query time | **Partial** | `resolveKnowledgeQueryAuthz` + `filterChunksByAuthzScope` enforce collection and document-class scope before retrieval. **Pending:** per-region authorization, role-based region allowlists, and agent-specific data-class filtering at node level. |
| §2.2 | Data graph (Redis `KnowledgeNode` / `KnowledgeEdge`) | **Complete** | Durable data plane in Redis (`knowledge:v1` prefix). All WM post-processors read/write through `KnowledgeGraphRepository`. |
| §2.2 | Schema graph (`KnowledgeGraphSchema` owns NER/RE/derivations) | **Partial** | Schema config holds NER, RE, derivations, regions, PII masking. **Pending:** activation profiles and knowledge triggers are in separate modules (`activation-profile.ts`), not part of `KnowledgeGraphSchemaConfig` as spec requires. |
| §2.2 | `KnowledgeActivationPlan` compiled at query time | **Partial** | Profile caps (`triggerDepth`, `maxGraphNodes`, `nearestRegions`) resolved and applied inline in `graph-activation.ts`. **Pending:** explicit `KnowledgeActivationPlan` artifact type persisted per query for audit/replay. |
| §2.3 | Tenant-isolated HNSW / ANN over node embeddings | **Pending** | No HNSW implementation. Seeding uses pgvector rows on `askbSourceChunk` with brute-force cosine over up to `max(100, topK*20)` candidates. **Pending:** tenant-partitioned ANN index over graph node embeddings. |
| §2.3 | Region-scoped ANN indexes | **Pending** | Nearest-region expansion filters chunks by `regionId` but does not use ANN. **Pending:** optional per-region HNSW partitions for latency and precision. |
| §2.3 | Community detection artifacts (Leiden / Louvain / label propagation) | **Pending** | No detection algorithm or async workflow. Region assignment is deterministic per document. **Pending:** batch detection workflow, soft membership scores, and `membership_of` edges with confidence weights. |
| §2.3 | Embeddings on graph nodes used for seeding | **Partial** | Chunk embeddings stored as `content.attributes.memEmbedding` on `source_chunk` nodes in graph-project. Seeding still reads from Postgres `askbSourceChunk.embedding`, not graph index. **Pending:** unified embedding index used for both graph and retrieval seeding. |

##### §3 — KnowledgeNode vs MemNode

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §3 | Logically distinct KG store from MemGraph | **Complete** | Knowledge graph uses separate Redis namespace and lib module from agent-mem. No shared mutation paths. |
| §3 | Source-grounded provenance on knowledge nodes | **Partial** | Nodes carry `source` object with `type`, `refId`, `provenance` steps, plus `sourceDocumentId` / `sourceChunkId`. **Pending:** `spanRefs`, document `version`, checksum, connector id, and extraction span anchors on node payload. |
| §3 | Mem → Knowledge promotion and `knowledge_ref` edges | **Pending** | No promotion workflow, approval mode, or cross-plane `knowledge_ref` edges from MemGraph into organizational knowledge. Spec §3 and §12 require explicit governance path. |

##### §4 — KnowledgeGraphSchema

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §4.1 | Versioned tenant schema config | **Complete** | `knowledgeGraphSchemaConfigSchema` with `version`, tenant overrides via `KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON` (`resolve-schema.ts`). Default schema `kg-p1-2026.05`. |
| §4.1 | Node type ontology catalog with validation | **Partial** | Node types implied by `derivations[].outputNodeType` and `nodeTypeGeneration[]`. **Pending:** validated ontology catalog with per-type content schema, cardinality rules, and rejection of unknown types at mint time. |
| §4.1 | Edge type ontology catalog | **Partial** | Edge types used in practice: `derived_from`, `membership_of`, `mentions`, `next_chunk`, RE predicates. **Pending:** formal edge ontology in schema with cardinality hints and traversal weight defaults. |
| §4.1 | NER configuration (`llm` / `heuristic` / `hybrid`) | **Partial** | `kgNerConfigSchema` declares extractor mode and Gemini model defaults. `ner-re.ts` calls LLM with heuristic fallback. **Pending:** hybrid mode selection logic, per-language config, KB linking strategy, and connector-specific overrides. |
| §4.1 | RE configuration (predicates, confidence, HITL threshold) | **Partial** | Schema defines `allowedPredicates`, `minConfidence`, `humanReviewBelow`. Runtime mints edges with confidence as `weight`. **Pending:** HITL review queue when confidence < `humanReviewBelow`; `extractorModelId` and `ruleId` on edges. |
| §4.1 | Derivation rules with executor/model config | **Partial** | `kgDerivationStepSchema` supports `llm`/`heuristic`/`template`/`workflow` executors with model config. Only `onDocumentIngest` trigger executed in `graph-project.ts`. **Pending:** `onDocumentUpdate`, `onSchemaSweep`, derivation gates, and all spec output node types. |
| §4.1 | Topical tag policy by document class | **Complete** | `tagRules` by `documentClass` applied in `tag.ts` via `resolveTagRulesForDocumentClass`. Document and chunk tags written to graph nodes. |
| §4.1 | Region model (detection, digests, bridge edge types) | **Partial** | `kgRegionPolicySchema` defines per-document region, `community_summary` LLM config, membership edge type. **Pending:** Leiden detection, `regional_learnings`/`regional_insights` materialization, `bridgeEdgeTypes` (`see_also`, `cross_region_dependency`). |
| §4.1 | Activation profiles in schema | **Pending** | Profiles live in `activation-profile.ts` / `DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES`, resolved via `query-profile-resolution.ts`. **Pending:** move into `KnowledgeGraphSchema.activationProfiles` with role overrides as spec §4.1 illustrates. |
| §4.1 | Knowledge triggers in schema | **Pending** | No trigger schema, rule groups, or budget fields (`maxRounds`, `maxDynamicQueries`, `maxExtraNodes`). Spec §10 requires query-time contextual activation rules. |
| §4.1 | Suppression and access policy bindings | **Pending** | Nodes have default `policy` fields (`policy.ts`) but no bindings to policy packs for PII class, retention, geo, or access tier from schema. |
| §4.1 | Tenant schema overrides | **Complete** | `KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON` env merges per-tenant schema fragments at resolve time. |
| §4.1 | PII masking config in schema | **Partial** | `kgPiiMaskingSchema` defines UUID deid/reid strategy and mapping table ref. Ingest transform pipeline implements UUID tokens. **Pending:** KG processors reading and enforcing `piiMasking` config during graph projection. |
| §4.2 | `mintEntityNodes` and entity deduplication | **Partial** | Entities minted in `ner-re.ts` with `stableKnowledgeId(tenant, entity, type:surface)`. **Pending:** explicit `mintEntityNodes` flag, canonical key dedup across chunks, and `linkEntitiesToKnowledgeNodes` as separate schema-controlled step. |

**§4 — Derivation output node types**

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §4 / §6 | `summary` derivation | **Partial** | `derive-summary` in default schema; `graph-project.ts` calls Gemini with JSON `{"summary":"..."}` and falls back to truncated chunk text. **Pending:** structured summary slots, confidence, and re-derive on document update. |
| §4 / §6 | `fact` derivation | **Partial** | `derive-fact` configured and executed on ingest. LLM prompt asks for concise fact summary; fallback is raw text prefix. **Pending:** atomic fact list in `structured` content, per-fact confidence, and citation spans. |
| §4 / §6 | `insight` derivation | **Partial** | `derive-insight` configured; same LLM+fallback path. **Pending:** expert attribution gate (`requires_expert_attribution`), review state, and provenance to author/role. |
| §4 / §6 | `community_summary` derivation | **Partial** | Created by graph-project derivation and regions processor. Regional summary uses LLM when provider is `google`, else heuristic truncation. **Pending:** refresh on membership change and scheduled daily sweep. |
| §4 / §6 | `learnings` derivation | **Pending** | Spec §6 requires distillation of what the system understood from source material. Not in default derivations or processors. Needed as input to `regional_learnings` digests. |
| §4 / §6 | `application` derivation | **Pending** | Playbook/procedure nodes ("how to apply" knowledge). Not configured or implemented. |
| §4 / §6 | `questions_answered` derivation | **Pending** | Explicit Q→A coverage nodes. Not configured or implemented. |
| §4 / §6 | `knowledge_gap` derivation | **Pending** | Gap analysis nodes feeding triggers (§10.4). Not configured or implemented. Prerequisite for gap-driven activation. |

##### §5 — KnowledgeNode / KnowledgeEdge structure

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §5.1 | Canonical `KnowledgeNode` record shape | **Partial** | `schema.ts` implements core fields but uses `tags` instead of spec `topicalTags`; scores are `relevanceBase`/`recency`/`reinforcement`/`suppression`/`quality` instead of `quality`/`freshness`/`usage`. **Pending:** align field names and add missing spec fields. |
| §5.1 | `structured` content slot per node type | **Pending** | `content.structured` not populated. Derived nodes store only `summary` text. **Pending:** typed slots per node type (gap list, Q/A pairs, fact arrays). |
| §5.1 | `embeddingRef` on nodes | **Pending** | Embeddings stored inline in `content.attributes.memEmbedding` on chunks. **Pending:** `embeddingRef` pointer/version into vector index per spec §5.1. |
| §5.2 | Topical tags and region assignment | **Partial** | Document-class tag rules applied at K1. Region assigned per document at K3. **Pending:** `region_hint:*` operator overrides, tag-driven region intersection, and curator rules in schema. |
| §5.3 | `KnowledgeEdge` with full metadata | **Partial** | Edges have `relationType`, `weight`, tenant, endpoints. **Pending:** `edgeType` naming alignment, `confidence`, `createdBy`, `ruleId`, `validFrom`/`validTo`, and `sourceSpanRef` for RE defensibility. |
| §5.3 | Non-topical cross-region bridge edges | **Pending** | Only intra-document edges (`next_chunk`, `derived_from`, `membership_of`, `mentions`). **Pending:** `see_also`, `cross_region_dependency`, `related_practice` bridge types for cross-region navigation. |

##### §6 — Node types (ontology)

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §6 | `source_document`, `source_chunk` | **Complete** | Minted in `graph-project.ts` (K0) with provenance, content hash, and chunk index attributes. Linked via `derived_from` edges. |
| §6 | `entity` | **Complete** | Minted in `ner-re.ts` (K2) from LLM or heuristic extraction. Linked to chunks via `mentions` edges. |
| §6 | `summary`, `fact`, `insight` | **Partial** | Minted as derivation output nodes in graph-project. Content is LLM summary or heuristic fallback text. **Pending:** rich structured content and quality metadata. |
| §6 | `community_summary` | **Partial** | Minted by derivation and regions processor. **Pending:** tie to detection-run version and refresh policy. |
| §6 | `knowledge_region` | **Complete** | One per document in P1 (`regions.ts`). Carries `regionalSummary` in attributes and links chunks via `membership_of`. |
| §6 | `relationship` (metadata node) | **Partial** | Non-spec node type minted in `ner-re.ts` as metadata container for RE batch. **Pending:** align with spec (edges only, or formal `relationship` ontology entry). |
| §6 | `learnings`, `application`, `questions_answered` | **Pending** | Listed in spec §6 baseline ontology. No processor creates these node types today. |
| §6 | `knowledge_gap`, `unanswered_question`, `concept` | **Pending** | Epistemic meta and glossary node types not implemented. Required for gap-driven triggers and terminology linking. |
| §6 | `regional_learnings`, `regional_insights` | **Pending** | Region-scoped digest nodes for agent guidance. Spec §6 requires materialization from member `learnings` / `insight` nodes. Not implemented. |

##### §7 — Knowledge regions

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §7.1 | First-class `KnowledgeRegion` record | **Partial** | Region represented as `knowledge_region` graph node, not separate `KnowledgeRegion` table/record. **Pending:** `label`, `version`, `stats.nodeCount`, `lastDetectionAt`, and `memberRuleRef` per spec §7.1. |
| §7.1 | `summaryNodeId`, `regionalLearningsNodeId`, `regionalInsightsNodeId` | **Partial** | Region node stores `regionalSummaryNodeId` and `regionalSummary` text in attributes. **Pending:** `regionalLearningsNodeId`, `regionalInsightsNodeId`, and pointers on region record. |
| §7.1 | Community detection (Leiden, min cluster size) | **Pending** | Explicit P1 shortcut: `perDocumentRegion: true`. **Pending:** async batch workflow running Leiden/Louvain, `minCommunitySize` enforcement, and multi-document region assignment. |
| §7.1 | `community_summary` refresh on ingest / schedule | **Partial** | Summary generated on each document ingest via LLM/heuristic in regions processor. **Pending:** `on_ingest_or_daily` scheduler, refresh when membership changes, and threshold-based drift detection. |
| §7.1 | `regional_learnings` / `regional_insights` digests | **Pending** | Spec §6–§7 require condensing member `learnings` and `insight` nodes into region-scoped guidance digests. Neither node type nor digest materialization exists. |
| §7.2 | Cross-region non-topical bridge edges | **Pending** | `link-inference.ts` only creates sequential `next_chunk` edges within a document. **Pending:** `see_also`, `dependency`, `related_practice` edges across regions with traversal budget. |
| §7 | Region dashboard and API (`/region/[id]`) | **Partial** | Region page shows `regionalSummary`, top topics, top nodes with snippets (`region/[id]/page.tsx`). API at `/api/knowledge-graph/region/[id]`. **Pending:** fix `nearbyRegions` filter (`nodeType === 'region'` vs runtime `knowledge_region`); paginated member listing with `nodeType` filter. |
| §7 | Node dashboard and API (`/node/[id]`) | **Partial** | Node page shows node id, metadata chips, summary card, derived nodes grid, related nodes (`node/[id]/page.tsx`). **Pending:** re-identified display for PII tokens; full provenance chain UI. |

##### §8 — Knowledge workflows

**§8.1 — On knowledge add**

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8.1 | Hot path: persist source nodes + enqueue workflow | **Complete** | Ingest handoff persists corpus rows; `enqueuePostHandoffWorkflows` starts WM instances. Agent-runtime executes steps via `wm-knowledge-ingest-runner.ts` → `ingest-wm-step-service.ts`. |
| §8.1 | `knowledge.graph.project` (K0) | **Complete** | Projects `source_document`, `source_chunk`, and schema derivations. Registered in WM; processor key `graph_project`. |
| §8.1 | `knowledge.post.tag` (K1) | **Complete** | Applies document-class tag rules to document and chunk nodes. |
| §8.1 | `knowledge.post.ner_re` (K2) | **Partial** | LLM entity/relationship extraction with heuristic fallback; mints `entity` nodes, `mentions` edges, and relationship metadata nodes. **Pending:** HITL queue, KB linking, span refs, and full RE predicate catalog usage. |
| §8.1 | `knowledge.post.regions` (K3) | **Partial** | Assigns one `knowledge_region` per document; sets `regionId` on chunks; mints `community_summary`. **Pending:** community detection, regional digests, and membership confidence edges. |
| §8.1 | `knowledge.post.link_inference` (K4) | **Partial** | Creates sequential `next_chunk` edges between adjacent chunks. **Pending:** semantic link inference, cross-region bridges, and schema-declared bridge edge types. |
| §8.1 | `knowledge.post.quality_gate` (K5) | **Complete** | Evaluates required processors, min chunks, collection non-empty. Blocks KaaS publication when gates fail (`kaas-publication-service.ts`). |
| §8.1 | Schema-bound derivations on ingest | **Partial** | `graph-project.ts` iterates `schema.derivations` where `trigger === onDocumentIngest`. **Pending:** remaining output types, gates, and `onDocumentUpdate` / `onSchemaSweep` triggers. |
| §8.1 | Derivation gates (e.g. `requires_expert_attribution`) | **Pending** | `gate` field exists on `kgDerivationStepSchema` but is not evaluated at runtime. Insight derivations should require expert attribution per spec. |
| §8.1 | Embedding and graph index update | **Partial** | Embeddings created at ingest load (`ingest-load-service.ts`) and copied to chunk node attributes. **Pending:** post-ingest step updating tenant/region HNSW partitions from graph embeddings. |
| §8.1 | Region assignment and aggregate refresh | **Partial** | Per-document region and summary on ingest. **Pending:** post-detection reassignment, aggregate refresh on membership drift, and scheduled summary updates. |
| §8.1 | Audit and lineage per node/edge batch | **Partial** | `askbIngestProcessorRun` records per-processor execution. **Pending:** per-edge batch lineage, extractor model id audit, and immutable provenance chain records per spec §8.1 step 6. |

**§8.2–§8.4 — Lifecycle and sweeps**

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8.2 | On update / supersession (`superseded_by`, incremental re-derive) | **Pending** | No workflow for document version changes. **Pending:** `superseded_by` edges, incremental re-derivation keyed by `source.refId` + version, and aggregate projection bump on content drift. |
| §8.3 | On delete / legal hold / tombstone cascade | **Pending** | No delete or legal-hold workflow. **Pending:** tombstone/hard-delete per retention class, index removal, and schema-defined cascade (delete derived unless curator-pinned). |
| §8.4 | Schema sweeps (`onSchemaSweep`, dry-run, checkpointed) | **Pending** | `onSchemaSweep` trigger defined in schema but no sweep job exists. **Pending:** resumable checkpointed sweep on schema version change with dry-run counts per impact class. |
| §8 | `knowledge.graph.reconstruct` (clear + replay + verify) | **Complete** | `clearTenantGraph` + `reconstructTenantGraph` replay all documents through K0–K5. Verification in `graph-reconstruct-verify.ts`. API at `POST /api/ingest/graph/reconstruct` and WM 3-step workflow. |

**§8 — Ingest orchestration (site crawl)**

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8 | `knowledge.ingest.site.crawl` v2 sequential fan-out | **Complete** | Pinned sequential graph (`KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH`); `fan_out_pages` is coordinator step, not `parallelMap`. WM parent completes after fan-out. |
| §8 | Site crawl WM reconciliation after fan-out | **Complete** | `reconcileSiteCrawlWmAfterFanOut` posts `STEP_COMPLETED` when KS auto-advance reaches `fan_out_complete` but WM is still on `fan_out_pages`. |
| §8 | `knowledge.ingest.page` child workflows | **Complete** | One page ingest WM instance per discovered URL; runs full ingest + post-handoff pipeline per page. |

##### §9 — Retrieval semantics

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §9.1 | Rules-based query classification | **Complete** | `classifyKnowledgeQuery` (`query-classification.ts`) produces intent/domain labels from rules. Consumed by profile resolution. |
| §9.1 | Profile resolution (default → role → classification → hints) | **Complete** | `resolveQueryActivationProfile` merges layers in fixed precedence. Wired in `buildKnowledgeQueryPlan` before seeding. |
| §9.1 | Classification and profile in `KnowledgeQueryTrace` | **Complete** | `queryClassification`, `resolvedProfileId`, `profileMergeChain` persisted in trace via `persistKnowledgeQueryTrace`. |
| §9.1 | LLM / hybrid classifier | **Pending** | Only `classifier: 'rules'` implemented. **Pending:** classifier model or hybrid rules+embedding stack per spec §9.1. |
| §9.1 | Runs after authZ, before seeding | **Complete** | `runKaasQuery` order: authZ → classify → resolve profile → hybrid retrieval. |
| §9.2 | Authorize permitted collections/regions | **Complete** | `resolveKnowledgeQueryAuthz` resolves scope; chunks filtered before and after retrieval. |
| §9.2 | Seed via ANN / HNSW | **Pending** | Seeds from pgvector cosine scan over chunks, not graph ANN. **Pending:** tenant-isolated HNSW over node embeddings with profile-filtered ANN queries. |
| §9.2 | Load region summaries/digests before expansion | **Pending** | Planner does not load `community_summary` or regional digests to bias expansion. **Pending:** step 4 in spec §9.2 planner phases. |
| §9.2 | Graph activation (BFS / DFS within caps) | **Partial** | BFS in `graph-activation.ts` respects `triggerDepth` and `maxFanoutPerHop`. **Pending:** region-bounded expansion, `minHopDistance`/`maxHopDistance` enforcement, and DFS strategy option. |
| §9.2 | Knowledge triggers and gap-driven expansion in planner | **Pending** | No trigger evaluation or gap-node-driven secondary retrieval in planner. Spec §9.2 step 5 and §10. |
| §9.2 | Merge and rank (centrality, freshness, type priors) | **Partial** | Vector score ordering + union with graph-expanded chunks. **Pending:** centrality in region, edge weights, freshness, and node-type priors in fusion ranker. |
| §9.2 | Provenance projection (derived → source pointers) | **Pending** | Results return chunk text and `sourceDocumentId`. **Pending:** for each derived hit, include pointers to `source_chunk` / `source_document` in grounding bundle per explainability policy. |
| §9.2 | Trace persistence (`KnowledgeQueryPlan` + trace) | **Partial** | Plan and hybrid counts persisted. **Pending:** full `expanded ids`, `trigger ids fired`, `dynamic query ids`, and suppression counts in trace. |
| §9.2 | Stable graph node mapping in query results | **Complete** | Query API uses `stableKnowledgeId` + `repo.getNode` instead of limited `listNodesInSpace` scan. Fixes "No graph node mapping" for large graphs. |

**§9.3 — Required query capabilities**

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §9.3 | Hybrid retrieval (`mode: hybrid`) | **Complete** | `POST /api/kaas/query` and `POST /api/knowledge-graph/query` with `retrievalMode: hybrid`. |
| §9.3 | Nearest in region (`knowledge.neighborsInRegion`) | **Pending** | No dedicated API. Spec requires: given `nodeId` + `regionId`, return top M nearest by embedding within same region. Repository has primitives; no route. |
| §9.3 | List region members with pagination and `nodeType` filter | **Partial** | Region GET API lists members by `regionId` (cap ~1200). **Pending:** dedicated paginated endpoint with `nodeType` filter per spec `knowledge.nodesByType` pattern. |
| §9.3 | Nearest across K regions (`knowledge.neighborsInNearestRegions`) | **Partial** | `expandNearestKnowledgeRegions` used inside hybrid path only. **Pending:** standalone API; region ranking needs region centroid/summary embeddings (regions typically lack `memEmbedding`). |
| §9.3 | Type-filtered search with sources (`knowledge.nodesByType`) | **Pending** | `listNodesInSpace` supports `nodeTypes` in repo but no public query API returns matching nodes plus linked source nodes for citation. |

##### §10 — Knowledge activations

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §10.1 | Knowledge triggers (budgeted, schema-declared) | **Pending** | No trigger schema, runtime evaluator, or budget enforcement (`maxRounds`, `maxDynamicQueries`, `maxExtraNodes`). Required for contextual activation beyond static profile caps. |
| §10.2 | Regional activation confined to same `regionId` | **Pending** | Graph BFS expands along any connected edge regardless of `regionId`. **Pending:** intra-region-first expansion strategy per spec §10.2. |
| §10.3 | Cross-region via `nearestRegions` | **Partial** | `nearest-regions.ts` expands into K additional regions during hybrid retrieval. **Pending:** standalone API and bridge-edge-based cross-region path. |
| §10.3 | Cross-region via bridge edges (`see_also`, `dependency`) | **Pending** | Bridge edge types not minted. Cross-region expansion cannot traverse non-topical links. |
| §10.4 | Gap-driven activation from `knowledge_gap` neighbors | **Pending** | No `knowledge_gap` nodes and no planner logic to fetch bridging facts when gaps neighbor high-confidence answers. |

##### §11 — Explainability and artifacts

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §11 | `KnowledgeQueryPlan` persisted | **Partial** | `knowledgeQueryPlanSchema` defined and persisted. **Pending:** full plan artifact matching spec §11 field set. |
| §11 | `queryClassification`, `resolvedProfileId`, `profileMergeChain` in trace | **Complete** | Recorded in plan and returned in KaaS API response per spec §9.1 determinism requirements. |
| §11 | Seed ids, expanded ids, trigger ids fired | **Partial** | Trace includes `hybrid.vectorSeedCount` and `activatedChunkNodeIds`. **Pending:** explicit seed id list, full expanded id list, and trigger/dynamic-query ids. |
| §11 | Provenance chain from derived node to source | **Pending** | No traversal from derived node → `source_chunk` / `source_document` in query response or trace. Required for defensible grounding. |
| §11 | `planId` in query response | **Partial** | `traceId` returned instead of `planId`. **Pending:** align naming and expose plan artifact id for audit replay. |

##### §12 — Tenant management and governance

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §12 | KG dashboard (overview, query, region, node) | **Partial** | Dashboard at `/knowledge-graph` with overview, query, region detail, node detail pages. **Pending:** curator tools, HITL review queue, and schema editor UI. |
| §12 | Publication gating via quality gates | **Complete** | Quality gate processor + `kaas-publication-service` block publication when required processors incomplete or collection empty. |
| §12 | HITL for low-confidence RE (`humanReviewBelow`) | **Pending** | Threshold in schema only. **Pending:** review queue, approval workflow, and blocking publication for unreviewed low-confidence edges. |
| §12 | Mem → Knowledge promotion (approval, audit) | **Pending** | No promotion path from conversational memory into organizational knowledge with tenant approval modes. |
| §12 | Tenant-configurable derivation packs and detection frequency | **Partial** | Schema overrides via env JSON. **Pending:** tenant admin UI for enabled node types, derivation packs, NER models, and region detection schedule. |

##### §13 — Performance and SLO classes

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §13 | Top-n index query without classification (**10 ms** / **≤ 50 ms** large corpora) | **Pending** | Spec §13: HNSW ANN over full authorized corpus. **Current:** `findMany` + in-memory cosine with `take: max(100, topK*20)` — misses chunks and cannot meet 10–50 ms targets. **Pending:** pgvector HNSW index, tenant partitions, bounded `ef`/`M`. |
| §13 | Top-n with classification (**300–500 ms**) | **Partial** | G5 profile resolution runs before seeding. **Pending:** isolated SLO path measurement; classifier latency budget; index-only vs classified dashboards. |
| §13 | Region aggregate consult (**≤ 50 ms**) | **Pending** | No cache layer for `community_summary` / regional digests. Spec §13: Redis fetch + optional digest cache for routing guidance. |
| §13 | Hybrid retrieval at depth 3 (**300–500 ms**); larger bounds sub-second–low second | **Partial** | Hard caps on `triggerDepth`, `maxGraphNodes`, `nearestRegions` enforced. **Pending:** SLO monitoring per path, trigger-round ceilings, load testing at scale against §13 envelopes. |
| §13 | Full community detection / schema sweep (async minutes–hours) | **Pending** | Unchanged async batch expectation. Community detection and schema sweeps not implemented. |
| §13 | Degraded-read semantics surfaced to caller | **Partial** | `degradedRead` and `publicationBlocked` flags in KaaS response when gates fail or graph is stale. **Pending:** explicit "partial graph freshness" messaging with provenance policy enforcement. |

##### §14 — Security, privacy, and compliance

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §14 | AuthZ at query on every node | **Complete** | KaaS authz service resolves and enforces scope before retrieval; post-filter on results. |
| §14 | PII / retention classes on nodes | **Partial** | `policy.piiClass` defaults to `none` on minted nodes. **Pending:** propagate from ingest classification, retention class, and access tier per source document policy. |
| §14 | DeId / ReId with UUID mapping table (ingest transform) | **Complete** | `deid-transform.ts` and `deid-llm-assist.ts` generate UUID-based tokens; mappings persisted in `AskbIngestDeidMapping`; re-id via `ingest-transform-service.ts` and `POST /api/ingest/reidentify`. |
| §14 | KG processors consuming `piiMasking` schema | **Pending** | `kgPiiMaskingSchema` defined but graph processors do not read or enforce it during projection. De-id happens in transform pipeline only. |
| §14 | Re-identification in dashboard display | **Partial** | Node/region pages may show `<PII_LLM_*>` tokens in summaries. **Pending:** re-id pass before display or explicit "masked" indicator with curator-only reveal. |
| §14 | Suppression workflow compatibility | **Pending** | `suppressUntil` exists on policy schema. **Pending:** suppression workflow, query-time suppression counts in trace, and safe default (no leakage). |
| §14 | Export / delete by tenant (beyond graph clear) | **Pending** | `clearTenantGraph` supports reconstruct-only clear. **Pending:** GDPR-style export/delete by tenant and data subject with audit trail. |

##### §16 — Acceptance criteria (design-level)

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §16 | Schema version changes without rewriting every node payload | **Partial** | Nodes carry `schemaVersion` for payload schema. **Pending:** sweep jobs to reproject derivations and indexes on schema bump without rewriting source nodes. |
| §16 | NER/RE fully declared in schema, not hard-coded per connector | **Partial** | Schema-driven with env defaults. **Pending:** per-connector schema overrides and no hard-coded extractor paths in processors. |
| §16 | Hybrid = top-n + activation with depth/breadth limits and trace | **Partial** | Hybrid and trace work. **Pending:** `minHop`/`maxHop` breadth enforcement in graph activation and full trace field set. |
| §16 | Classification → profile after authZ, before seeding, in trace | **Complete** | Deterministic ordering in `runKaasQuery`; trace records classification and profile merge chain. |
| §16 | Neighbors in region, region listing, K-nearest regions, type-filtered search | **Partial** | Hybrid embeds K-region expansion; region API lists members. **Pending:** three of four dedicated APIs from spec §9.3. |
| §16 | Regions as GraphRAG communities with summaries, digests, bridges | **Partial** | Per-doc regions + `community_summary` on ingest. **Pending:** community detection, `regional_learnings`/`regional_insights`, and cross-region bridges. |
| §16 | Knowledge triggers and gap-driven expansion within budgets | **Pending** | Neither triggers nor gap nodes exist. Full spec §10 and §16 criterion unmet. |

##### Tests and verification

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| Tests | Schema, authz, classification, profile unit tests | **Complete** | `packages/lib/src/gentic/kg/*.test.ts` — 9+ unit tests covering schema, authz, classification, profile resolution. |
| Tests | Hybrid retrieval and graph activation unit tests | **Complete** | `retrieval/hybrid-retrieval.test.ts`, `graph-activation` coverage. |
| Tests | Processor unit tests | **Partial** | `graph-project.test.ts`, `ner-re-sanitize.test.ts`. **Pending:** unit tests for regions, link-inference, quality-gate, and LLM derivation paths with mocks. |
| Tests | Integration: schema-driven runtime, pipeline, reconstruct | **Complete** | `knowledge-graph-schema-runtime.integration.test.ts`, `knowledge-graph-pipeline.integration.test.ts`, reconstruct tests. |
| Tests | KaaS smoke and authz tests | **Complete** | `kaas-pipeline-smoke.test.ts`, `kaas-query-authz-service.test.ts`. |
| Tests | WM catalog includes KG workflow keys | **Complete** | `system-workflow-catalog.test.ts` verifies K0–K5 and reconstruct keys registered. |
| Tests | Triggers, neighbor APIs, Leiden, schema sweeps, HNSW | **Pending** | No tests for spec-advanced features because features are not implemented. Add when features land. |

##### Priority backlog (recommended order)

| Priority | Scope | Status | Description |
|----------|-------|--------|-------------|
| P0 | Deploy and validate LLM processors (`graph-project`, `regions`, `ner-re`) in production `knowledge-source` | **Partial** | LLM calls wired locally with Gemini JSON prompts and heuristic fallback. **Pending:** deploy to prod `knowledge-source`, verify on fresh crawl, and confirm `llmApplied` metadata on nodes. |
| P0 | Fix region API `nodeType` mismatch (`region` vs `knowledge_region`) | **Pending** | `region/[id]/route.ts` and `overview/route.ts` filter `nodeType === 'region'` but processors mint `knowledge_region`. Nearby regions list is empty/incorrect until fixed. |
| P1 | Complete derivation ontology (`learnings`, `application`, `questions_answered`, `knowledge_gap`) | **Pending** | Add schema defaults, LLM prompts, and graph-project execution for remaining spec node types. Prerequisite for regional digests and gap triggers. |
| P1 | Regional digests (`regional_learnings`, `regional_insights`) | **Pending** | Materialize region-scoped digest nodes from member `learnings` / `insight` nodes. Wire to region dashboard right column and planner step 4. |
| P1 | Community detection workflow (replace per-document region shortcut) | **Pending** | Async batch workflow (Leiden/Louvain) assigning `regionId` across documents; refresh aggregates on detection run completion. |
| P2 | Dedicated query APIs (§9.3: neighbors in region, K-nearest regions, type-filtered search) | **Pending** | Expose `knowledge.neighborsInRegion`, `knowledge.neighborsInNearestRegions`, `knowledge.nodesByType` as HTTP routes with authZ and trace. |
| P2 | Knowledge triggers and gap-driven activation | **Pending** | Add trigger schema, planner evaluator with budgets, and gap-node-driven secondary retrieval per §10. |
| P2 | HNSW / ANN index over graph node embeddings | **Pending** | Build tenant-partitioned ANN index; optional per-region partitions; wire seeding to graph embeddings instead of pgvector-only path. |
| P3 | Schema sweeps for `onSchemaSweep` / migration replay | **Pending** | Checkpointed resumable sweep on schema version change with dry-run impact counts. Uses `onSchemaSweep` trigger already in schema. |
| P3 | Update / delete / supersession lifecycle workflows | **Pending** | Workflows for document version change (`superseded_by`), tombstone/delete cascade, and legal hold per §8.2–§8.3. |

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
| Combine **knowledge ingestion** with **knowledge graph + workflows**? | **Phase 1:** single app (**`apps/knowledge-source`**) but **separate task tables**: ingest (**I1–I10**) → Supabase corpus + vectors → **Redis projection** (**G2**, **`knowledge.graph.project`**) → post-ingest WM (**K1–K5**). Prefer **G1–G2** before production **I8**; **fixtures** OK for vector-only milestones. |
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
| **Control vs data plane** | Which components emit **small control messages with references** vs move **blobs and large retrieval payloads**; Redis vs object store roles and hard limits | Detailed task table A (**COMPLETE**) | **Control plane:** **under 1 KB** typical, **max 3 KB** per message—triggers, monitoring, status, internal coordination only (references on control path). **Data plane:** **Redis** (AgentMem MemGraph + **KnowledgeGraph** topology); **knowledge blobs:** **Supabase Storage** (VPC); **knowledge vectors + traces + ingest jobs:** **Supabase Postgres** (**pgvector**, query traces). **Agent FS (Phase 1):** **admin/dashboard-only**; reads **Redis config keys** (and metadata) to display. **Status:** **encoded in manifests and app** ([agent-runtime](../../../agent-runtime/README.md)). |
| **Knowledge formats** | Final **supported document types** for Phase 1 and explicit exclusions | [§E](#e-knowledge-ingestion-and-graph-phase-1) | **Quick-extract → markdown** for all **`documentClass`** values in P1; common office/web formats via Gemini Files API. **Exclude audio and video** in P1 (**#13**). |
| **Knowledge graph durability** | Where **KnowledgeNode** / **KnowledgeEdge** live; rebuild story | [§E.2](#e2-knowledge-graph-phase-1) | **Redis** (AgentMem patterns) for hot graph; **Supabase** = source of truth for docs/chunks/vectors; **`knowledge.graph.reconstruct`** rebuilds Redis from corpus + schema (**#10–11**). |
| **Knowledge platform (ingest + graph)** | Chunking, extract, privacy, crawl, KaaS, NER/RE, regions | [§E](#e-knowledge-ingestion-and-graph-phase-1) decisions table | **Locked** — see **Knowledge platform decisions (Phase 1)** (**#1–16**); HITL + multimodal → P2/P3. |
| **K8s + sandbox ADR** | Single approved ADR before cluster work is considered “locked” | Done checklist | Write ADR to **encode GKE + sandbox-for-trial**, ops, and security assumptions; decision direction is set above. |

### Decisions implied by the architecture but not fixed in this plan

| Topic | Decision needed | **Decision (Phase 1)** | Notes |
|-------|-----------------|------------------------|--------|
| **Workflow durability** | Engine and persistence for **durable workflow instances** (replay, idempotency, visibility APIs) | **Custom** durable workflow engine: **Supabase (Postgres)** = authoritative instance + transition log + join/HITL state; **Redis** = async **completion / retry / status** control messages and orchestrator wake-ups; step work on **K8s** pods (**B7**). See [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) **§1.6**, **§2.1**, **§12.3**. | Aligns with B5/B6.3; spike **S2** validates replay after Redis loss. |
| **MemGraph storage shape** | How **graph-mode retrieval** is implemented: application graph on Redis, separate graph or vector layer, or hybrid | **Application-layer graph on Redis**—topology and **graph semantics** specified in **AgentMem / memory-graph design tasks**. | Validate latency vs B3 targets in spike S3. |
| **Vectors and hybrid retrieval** | **Embedding model**, dimensions, and **index serving** for top-n slice; how it combines with **graph depth/breadth** (B4) | **Embeddings:** **`gemini-embedding-2`** (confirm API id in integration). **Vectors:** **pgvector** in **Supabase**. **Graph activation:** **Redis KnowledgeGraph** ([§E.2](#e2-knowledge-graph-phase-1) **G2**, **G4**). **Blobs:** **Supabase Storage** (VPC). Pluggable storage/vector interfaces for later migration. **K-nearest regions:** hybrid, configurable; **standard predicate catalog** in P1. | Hybrid retrieval per B4; spike **S4** covers chunking + activation tuning. |
| **Gemini and residency** | **Vertex AI vs other** Google API surfaces, default **region**, and whether prompts/retrieval payloads may leave approved boundaries | **All customer and agent data** stay in **self-hosted data containers** inside **cloud VPCs** in approved environments; posture must remain **compliance-aligned** (document regions and subprocessors in ADR). | Model API usage must still satisfy this boundary design. |
| **Worker multi-tenancy** | Isolation model for **worker pods** (labels, quotas, namespace-per-tenant, stronger isolation tiers) | **Agent sandboxes** provide isolation semantics. **Agents are instantiated per tenant**; workers **may pool capacity per tenant** where policy allows. | Maps to B7.4 and Part C security. |
| **Workflow definition packaging** | Where **managed definitions** live for Phase 1: repo/markdown, in-product editor, API-only, or mix | Definitions are **Markdown** (or structured YAML) in Phase 1. **Versioning:** **each material change** gets a **new immutable `definitionVersion`** (simple bump—semver, content hash, or integer); no CoW sharing of version ids. **Auth:** WM APIs use **Bearer or JWT** (Phase 1). Normative: [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) **§1.6 D1, D11**. | B5.1 managed, human-readable definitions. |
| **Phase 1 interrupts** | Exact semantics for **cancel**, **pause**, and **compensation** per step class under **bounded orchestration** (B6.1) | **HITL** as **definition step** (`human_approval`, email path, **`awaiting_human`** / **`HITL_RESOLVED`**); operator **pause** / **interrupt** / **resume** (**WM spec §10–§11**). **Higher-order adaptive interruptions** deferred to **Phase 3**. **Compensation** matrix minimal in Phase 1. Bounded step timeouts (**global defaults**). | [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) |
| **Collective memory** | Phase 1 scope for **anonymized collective** paths: full pipeline, read-only stub, or **deferred** | **Supported in Phase 1.** Collective / anonymized memory is **materialized by memory-system workflows**; detailed schema and governance in **AgentMem design phase**. | B3.3; privacy review still required. |
| **Memory → knowledge promotion** | Default tenant mode: **gated approval** vs limited **auto-promotion** with audit | **Approval required** is the **default** for Phase 1. | B3.5, B3.9, B4.3. |
| **PII / masking (ingestion)** | First pipeline stage for **masking or tokenization** (rules, vendor, manual queue) even if minimal | **Regex** rule packs: **platform default** + **tenant override**; **persistent mapping store** (Supabase) for sensitive corpora; **DE-Id** at ingest, **Re-Id** at query; LLM may assist mapping **creation** (policy-gated). | B8.7; [§E](#e-knowledge-ingestion-and-graph-phase-1) **#3–4**, **I6**. |
| **Integrations** | First **CRM, email, calendar (meeting create/cancel), telephony** paths; OAuth vs API keys; secret storage and rotation | [**Design Spec §1.7**](./design-docs/Askable-Integrations-Design-Specification.md): **`packages/integrations`**, **`authType`** column (**`api_key`** in P1), **GCP Secret Manager** (default) + **Supabase Vault** (alternative multi-tenant key store — **§H** **H12**), normalized profile + changelog/audit, worker **`run*`**, metrics **§9.2**, CMS scoping from vendor docs (**§5.1**). **OAuth connect** → Phase 2. | Task [**§H**](#h-integrations) **H1–H13** |
| **Integration secret backend** | Per-environment **GCP SM** vs **Supabase Vault** | **COMPLETE** — **`INTEGRATION_SECRET_BACKEND`** + per-row **`secretBackend`**; **`resolveCredentialsProvider`** | **§H** **H2**, **H3**, **H12**; Plan **§4.3.1** |
| **Crawl and URL ingestion** | Robots compliance, rate limits, retention of fetched web content, and whether **authenticated** crawl is in Phase 1 | **Three modes:** **Basic** (depth crawl, **max 25** pages), **Sitemap** (**max 500** URLs from sitemap), **Full site** (complete crawl, policy limits). Robots-compliant; owner-triggered; **public pages only** in P1. Parent **`knowledge.ingest.site.crawl`** fans out **parallel** page jobs. **Default cadence:** weekly (admin up to daily; higher → Gentic admin). **GenticBot** roadmap TBD. | [§E.1](#e1-knowledge-ingestion-phase-1) **I1**, **I3**; **#5**. |

### Time-boxed research spikes (suggested)

| Spike | Goal | Suggested output | **Status vs decisions** |
|-------|------|------------------|-------------------------|
| **S1 — K8s, sandbox, tenancy** | Choose hosting and **worker isolation** model | ADR covering rows 1–2 and worker tenancy | **Direction set:** GKE, **gVisor** sandboxes, **min 3 nodes**, super/system/worker roles and replica targets (see table A); **Cilium** → Phase 2/3. **Baseline complete:** manifests + network policies + runnable stack in [agent-runtime](../../../agent-runtime/README.md); optional follow-up: formal ADR for HA upgrades and blast-radius narrative. |
| **S2 — Workflow durability** | One **happy path** and one **failure + replay** path on candidate engine | Go/no-go + integration boundaries for Workflow as a Service | **Phase 1 (W18):** opt-in **`WM_REPLAY_INTEGRATION`** suite (**`apps/workflow-manager/src/lib/wm-w18-replay.integration.test.ts`**) covers **`parallelMap`** + **`STEP_COMPLETED`** / **`STEP_FAILED`** **`redisStreamId`** replay and (with **`WORKFLOW_MANAGER_REDIS_URL`**) isolated Redis **XREADGROUP**/**XACK**/**PEL** (**WM spec §15 WM8**). **Deferred:** production soak of live **`completion-consumer/tick`**; CI Redis. |
| **S3 — MemGraph + retrieval** | Prove **keyed read**, **QnA**, and **graph-mode** against chosen store(s) | Measured latencies + gap list vs B3 target classes | **Direction set:** app-layer graph on Redis; spike proves performance and locking. |
| **S4 — RAG for Gemini** | Chunking, metadata schema, one **grounded** answer with **provenance** | Ingestion + retrieval contract for B8/B4 | **Direction set:** **fixed** chunking P1; **`gemini-embedding-2`** + **pgvector**; **Redis** graph activation; spike validates **K-nearest regions** hybrid params. |
| **S5 — Observability and PII** | Correlation IDs across workflow, memory, retrieval, tools; **redaction** defaults | Logging/trace schema that satisfies B1.5 and Part C | **Direction set:** masking rules mandatory; spike defines log/trace redaction vs store masking. |

---

## P1X. Phase 1 exit — product completeness and session runtime {#p1x-phase-1-exit--product-completeness-and-session-runtime}

This section extends the master plan with **demonstrable exit criteria** for Phase 1: a tenant admin can configure agents, knowledge, workflows, and integrations; a **voice or website agent session** receives a **sized initial context** built from **AgentMem**, **regional knowledge summaries**, and the **hierarchical prompt builder**; and runtime agents can **schedule or run workflows** through a dedicated **workflow agent** tool.

**Normative references:**

| Doc | Role in exit |
|-----|----------------|
| [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) | B1 agents, B3 memory, B4 knowledge, B5/B6 workflows + schedulers, B7 runtime |
| [Askable-Agent-Mem-Design-Specification.md](./design-docs/Askable-Agent-Mem-Design-Specification.md) | Session memory query contract, spaces, latency classes |
| [Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md) | Regional summaries, session-init KG consult, §13 SLOs |
| [feature-as-ws-system-prompts-design.md](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) | Hierarchical System/User sections, **§10 Context builder pipeline** |
| Master rows **4**, **8**, **9–12**, **§H** | WM spine, schedulers, ingestion/KaaS, dashboards, integrations platform |

**Status legend:** **Complete** — meets exit criterion as written · **Partial** — backend or stub exists; product/runtime gap remains · **Not started** — no implementation aligned to exit criterion

### P1X master table — remaining Phase 1 exit work

Rows are ordered by **dependency** (runtime substrate first, then retrieval APIs, then dashboard surfaces, then voice wiring). **Exit criterion** maps to the nine product requirements for Phase 1 completion.

| # | Exit criterion | Primary deliverables | Current state | Depends on | Architecture / design anchors |
|---|----------------|---------------------|---------------|------------|-------------------------------|
| **P1X-1** | **Agent & task scheduler** — programmatic and conversational scheduling | Durable **`AskbTaskSchedule`** (or equivalent) + REST; **`schedule_task`** / **`run_scheduled_workflow`** tools; admin schedule list; WM **`wm:scheduler-tick`** fed from DB (not env JSON only) | **Complete** — **`AskbTaskSchedule`** + **`/api/askable/admin/schedules`** + **`/api/internal/schedules/tick`**; voice **`schedule_workflow`** / **`schedule_task`** / **`list_scheduled_tasks`**; **`/askable/schedules`** operator UI; logs API backed by real schedules; **verified** by **`wave3-schedules.integration.test.ts`** + playground e2e | **4**, **3** | B6.4; WM **W19** |
| **P1X-2** | **Askable dashboard — agent creation** | Redesigned **`/askable/admin/agents`** (or tenant dashboard route): **role → industry → category** hierarchy; **Website / Telephony / Both** channel matrix; role-specific + agent-specific UX inputs (persona, values, compliance, tool bindings); persists to **`askbAgent.configuration`** per [system prompts design §3–§5](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) | **Complete** — **`AgentCreateWizard`** + **`cms/agent-taxonomy.ts`**; per-role and per-agent panels with operator **`usageExplanation`** copy only (**no** System/User Section or prompt preview in UI); **`PATCH …/agents/[agentId]`** for config versioning (**P1X-2e**) | **3**, **P1X-6** | B1.1, B1.3; FEAT-0.2-AS-WS-SYSTEM-PROMPTS |
| **P1X-3** | **Knowledge addition page** | Tenant UI: add **website crawl** (Basic/Sitemap/Full), **multi-file upload**, **single URL/page**; live **`AskbIngestJob`** status; **Re-ingest** action (force pipeline even when **`contentHash`** unchanged) wired to **`knowledge-source`** **I3–I8** | **Complete** — **`KnowledgeOperationsPage`** + launch wizard; ingest job grid with **`AskbIngestProcessorRun`** post-ingest column; production soak hardening tracked separately in [§E.3](#e3-site-crawl-workflow-runtime-hardening) | **9**, **4** | B8.1; [§E.1](#e1-knowledge-ingestion-phase-1) |
| **P1X-4** | **Workflow page** | Tenant workflow editor (natural language / Markdown); show **`definitionVersion`** + revision history; **save-time validation** — resolve integration connections + knowledge collections/sources required by compiled steps; surface errors (e.g. *“Find top 10 customers who purchased above 1000”* requires **CRM** connection + customer entity source); display compiled **triggers** from **W22** | **Complete** — **`WorkflowsPage`** compile/register/run; **`validateWorkflowDependencies`** on compile + register; revision history panel; WM instance deep-link; **W22** triggers (**P1X-4f**) deferred | **4**, **13**, **9**, **D1.2-6**, **W22** | B5.1; WM **W5**, **W15**, [§D.1.3](#d13-workflow-triggers-phase-1-exit) |
| **P1X-5** | **Integrations page (optional UX refresh)** | Tile grid per supported integration; click-through to vendor-specific connection + profile fields from **`cms/integration-scoping/*`** and integration spec | **Partial** — functional list/detail at **`/askable/admin/integrations`** ([§H](#h-integrations)); not tile-first per-vendor pages | **13** (optional) | Design Spec §5; **H8**, **H30** |
| **P1X-6** | **Context builder — backend** | **`packages/lib`** (or **`apps/askable`**) **conversation + query context builder**: normalize blocks, **`PromptSizingConfig`**, trim per §10.4; compose **User Section** inputs for WS/Exotel; wire **`buildSystemSection`** / hierarchical prompts (**AS-WS-3-6**, **AS-WS-3-7**) | **Mostly complete** — **`@repo/lib/gentic/user-section`** + **`buildAgentSessionUserSection`** / **`buildVoiceSessionSystemPrompt`** wired to voice proxy, widget-session, playground, Exotel; **`buildConversationContext`** / **`buildQueryContext`** (**P1X-6b**, AS-WS-3-7) still **not started** | **P1X-7**, **P1X-8**, **5**, **10** | FEAT-0.2 §10; B7.2 |
| **P1X-7** | **Knowledge graph — session-init queries** | Two **cacheable** KaaS/query modes: **`initial_prompt_context`** (tenant/agent aggregated **regional summaries** + top region digests, token-budgeted) and **`regional_summary`** (single region consult); Redis digest cache (§13 **≤ 50 ms** target); used only at **session create** | **Mostly complete** — **`/api/kaas/query`** session-init modes + Redis cache + Askable **`fetch-agent-knowledge`**; **`regional_learnings`/`regional_insights`** still **P1X-7d** gap (Wave 4) | **10**, **11** | KG spec §7, §9.2 step 4, §13 |
| **P1X-8** | **AgentMem — session-init query** | Single **`POST /api/mem/session-context`** profile for **`tenantId` + `userId` (+ optional `agentId`)** returning sized blocks for context builder (**profile:preferences**, **conversation:distilled**, **outcomes:history** per AgentMem §2.1) | **Complete** — **`runMemSessionInitQuery`**, agent-mem route, Askable **`mem-session-client`**; voice uses **`buildVoiceSessionSystemPrompt`** (**P1X-8c**); isolation tests partial (**P1X-8d**) | **5**, **P1X-6** | AgentMem §8, §13; B3.6 |
| **P1X-9** | **Workflow agent — runtime tool** | Registry agent (e.g. **`askable.workflow_executor`**) + voice/WS **`run_workflow`** tool: match task to tenant workflow definition, **schedule** (P1X-1) or **start WM instance**; return **instanceId** + status to sales/support agent | **Complete** — **`askable.workflow_executor`** registry agent; voice tools **`start_workflow`**, **`schedule_workflow`**, **`list_tenant_workflows`**, **`get_workflow_status`**, **`list_scheduled_tasks`** when **`enableWorkflowTools`** + **`WORKFLOW_MANAGER_BASE_URL`**; wired in **`voice-proxy.js`**, Exotel, website, and playground **`ws-session`** paths | **4**, **P1X-1**, **P1X-4**, **D1.2-7** | B1.3 system agents; B6.1 |

### P1X detailed task tables

#### P1X-1 — Agent and task scheduler

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-1a** | **Complete** | Prisma **`AskbTaskSchedule`**: `tenantId`, `agentId?`, `userId?`, `workflowDefinitionKey`, `workflowDefinitionVersion?`, `cron` / `runAt`, `timeZone`, `payloadJson`, `idempotencyKeyTemplate`, `status`, `nextRunAt`, `lastRunInstanceId`; optional link to **W22** time trigger registration | **4**, **3**, **W22** | Migration **`20260611120000_add_askb_task_schedule`** |
| **P1X-1b** | **Complete** | **`POST /api/askable/admin/schedules`**, **`GET`**, **`PATCH …/cancel`**, **`POST …/run-now`** — tenant-scoped; starts WM with **`Idempotency-Key`** per **W19** | P1X-1a, **W3** | Same observability path as interactive starts (B6.4) |
| **P1X-1c** | **Complete** | **`POST /api/internal/schedules/tick`** reads **due rows** from DB (CronJob / worker auth) | P1X-1b, **W19** | Dedupe + cancel; timezone-aware **`nextRunAt`** |
| **P1X-1d** | **Complete** | Voice/WS tools **`schedule_workflow`**, **`schedule_task`**, and **`list_scheduled_tasks`** on application agents; persist schedule via **P1X-1b** | P1X-1b, **P1X-6**, **P1X-9** | **`execute-workflow-tool-call.ts`** + **`gemini-workflow-tools.ts`**; wired in **`voice-proxy.js`**, **`website-handler`**, **`exotel-handler`**, playground **`/api/playground/ws-session`** |
| **P1X-1e** | **Complete** | **`/askable/schedules`** operator page + **`/admin/logs`** scheduler section backed by **`AskbTaskSchedule`** + WM instance links | P1X-1b, **P1X-2** | Correlates with **B1.5** activity logs |

#### P1X-2 — Askable dashboard — agent creation page

**Operator UI principle (P1X-2c–d):** The create/edit wizard gathers configuration through role-specific and agent-specific panels. Each field includes plain-language **`usageExplanation`** copy describing how the agent uses the value at runtime. The UI **must not** render System Section, User Section, compiled prompts, or other internal prompt snippets — prompt assembly remains server-side (**P1X-6**).

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-2a** | **Complete** | CMS **`cms/agent-taxonomy.ts`**: authoritative **roles**, **industries**, **categories** (per system prompts design **§3** lists) | — | Also exports **`ROLE_UX_FIELDS`**, **`INDUSTRY_UX_FIELDS`**, channel matrix |
| **P1X-2b** | **Complete** | Create/edit wizard: **Step 1** base role · **Step 2** industry + category · **Step 3** **agent type** (`website` \| `phone` \| `both`) · **Step 4** values/persona/compliance · **Step 5** knowledge collection + create | P1X-2a, **3** | **`AgentCreateWizard`** at **`/askable/agent/create`**; maps to **`AgentPromptContext`** / **`configuration`** |
| **P1X-2c** | **Complete** | **Role-specific UX panels** — dynamic fields from CMS (e.g. real-estate disclosure flags, BFSI KYC hints) stored in **`configuration.roleUx`**; each role has a dedicated panel with **`usageExplanation`** (how the agent uses the setting) | P1X-2b | **`ROLE_PANEL_COPY`** + **`ROLE_UX_FIELDS`**; **no** System Section / prompt preview in operator UI |
| **P1X-2d** | **Complete** | **Agent-specific UX** — tenant brand, languages, handoff, business context in **`configuration.agentUx`** / related keys; operator copy explains how data is used at runtime | P1X-2b, **P1X-6** | **`AGENT_IDENTITY_FIELD_COPY`**; identity + channel **`usageExplanation`**; **no** internal prompt snippets displayed |
| **P1X-2e** | **Complete** | Validation + versioning: immutable **`configurationVersion`** bump on material change; audit **`actorUserId`** | P1X-2b | Create sets **`configurationVersion: 1`**; **`PATCH /api/askable/admin/agents/[agentId]`** bumps version + **`actorUserId`** |

#### P1X-3 — Knowledge addition page

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-3a** | **Complete** | **Add website** form → **`POST /api/ingest/crawl`** on **`knowledge-source`** with **`CrawlMode`** + **`knowledgeCollectionId`** | **I3**, **I1** | **`KnowledgeOperationsPage`** + launch wizard **`AskableDashboardHome`**; crawl mode caps in CMS |
| **P1X-3b** | **Complete** | **Multi-document upload** → **`POST /api/ingest/uploads`** (batch); **single page/URL** → **`knowledge.ingest.page`** job | **I2**, **I4** | Tabs: upload files + single page URL on **`/askable/knowledge`** |
| **P1X-3c** | **Complete** | **Ingestion status** table from **`AskbIngestJob`** + processor runs (**`AskbIngestProcessorRun`**): queued / running / succeeded / failed + last error | **I4**, **I9** | Job grid + **Post-ingest** processor column via **`sourceDocument.ingestProcessorRuns`** |
| **P1X-3d** | **Complete** | **Re-ingest** action: `force=true` bypasses **`contentHash`** idempotency; emits **`supersedes`** / new job row; enqueues **I5–I8** + post-ingest **K1–K5** | **I8**, B8 design re-ingest semantics | Per-row **Re-ingest** → **`/api/askable/admin/knowledge/reingest`** |
| **P1X-3e** | **Not started** | Link to **knowledge-source** graph dashboard for debug (region/node) when job succeeds | **G8**, **§E.2.1** | Optional deep-link |

#### P1X-4 — Workflow page

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-4a** | **Complete** | Tenant **`/askable/workflows`** list + editor (Markdown/text); embed or proxy **`POST /api/v1/definitions/compile`** | **W5**, **W15** | **`WorkflowsPage`**; shows **`definitionKey`**, **`definitionVersion`**, **`policySnapshotHash`** |
| **P1X-4b** | **Complete** | **Revision history** panel: all registered versions for a **`definitionKey`** (immutable versions per **D11**) | **W3** | Per-key version list with status, updated timestamp, policy hash prefix |
| **P1X-4c** | **Complete** | **`validateWorkflowDependencies`** on save: parse compiled steps → required **`opId`** / **`connectionId`** (integrations) + **`knowledgeScope`** / collection ids | **H10**, **G6**, **D1.2-6** | **`packages/lib/gentic/wm/validate-workflow-dependencies.ts`**; wired on compile + register |
| **P1X-4d** | **Complete** | **Knowledge source validation**: steps referencing customer/product docs verify **`AskbKnowledgePublication`** / collection non-empty | **I10**, **K5** | Empty **`allowedCollections`** publication → blocking error |
| **P1X-4e** | **Complete** | Register on successful validation; manual **Run** → **`POST /api/v1/instances`**; timeline deep-link to WM **`/dashboard/instances/[id]`** | **W3**, **W20** | Register blocked on dependency errors; run returns **`dashboardUrl`** |
| **P1X-4f** | **Not started** | Display compiled **`triggers[]`** (time + event **`eventId`**, **`sourceText`**) from **W22**; block save when trigger references unknown event or missing connection category | **W22**, P1X-4c | UI read-only for triggers in P1; authoring stays in text |

#### P1X-5 — Integrations page (optional)

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-5a** | **Partial** | **Tile grid** of **`PHASE1_ADMIN_VENDORS`** with category chips (CRM / Email / Calendar / Phone) | **H8** | Current page is list-first |
| **P1X-5b** | **Not started** | Per-vendor **detail route** **`/askable/admin/integrations/[vendor]`** with spec-driven fields from **`cms/integration-scoping/[vendor].ts`** | **H30** | Optional for exit; functional list UI sufficient for demo |
| **P1X-5c** | **Not started** | Connection test + scoping checklist on detail page before save | **H8** | Validate-on-save already in API |

#### P1X-6 — Context builder (backend)

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-6a** | **Complete** | **`packages/lib/src/gentic/user-section/`**: User Section **build + transform + sizing report** per [User Section Builder design §6–§8](./design-docs/Askable-Context-Builder-Design-Specification.md); **`reportSystemPromptSizing`** on existing prompt builder (5.5k / 1.5k warn-only) | — | Overflow = warning logs; transforms mostly stubs |
| **P1X-6b** | **Not started** | **`buildConversationContext`** + **`buildQueryContext`** pipelines (diagrams **§10.1–10.2**) | P1X-6a | AS-WS-3-7; returns trimmed text blocks + trim metadata; not required for Wave 1 exit |
| **P1X-6c** | **Complete** | **`buildSystemSection`** + **`buildUserSection`** via **`buildVoiceSessionSystemPrompt`** (**AS-WS-3-6**) | P1X-6b, **P1X-2a** | Legacy **`buildFullSystemPrompt`** retained for v1 widget + tests only |
| **P1X-6d** | **Complete** | Session-init orchestrator **`buildAgentSessionUserSection`** + **`buildVoiceSessionSystemPrompt`**: parallel fetch **P1X-7** + **P1X-8** → transform → size | P1X-6b, **P1X-7**, **P1X-8** | Wired into voice/widget/exotel session routes |
| **P1X-6e** | **Complete** | Wire into voice proxy, playground, widget-session, exotel-handler | P1X-6c, P1X-6d | Hierarchical system + sized user section at session create |

#### P1X-7 — Knowledge graph session-init queries

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-7a** | **Complete** | **`queryMode: initial_prompt_context`** on **`/api/kaas/query`**: top **N** **`community_summary`** regions → token cap | **G4**, **G8** | `packages/lib/gentic/kg/session-init-query.ts` + KaaS route |
| **P1X-7b** | **Complete** | **`queryMode: regional_summary`**: **`regionId`** → single region digest bundle | **G4**, K3 regions | Same service; Askable **`fetch-agent-knowledge`** uses **7a** |
| **P1X-7c** | **Complete** | **Redis digest cache** keyed **`kg:session-init:…`** / **`kg:digest:…`** with TTL | P1X-7a, P1X-7b | Stale-while-revalidate deferred; warm path via Redis GET |
| **P1X-7d** | **Partial** | Complete **`regional_learnings`** / **`regional_insights`** materialization (or P1 shortcut: **`community_summary`** only with documented gap) | **K3**, [§E.2.1 P1 backlog](#e2-knowledge-graph-implementation-status) | Full digests preferred for exit demo |
| **P1X-7e** | **Complete** | Unit tests: session-init query bounded payload + **`planJson`**; schema + KaaS service + Askable fetch client | P1X-7a–c, **G6** | AuthZ via existing **`resolveKnowledgeQueryAuthz`** |

#### P1X-8 — AgentMem session-init query

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-8a** | **Complete** | **`POST /api/mem/session-context`**: fixed space list + caps (`profile:preferences`, `conversation:distilled`, `conversation:summary`, `outcomes:history`, `session:short-term`) | **5**, **P1X-2** | `packages/lib/gentic/mem/session-init-query.ts` |
| **P1X-8b** | **Complete** | Map mem nodes → long-term + short-term context builder blocks; no raw `raw_turn` in prompt | P1X-8a, **P1X-6a** | Askable fetch handlers + orchestrator |
| **P1X-8c** | **Complete** | Replace ad hoc **`mergeVoiceSystemPromptWithAgentMemContext`** with **`buildVoiceSessionSystemPrompt`** pipeline | P1X-6d, P1X-8b | Logs **`voice_agent_mem.setup.context_ms`** retained |
| **P1X-8d** | **Partial** | Tests: tenant/user isolation; empty mem → explicit "no data" stubs | P1X-8a | Unit tests in **`session-init-query.test.ts`** |

#### P1X-9 — Workflow agent (runtime)

| Task | Status | Outcome | Depends on | Notes |
|------|--------|---------|------------|--------|
| **P1X-9a** | **Complete** | Registry **`askable.workflow_executor.agent.yaml`**: system prompt + tools **`list_tenant_workflows`**, **`start_workflow`**, **`schedule_workflow`**, **`get_workflow_status`** | **D1.2-4**, **P1X-4** | System agent subcategory B1.3 |
| **P1X-9b** | **Complete** | Tool impl: resolve **`definitionKey`** from natural-language task (fuzzy match against tenant registered defs) | P1X-9a, **W3** | Fail closed if ambiguous |
| **P1X-9c** | **Complete** | **`start_workflow`** → **`POST /api/v1/instances`** with **`task`** payload + correlation to voice **`sessionId`** | **W3**, **H28** | Worker pod execution per **D1.2-7** |
| **P1X-9d** | **Complete** | **`schedule_workflow`** → **P1X-1b** when defer requested | P1X-9c, **P1X-1** | |
| **P1X-9e** | **Complete** | Exposed as **application agent tool** when **`enableWorkflowTools`** + WM configured; wired in **`voice-proxy.js`**, Exotel, website, and playground handlers | P1X-9a–d, **P1X-6** | Primary runtime exit demo; **`npm run test:e2e:wave3`** (**`WAVE3_E2E=1`**) |

### P1X dependency diagram

```mermaid
flowchart TB
  subgraph retrieval [Session-init retrieval]
    KG[P1X-7 KG session queries]
    MEM[P1X-8 AgentMem session query]
  end
  subgraph builder [Context assembly]
    CB[P1X-6 Context builder backend]
  end
  subgraph operator [Tenant dashboard]
    AG[P1X-2 Agent creation]
    KN[P1X-3 Knowledge page]
    WF[P1X-4 Workflow page]
    INT[P1X-5 Integrations tiles optional]
  end
  subgraph runtime [Runtime orchestration]
    SCH[P1X-1 Schedulers]
    WFA[P1X-9 Workflow agent tool]
  end
  KN --> KG
  AG --> CB
  KG --> CB
  MEM --> CB
  WF --> WFA
  SCH --> WFA
  CB --> WFA
  INT --> WF
```

### P1X suggested delivery waves

Product exit is sequenced in **four waves** below. **Ingestion implementation waves** ([§E.1.2](#e12-knowledge-ingestion--start-sequence-and-dependencies)) are a separate spine (I0–I10); Wave 2 operator knowledge UX depends on that spine being **COMPLETE** while [§E.3](#e3-site-crawl-workflow-runtime-hardening) tracks production hardening.

| Wave | Tasks | Exit demo | Wave status | Remaining gaps |
|------|-------|-----------|-------------|----------------|
| **1 — Session context spine** | **P1X-7a–c**, **P1X-8a–b**, **P1X-6a–d** | Voice session starts with sized KG + mem context in User Section | **COMPLETE** | None for exit demo; **`P1X-6b`** (conversation/query context builders) deferred — not in Wave 1 scope |
| **2 — Operator surfaces** | **P1X-2**, **P1X-3**, **P1X-4a–e** | Admin configures agent, ingests site, authors validated workflow | **COMPLETE** | Optional: graph debug deep-link (**P1X-3e**); production soak items in [§E.3](#e3-site-crawl-workflow-runtime-hardening) |
| **3 — Runtime workflow + schedule** | **P1X-1**, **P1X-9**, **P1X-6e**, **P1X-8c** | Support agent tool-call runs or schedules workflow; schedules visible in admin | **COMPLETE** | Deploy: wire super-pod CronJob to **`/api/internal/schedules/tick`**; optional soak on due-schedule tick in prod |
| **4 — Polish (optional)** | **P1X-5**, **P1X-7d** | Tile integrations UX; full regional digests | **NOT STARTED** | List-first integrations; **`community_summary`** shortcut for **P1X-7d** |

#### Wave 1 — Session context spine (COMPLETE)

| Task | Status | Evidence |
|------|--------|----------|
| **P1X-7a–c** | **Complete** | KaaS **`initial_prompt_context`** / **`regional_summary`**; Redis digest cache; **`fetch-agent-knowledge`** |
| **P1X-8a–b** | **Complete** | **`POST /api/mem/session-context`**; mem blocks mapped into User Section builder |
| **P1X-6a** | **Complete** | **`@repo/lib/gentic/user-section`** sizing + transforms |
| **P1X-6c–d** | **Complete** | **`buildAgentSessionUserSection`** parallel fetch; **`buildVoiceSessionSystemPrompt`** |

**Exit demo met:** widget-session, voice proxy, playground, and Exotel paths assemble a sized User Section with KG + AgentMem at session create.

#### Wave 2 — Operator surfaces (COMPLETE)

| Task | Status | Evidence |
|------|--------|----------|
| **P1X-2a–e** | **Complete** | Taxonomy, wizard, per-role/per-agent panels with **`usageExplanation`** only (no prompt preview), config versioning |
| **P1X-3a–b, 3c, 3d** | **Complete** | **`KnowledgeOperationsPage`** + launch wizard; ingest jobs + **Post-ingest** processor column |
| **P1X-4a–e** | **Complete** | **`/askable/workflows`**; **`validateWorkflowDependencies`**; revision history; WM run deep-link |

**Exit demo met:** operator can configure an agent, ingest a site, and author a workflow with integration + knowledge dependency validation before register.

#### Wave 3 — Runtime workflow + schedule (COMPLETE)

| Task | Status | Evidence |
|------|--------|----------|
| **P1X-6e** | **Complete** | **`buildVoiceSessionSystemPrompt`** on voice proxy, widget-session, playground, Exotel |
| **P1X-8c** | **Complete** | Ad hoc **`mergeVoiceSystemPromptWithAgentMemContext`** deprecated |
| **P1X-1a–e** | **Complete** | **`AskbTaskSchedule`**; admin schedules API + **`SchedulesPage`**; internal tick; logs API |
| **P1X-9a–e** | **Complete** | **`execute-workflow-tool-call.ts`** + **`gemini-workflow-tools.ts`**; **`voice-proxy.js`** tool dispatch parity with website/Exotel handlers |

**Tests (Wave 3):**

| Layer | Status | Evidence |
|-------|--------|----------|
| **Unit** | **Complete** | **`task-schedule-service.test.ts`**, **`askable-admin-schedules-route.test.ts`**, **`internal-schedules-tick-route.test.ts`**, **`execute-workflow-tool-call.test.ts`**, **`gemini-workflow-tools.test.ts`**, **`resolve-workflow-definition.test.ts`** |
| **Integration** | **Complete** | **`wave3-schedules.integration.test.ts`** (**`WAVE3_SCHEDULES_INTEGRATION=1`** + **`DATABASE_URL`**) — create/list/cancel schedule + tick due row |
| **E2E** | **Complete** | **`e2e/regression/features/wave3-workflow-schedule-voice.spec.ts`** (**REG-FEAT-WAVE3-001**); opt-in **`WAVE3_E2E=1`** + **`WAVE3_E2E_AGENT_ID`**; real Gemini voice via **`/playground/{agentId}`** → **`schedule_workflow`** → **`AskbTaskSchedule`** row; **`npm run test:e2e:wave3`** |

**Exit demo met:** voice agent can tool-call start or schedule tenant workflows via playground (and widget/Exotel paths); operators see durable schedules with WM deep-links on **`/askable/schedules`**.

#### Wave 4 — Polish (optional, NOT STARTED)

| Task | Status | Notes |
|------|--------|-------|
| **P1X-5** | **Partial** | Functional integrations admin; not tile-first |
| **P1X-7d** | **Partial** | **`community_summary`** only; full regional learnings/insights deferred |

### P1X Phase 1 exit checklist (product)

- [x] **P1X-1** — Schedules durable in DB; cron + conversational **`schedule_workflow`** / **`schedule_task`**; dedupe/cancel verified (unit + integration + playground e2e).
- [x] **P1X-2** — Agent wizard: role/industry/category, website/phone/both, role + agent UX fields persisted; config versioning on edit.
- [x] **P1X-3** — Knowledge page: crawl, multi-upload, single page, job status, force re-ingest, processor-run visibility.
- [x] **P1X-4** — Workflow page: text authoring, revision ids, integration + knowledge validation on save. *(**P1X-4f** W22 triggers deferred.)*
- [ ] **P1X-5** *(optional)* — Integration tiles + per-vendor detail pages.
- [~] **P1X-6** — Context builder backend wired to WS/voice; replaces monolithic prompt string. *(Session-init path **done**; **P1X-6b** conversation/query builders open.)*
- [x] **P1X-7** — **`initial_prompt_context`** + **`regional_summary`** queries cacheable and within token/SLO budget. *(**P1X-7d** full digests optional — Wave 4.)*
- [x] **P1X-8** — AgentMem session-init query aligned to context builder; no ad hoc merge path.
- [x] **P1X-9** — Workflow agent tool: voice agent triggers schedule or WM run; status observable. *(Playground e2e **REG-FEAT-WAVE3-001**.)*

---

## Phase 1 “done” checklist (suggested)

**Platform spine (master rows 1–13):** largely **COMPLETE** in repo as of 2026-06. **Product/runtime exit** is tracked in [§P1X](#p1x-phase-1-exit--product-completeness-and-session-runtime).

- [ ] **Open decisions**: **Decision (Phase 1)** column kept current; each topic has a **linked ADR or design doc** where “finalize in task” remains, or an explicit **deferral to Phase 2+**; research spikes S1–S5 **closed or superseded** with measured outcomes where applicable.
- [ ] ADR: **GKE**, **agent sandboxes (trial)**, **three-node topology**, and **VPC / self-hosted data** posture **published** (references *Decision (Phase 1)* rows).
- [x] Cluster live with super/system/worker separation and documented network/identity controls (**Task A** — see [agent-runtime README](../../../agent-runtime/README.md)).
- [x] Agents and skills manageable by admins; audit trail on definition changes ([§B](#b-agents--creation-and-governance-phase-1-depth--complete)).
- [x] Workflow service (**row 4**): [§D.1](#d1-workflow-engine-and-workflow-as-a-service-phase-1) **W1–W21** + [§D.1.2](#d12-agentic-workflow-compilation-and-registries-phase-1) registries **COMPLETE**; **W22** workflow triggers (time + event) **not started**; tenant workflow UX → **P1X-4**.
- [x] AgentMem / MemGraph meets **Phase 1** spec interfaces end-to-end ([§C](#c-agentmem-and-memgraph-phase-1--complete)). Session-init alignment → **P1X-8** **COMPLETE**.
- [ ] Memory writes enqueue **durable Workflow Manager** post-processing without blocking hot path; **W14** landed; distillation/collective processors on **system** workers — verify end-to-end in prod.
- [ ] Agent FS CRUD works over Redis; dashboard can inspect memory/learnings/knowledge refs ([§G](#g-agent-file-system-and-dashboards)).
- [x] Schedulers trigger workflows with dedupe and cancellation — **W19** helper **COMPLETE**; product schedules + conversational path → **P1X-1** **COMPLETE** (Wave 3).
- [x] **Ingestion (row 9):** **§E.1** **I0–I10** **COMPLETE**; tenant knowledge UI → **P1X-3** **COMPLETE**; ops hardening → [§E.3](#e3-site-crawl-workflow-runtime-hardening).
- [x] **Knowledge graph (row 10):** **§E.2** **G1–G9** **COMPLETE**; session-init queries → **P1X-7** **COMPLETE** (Wave 1).
- [x] **Knowledge post-ingest (row 11):** **K1–K5** **COMPLETE** (via **I9** processors).
- [x] Operator can draft an agent workflow, assign it, run it, and read activity logs — WM app **COMPLETE**; Askable tenant surfaces **COMPLETE** for Wave 2 (**P1X-2**, **P1X-4**); schedules (**P1X-1e**) **COMPLETE** (Wave 3).
- [x] **Integrations (row 13 / §H):** **H1–H34** **COMPLETE**; optional tile UX → **P1X-5**.
- [x] **Context builder + voice session runtime** ([§P1X-6](#p1x-6--context-builder-backend), **P1X-7**, **P1X-8**, **P1X-9**): hierarchical prompts + sized initial context **COMPLETE**; workflow agent tool (**P1X-9**) **COMPLETE** (Wave 3 verified by playground e2e).

---

## References

- [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) — Parts B1, B3, B4, B5, B6 (Phase 1 orchestration), B7 (Phase 1 FS), B8.
- [GKE-Super-System-Worker-Runtime-Options-and-Config.md](./k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md) — GKE options, pricing/latency comparison, chosen Phase 1 topology, draft manifests (super / system / worker).
- [agent-runtime README](../../../agent-runtime/README.md) — deployed Autopilot manifests, secrets, data bridge, KEDA autoscaling, latency test runbook (**Task A implementation**).
- [Askable-Knowledge-Ingestion-Design-Specification.md](./design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) — Phase 1 ingestion ETL, loaders, chunking, privacy (**§E.1**).
- [Askable-Knowledge-Graph-Design-Specification.md](./design-docs/Askable-Knowledge-Graph-Design-Specification.md) — Phase 1 graph schema, Redis topology, hybrid retrieval, KaaS (**§E.2**).
- [§E.2.1 Knowledge graph implementation status](#e2-knowledge-graph-implementation-status) — living spec-vs-code matrix (section, scope, status, description).
- [Askable-Workflow-Manager-Design-Specification.md](./design-docs/Askable-Workflow-Manager-Design-Specification.md) — Workflow Manager (Workflow as a Service), Phase 1 checklist.
- [workflow-manager README](../../../workflow-manager/README.md) — Phase 1 operator app (Markdown definitions, observability stub).
- [Askable-Integrations-Management-Plan.md](./design-docs/Askable-Integrations-Management-Plan.md) — phased integrations management requirements (Task **§H** / row **13**).
- [Askable-Integrations-Design-Specification.md](./design-docs/Askable-Integrations-Design-Specification.md) — Phase 1 **normative** integrations implementation design; **Appendix A–B** (phased requirements + references).
- [feature-as-ws-system-prompts-design.md](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) — hierarchical prompts and **§10 Context builder** (**§P1X-6**).
- [Askable-Context-Builder-Design-Specification.md](./design-docs/Askable-Context-Builder-Design-Specification.md) — **User Section builder** (Tenant+RT 800, KG 2k, Mem 1.2k, User 4k); System/Guardrails sizing report only (5.5k / 1.5k); warn-only overflow (**§P1X-6**).
