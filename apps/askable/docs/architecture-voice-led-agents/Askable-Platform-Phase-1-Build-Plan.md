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
5. **AgentMem** in Redis with **memory interfaces** from the spec; **debug/verification** UI for retrieval modes.
6. **Memory workflows**: post-processing on new memory, bookkeeping, sanity checks (async, non-blocking hot path).
7. **Agent file system** (Phase 1): CRUD-style in-memory layer over the same store (or thin facade), **dashboard** to view memory, learnings, and knowledge pointers.
8. **Agent and task schedulers**: timer and cron-style triggers into the workflow service (same policy/observability path as interactive).
9. **Knowledge ingestion** Phase 1: document formats, URL ingestion, website crawl updates, chunking, RAG indexing **optimized for Gemini** querying.
10. **Knowledge graph** representation: **KnowledgeNode** (as specialized MemNode), links/triggers aligned with B4; **retrieval** tuning (hybrid top-n + graph activation parameters).
11. **Knowledge workflows**: knowledge system agents for doc processing, post-processing, optional merge with step 10 in implementation if shared pipeline fits.
12. **Operator dashboards**: draft/assign **agent workflows**, trigger runs, **workflow** edit/view, **activity** and run monitoring (may share components with agent activity).
13. **Integrations**: agentic tool runners for **CRM**, **email**, **calendar**, **phone** (and other high-value connectors) behind capability tiers (B7 guardrail levels).

---

## Master work table — Phase 1

Rows are in **recommended build order**. **Depends on** lists immediate architectural predecessors (not every soft dependency).

| # | Work stream | Primary deliverables | Depends on | Architecture anchors |
|---|-------------|----------------------|------------|------------------------|
| 1 | **Kubernetes research & options** | Decision record: distro/hosting, deployment model for services, **agent sandbox** isolation (network/identity/resource), config/secrets/GitOps pattern, baseline HA and upgrade story | — | B7 (runtime topology), Part C (security, observability) |
| 2 | **Kubernetes cluster & pod classes** | Running cluster; drafted manifests/Helm (or equivalent) for **super pods** (ingress, orchestrators, schedulers API), **system pods** (privileged/system workflows), **worker pods** (tenant workload); **control plane** vs **data plane** config guidance (payload limits, reference-style messages on control path) | 1 | B7.1, B7.4 |
| 3 | **Agent registry & management** | Create/version agents; attach **skills**; system-admin visibility; structured **activity** and **scheduling** logs (correlation IDs) | 2 (for runtime placement of workers—can stub locally until 2 lands) | B1, B1.5 |
| 4 | **Workflow manager & workflow system agent** | **Workflow as a Service**: register definitions, start instances, list/query status, interrupts where Phase 1 allows; **workflow processor** / system agent for compile/bind/execute envelope; backpressure hooks; durable state evidence | 2, 3 | B5, B5.3–B5.4, B6.1 (Phase 1), B6.3 |
| 5 | **AgentMem (Redis) & retrieval interfaces** | `mem.get` / `mem.query` style APIs; **spaces** (`space-name`, `tenant-id`, `user-id`, `agent-id`); short-term vs long-term regions; **graph-mode** query parameters (depth, strategy); keyed reads and QnA path; **reinforcement** hooks (access counts); tenant isolation | 3, 4 (for async mem workflows enqueue) | B3.1–B3.2, B3.6, B3.1.2 latency classes |
| 6 | **Memory workflows** | On **mem add**, enqueue post-processing: distillation, preference/outcome tags, summaries, sanity checks, optional promotion **gates** toward knowledge (policy-bound) | 4, 5 | B3.5, B3.9, B5.2 (system vs tenant distinction) |
| 7 | **Agent FS + dashboard (Phase 1)** | CRUD abstraction for memory/knowledge artifacts; **in-memory Redis** backing; admin/operator UI: browse namespaces (memory, learnings, knowledge refs), safe edits per policy | 5, 6 | B7.2 Phase 1, B1.4 (learnings visibility) |
| 8 | **Agent scheduler & task scheduler** | Deferred and **cron-style** scheduling; timezone-aware; dedupe/cancel; schedules invoke **workflows** (no guardrail side channel) | 4, 3 | B6.4 |
| 9 | **Knowledge ingestion (Phase 1)** | Upload pipeline + **URL** sources; **supported document formats** list; crawl refresh for websites; extract → chunk → index; **Gemini-oriented** retrieval (chunk sizes, metadata, rerank profile placeholders) | 2 (data-plane storage for blobs), 4 | B8.1, B8.3–B8.4, B8.5 |
| 10 | **Knowledge graph & KnowledgeNode** | Graph-native representation: nodes, typed links, **regions**/**triggers** (B4); **KnowledgeNode** as specialized MemNode; **authorization at query time**; hybrid retrieval (top-n + graph depth/breadth) | 5, 9 | B3.2, B4.1–B4.2 |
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

---

## Detailed task tables by theme

### A. Runtime — Kubernetes

| Task | Outcome | Notes |
|------|---------|--------|
| Compare managed K8s vs self-managed; sandbox options (gVisor, Kata, namespace isolation) | ADR or short decision doc | Include cost, ops burden, compliance |
| Define **super / system / worker** placement, resource profiles, network policies | Draft configs in repo | Prevent lateral escalation across classes (B7.4) |
| Control plane vs data plane | Documented limits: small control messages with **references** to artifacts in data plane stores (B7.1) | Align redis/blob store boundaries |

### B. Agents — creation and governance (Phase 1 depth)

| Task | Outcome | Notes |
|------|---------|--------|
| Agent CRUD + versioning | Stable agent IDs bound to tenant | B1.1 |
| Skills catalog + binding | Skills visible to **system admins**; capability mapping | Distinct from workflows (B5.1) |
| Activity and scheduler logs | Queryable logs with tenant/user/session correlation | B1.5 |

### C. AgentMem and MemGraph (Phase 1)

| Task | Outcome | Notes |
|------|---------|--------|
| Redis data model for spaces, MemNodes, links | Meets isolation + hot read targets (design validation, not vendor claim) | B3.6 |
| Implement retrieval modes | Keyed read, NL QnA, graph traversal with depth/strategy | B3.1.2, B3.1.3 |
| Debug page | Side-by-side retrieval comparisons, scores, activated neighbors | Internal QA surface |
| Reinforcement + suppression hooks | Access counts; monitor can repress nodes | B3.2 |

### D. Workflows

| Task | Outcome | Notes |
|------|---------|--------|
| Workflow definition store + versioning | Managed, diffable definitions (product packaging choice) | B5.1 |
| Instance lifecycle API | Start, status, cancel/interrupt as allowed in Phase 1 | B5.4, B6.1 |
| Workflow system agent | Deterministic compile/bind for policy snapshot | B5.3 |

### E. Knowledge ingestion and graph (Phase 1)

| Task | Outcome | Notes |
|------|---------|--------|
| Format matrix | e.g. PDF, HTML, DOCX, TXT, Markdown (finalize in design) | B8.1 |
| Upload + URL ingestion UI | Job status, errors, replay | B8 |
| Crawl module | Robots-aware, incremental refresh | B8.1 |
| Chunking + embeddings + serving | Optimized for **Gemini** retrieval patterns | B8.4–B8.5 |
| KnowledgeNode + graph builder | Regions, links, triggers; provenance on every node | B3.2, B4 |
| Post-processing workflows | Enrichment, PII stage placeholders per B8.7 | Policy-gated |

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
| Combine **knowledge ingestion** with **knowledge graph + workflows**? | Use **one ingestion pipeline service** with **stages**: extract/load → graph/index → enqueue **knowledge workflows**. Keep **separate work items** for graph schema, retrieval tuning, and system-agent steps so ownership stays clear. |
| **Memory workflows** vs **AgentMem** | Implement **thin write path** first (durable enqueue only), then enrich processors so conversational latency stays within B3 async write expectations. |
| **Dashboards** early or late? | Build **APIs and minimal internal pages** early (debug retrieval, workflow status); **polished operator UX** after core services stabilize. |

---

## Open decisions, research, and ADRs

Track these as **ADRs**, short **decision records**, or time-boxed **research spikes** so implementation is not blocked by implicit choices. The checklist below includes an item to keep this section current until decisions land.

### Already called out elsewhere in this plan

| Area | What to decide or document | Where it appears |
|------|----------------------------|------------------|
| **Kubernetes** | Hosting (managed vs self-managed), **agent sandbox** posture (e.g. gVisor, Kata, namespace-only isolation), deployment and secrets/GitOps, HA and upgrade story | Master table row 1; detailed task table A |
| **Pod topology** | Concrete **super / system / worker** placement, resource profiles, network policies, identity boundaries (no lateral privilege escalation) | Master table row 2; detailed task table A |
| **Control vs data plane** | Which components emit **small control messages with references** vs move **blobs and large retrieval payloads**; Redis vs object store roles and hard limits | Detailed task table A |
| **Knowledge formats** | Final **supported document types** for Phase 1 and explicit exclusions | Detailed task table E |
| **K8s + sandbox ADR** | Single approved ADR before cluster work is considered “locked” | Done checklist |

### Decisions implied by the architecture but not fixed in this plan

| Topic | Decision needed | Notes |
|-------|-----------------|--------|
| **Workflow durability** | Engine and persistence for **durable workflow instances** (replay, idempotency, visibility APIs) | Drives HA, backup, and worker scaling; must align with B5/B6.3. |
| **MemGraph storage shape** | How **graph-mode retrieval** is implemented: application graph on Redis, separate graph or vector layer, or hybrid | Must preserve tenant isolation and B3 retrieval semantics; validate latency experimentally. |
| **Vectors and hybrid retrieval** | **Embedding model**, dimensions, and **index serving** for top-n slice; how it combines with **graph depth/breadth** (B4) | Architecture defers vendor choice; Phase 1 still needs a concrete stack. |
| **Gemini and residency** | **Vertex AI vs other** Google API surfaces, default **region**, and whether prompts/retrieval payloads may leave approved boundaries | Compliance and DPA implications. |
| **Worker multi-tenancy** | Isolation model for **worker pods** (labels, quotas, namespace-per-tenant, stronger isolation tiers) | Maps to B7.4 and Part C security. |
| **Workflow definition packaging** | Where **managed definitions** live for Phase 1: repo/markdown, in-product editor, API-only, or mix | B5.1 allows multiple packaging paths; pick one primary for Phase 1. |
| **Phase 1 interrupts** | Exact semantics for **cancel**, **pause**, and **compensation** per step class under **bounded orchestration** (B6.1) | Prevents ambiguous “interrupt” behavior across services. |
| **Collective memory** | Phase 1 scope for **anonymized collective** paths: full pipeline, read-only stub, or **deferred** | B3.3; ties to privacy review. |
| **Memory → knowledge promotion** | Default tenant mode: **gated approval** vs limited **auto-promotion** with audit | B3.5, B3.9, B4.3. |
| **PII / masking (ingestion)** | First pipeline stage for **masking or tokenization** (rules, vendor, manual queue) even if minimal | B8.7; avoids retrofitting trust boundaries. |
| **Integrations** | First **CRM, email, calendar, telephony** vendors; OAuth vs API keys; secret storage and rotation | B7.3 capability tiers; least privilege by default. |
| **Crawl and URL ingestion** | Robots compliance, rate limits, retention of fetched web content, and whether **authenticated** crawl is in Phase 1 | Legal and abuse prevention. |

### Time-boxed research spikes (suggested)

| Spike | Goal | Suggested output |
|-------|------|------------------|
| **S1 — K8s, sandbox, tenancy** | Choose hosting and **worker isolation** model | ADR covering rows 1–2 and worker tenancy |
| **S2 — Workflow durability** | One **happy path** and one **failure + replay** path on candidate engine | Go/no-go + integration boundaries for Workflow as a Service |
| **S3 — MemGraph + retrieval** | Prove **keyed read**, **QnA**, and **graph-mode** against chosen store(s) | Measured latencies + gap list vs B3 target classes |
| **S4 — RAG for Gemini** | Chunking, metadata schema, one **grounded** answer with **provenance** | Ingestion + retrieval contract for B8/B4 |
| **S5 — Observability and PII** | Correlation IDs across workflow, memory, retrieval, tools; **redaction** defaults | Logging/trace schema that satisfies B1.5 and Part C |

---

## Phase 1 “done” checklist (suggested)

- [ ] **Open decisions**: each row under *Decisions implied by the architecture* is either **resolved with ADR/link** or explicitly **deferred to Phase 2+** with rationale; research spikes S1–S5 closed or superseded.
- [ ] ADR: Kubernetes and sandbox posture approved.
- [ ] Cluster live with super/system/worker separation and documented network/identity controls.
- [ ] Agents and skills manageable by admins; audit trail on definition changes.
- [ ] Workflow service: start/status/monitor; system workflow agent executing bounded steps.
- [ ] AgentMem meets spec interfaces; graph and QnA modes demonstrable on debug page.
- [ ] Memory writes enqueue post-processing workflows without blocking hot path.
- [ ] Agent FS CRUD works over Redis; dashboard can inspect memory/learnings/knowledge refs.
- [ ] Schedulers trigger workflows with dedupe and cancellation.
- [ ] Ingestion supports agreed formats + URLs + crawl; chunks indexed; Gemini retrieval smoke-tested.
- [ ] KnowledgeNodes populated with provenance; hybrid retrieval parameters tenant-configurable.
- [ ] Knowledge system workflows run post-processing on new corpora.
- [ ] Operator can draft an agent workflow, assign it, run it, and read activity logs.
- [ ] At least one integration per major category behind tiered tool execution.

---

## References

- [Askable-Gentic-AI-Platform-Architecture-Spec.md](./Askable-Gentic-AI-Platform-Architecture-Spec.md) — Parts B1, B3, B4, B5, B6 (Phase 1 orchestration), B7 (Phase 1 FS), B8.
- Linked design docs under `./design-docs/` for B1–B9 implementation detail.
