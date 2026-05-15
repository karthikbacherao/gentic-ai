# Askable Workflow Manager — Design Specification

| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | May 13, 2026 |
| **Status** | Draft |
| **Audience** | Architects, principal engineers, platform runtime owners, observability and compliance reviewers |
| **Aligns to** | [`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md) (Part **B5**, **B6**, **B7**); [`B5-Workflow-Architecture-Design.md`](./B5-Workflow-Architecture-Design.md); [`B6-Runtime-Execution-Architecture-Design.md`](./B6-Runtime-Execution-Architecture-Design.md); [`Askable-Agent-Mem-Design-Specification.md`](./Askable-Agent-Mem-Design-Specification.md) (egress integration) |

#### WM1. Workflow Manager design doc

This subsection titles the canonical **Workflow Manager** specification—the **Workflow as a Service** control plane that owns **definition registry**, **compilation** (or bind to precompiled graphs), **durable instance lifecycle**, **step scheduling**, **interrupt messages**, and **tenant-safe APIs**. Headings below are the normative design contract for implementation, testing, and operational review unless superseded by an explicit ADR.

The Workflow Manager **coordinates** execution; it does **not** replace **step executors** (system/worker runtimes under **B7**), **AgentMem** semantics (**B3**), **knowledge graph** query rules (**B4**), or **ingestion** mechanics (**B8**). Those subsystems **invoke** the Manager through stable APIs and receive **scoped envelopes** per architecture **B5.3**.

---

### 1. Introduction and scope

#### 1.1 Purpose

This design specifies the **Workflow Manager** service: durable **workflow instances**, **definition versioning**, **idempotent** start and progression, **bounded orchestration** for Phase 1 (**B6.1**), and **integration contracts** for **memory post-processing**, **knowledge ingestion handoff**, and **operator surfaces**. It implements the **Workflow as a Service** surface described in architecture **B5.4**.

#### 1.2 Relationship to adjacent specifications

| Concern | Owned in |
|---------|----------|
| **Managed definitions**, compilation outputs, step envelope fields, interrupt as durable message | [`B5-Workflow-Architecture-Design.md`](./B5-Workflow-Architecture-Design.md) |
| **Orchestrator phases**, command vs event channels, replay semantics | [`B6-Runtime-Execution-Architecture-Design.md`](./B6-Runtime-Execution-Architecture-Design.md) |
| **Execution substrate**, super/system/worker topology, control vs data plane | Architecture **B7**; [`B7-Agent-Execution-Runtime-Architecture-Design.md`](./B7-Agent-Execution-Runtime-Architecture-Design.md) |
| **Workflow Manager** HTTP/API shapes, persistence layout, operational SLOs | **This document** |

Deep engine state machines and historical engine-only narrative may remain in repository **`WORKFLOW_ENGINE_ARCHITECTURE.md`** (or successor); the Manager **must** expose stable **external contracts** even if the engine implementation is swapped.

#### 1.3 Terminology

| Term | Meaning |
|------|---------|
| **Definition** | Versioned workflow source + metadata (`definitionKey`, `definitionVersion`, tenant or system scope). |
| **Compilation** | Deterministic transform `(definitionVersion, policySnapshot)` → **step graph** with executor bindings (**B5.3**). |
| **Instance** | One execution of a definition with unique `instanceId`, durable status, and append-only **transition log**. |
| **Envelope** | **Execution state envelope** passed to each step: identities, scopes, correlation handles (**B5.3**). |
| **System workflow** | Platform-owned definition class (**B5.2**). |
| **Agent (tenant) workflow** | Tenant-owned playbook (**B5.2**). |

#### 1.4 In scope (Phase 1)

- Definition **register / list / get**; immutable version ids; optional **pre-publish validation** hook.
- **Start instance**, **get status**, **list instances** (tenant-filtered); bounded **input payload** via reference (**B7.1**).
- **Durable transitions**: `pending` → `running` → terminal (`completed` \| `failed` \| `interrupted`); append-only evidence for replay (**B6.3**).
- **Idempotency-Key** on start and on selected step completions; **correlation id** propagation (**B1.5**).
- **Enqueue** to **worker/system** executors on **Kubernetes** (**B7**); **async completion** via **Redis** control messages persisted to **Supabase** before advancing (**§1.6**, **§2.1**, **§12.3**).
- **Phase 1 orchestration**: **trigger** + **monitor** + **status**; **no adaptive replanning** of step intent (**B6.1**).
- **Human-in-the-loop:** **HITL** steps declared in the definition (**§10.1**); operator **pause** / **interrupt** / **resume** per **§11**.

#### 1.5 Out of scope (Phase 1)

- **Phase 2/3** advisory or adaptive orchestration that changes step intent without definition migration (**B6.1**).
- Full **compensation** library and saga choreography (stub hooks allowed; normative behavior Phase 2+ per **B5** phase table).
- Product-specific **Markdown** authoring UI (definitions may still be **Markdown artifacts** stored elsewhere; Manager stores **registered** content handles). **Operator Markdown editing** for Phase 1 may use the **`apps/workflow-manager`** dashboard (filesystem-backed `content/workflows`) until definitions live only in Supabase.
- Choice of specific cloud queue SKU (interface only).

#### 1.6 Phase 1 engineering decisions (normative)

| # | Topic | Decision |
|---|--------|----------|
| **D1** | **AuthN (Phase 1)** | **Either** static **Bearer** token **or** **JWT** for service-to-service calls to the Workflow Manager (not both required on every deployment). |
| **D2** | **Durable execution model** | **Durable workflow model:** all workflow **step work** runs in **Kubernetes pods** per **B7** (super / system / worker). **Orchestrator state** is **persisted**; execution is **async**—step jobs run in workers; **job completion** emits **completion control messages** so the orchestrator advances (or retries / fails) the **next** step. **Each step** **must** implement **retries** and **recovery** semantics declared on the step (bounded backoff, idempotency). |
| **D3** | **Parallelism (Phase 1)** | **Graph-level:** step definitions may remain **sequential** (no arbitrary fork/join graph required in v1). **Within-step:** **parallel fan-out is required** where the definition declares it—for example **crawl** of **N** URLs (e.g. 50 pages) **in parallel** as **sub-jobs** or **worker tasks** with a **join** barrier before the workflow step is marked **completed**. Compiler/runtime **must** support this **map-reduce** style pattern for at least one step class in Phase 1. |
| **D4** | **Human-in-the-loop (HITL)** | **First-class in the workflow definition:** a step may be typed as **human approval** (e.g. agent sends **email**, human approves/rejects); instance enters a **waiting** sub-state until **resume** (or timeout branch) per definition. Same durability and trace obligations as automated steps (**B5.1**). |
| **D5** | **Completion reporting** | **Job completion** is reported via **async control messages** (not only synchronous HTTP return). Messages **must** be **persisted** in the **durable store** (with Redis used for fast enqueue/dequeue—see **D7**) so the orchestrator can **replay** and advance **exactly-once** at the workflow boundary given idempotent step handlers. |
| **D6** | **Retention / policy defaults** | **Global defaults** for Phase 1 (instance and trace retention, default retry ceilings); per-tenant overrides deferred unless trivial to add. |
| **D7** | **Persistence split (Phase 1)** | **Supabase (Postgres)** = **durable source of truth**: definitions, instances, append-only **transition / completion** events, checkpoints, HITL wait markers. **Redis** = **control-plane messaging**: completion notifications, retry scheduling signals, ephemeral status fan-out, orchestrator work queue—**must not** be the only copy of state required for recovery after Redis loss. |
| **D8** | **Spike S2 alignment** | Same as **D7**: close **replay** tests against **Supabase**-backed history + **Redis**-driven completion path. |
| **D9** | **Definition keys and ownership** | Every **`definitionKey`** (and version) **must** be **registered** with the Workflow Manager. The **owning component** registers its keys at deploy or startup; **implementation** of that workflow’s **step handlers** lives in the **owning component’s** codebase (e.g. **`packages/lib/...`** for **AgentMem**-owned workflows, registered into WM—not anonymous ad hoc keys from callers). |
| **D10** | **Policy snapshot (compile/bind)** | **Minimal for Phase 1:** empty or **hash-of-empty** default **`policySnapshot`** unless a component supplies a real snapshot; no elaborate policy merge engine required in Phase 1. |
| **D11** | **Definition versioning** | **Simple:** **every material change** to a workflow definition receives a **new immutable `definitionVersion`** (monotonic semver, content hash, or integer bump—product choice). **No** copy-on-write minor-edit sharing of version ids in Phase 1. |

---

### 2. Platform position and trust boundaries

```text
                    ┌─────────────────────────────────────────┐
                    │           CONTROL PLANE                  │
  Operators /       │  Workflow Manager API                    │
  Admin UIs ───────►│  (definitions, instances, interrupts)   │
                    └───────────────┬─────────────────────────┘
                                    │ references only
                                    ▼
                    ┌─────────────────────────────────────────┐
                    │           DATA PLANE                     │
                    │  Instance store (Supabase) · transition log   │
                    │  Redis: completion / retry control msgs      │
                    └───────────────┬─────────────────────────┘
                                    │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                          ▼
  ┌─────────────┐           ┌─────────────┐            ┌─────────────┐
  │ System pods │           │ Worker pods │            │ Super pods  │
  │ step exec   │           │ tenant agent│            │ ingress     │
  │ (ingest,    │           │ workflows   │            │ monitors    │
  │  mem jobs)  │           │             │            │             │
  └─────────────┘           └─────────────┘            └─────────────┘
```

**Trust rules**

- **Tenant isolation:** every API and persisted row **must** resolve `tenantId` (or explicit **`system`** scope with stronger audit for cross-tenant system jobs).
- **No secret fan-out:** definitions and instance metadata **must not** embed raw connector secrets; use **vault references** only.
- **Executor least privilege:** compiled step graph carries **allowedToolRefs** / **knowledgeSourceScope**; executors **must** reject scope expansion (**B5.3**).

---

### 2.1 Durable async execution (Phase 1)

Step execution is **not** inlined in the Workflow Manager process. The Manager **schedules** work; **pods** execute; **completion** returns asynchronously.

```text
  Supabase (durable)                    Redis (control messages)
  ─────────────────                    ─────────────────────────
  instance row                         completion queue / stream
  transition log (append)    ◄── persist ── worker publishes STEP_JOB_COMPLETED
  step checkpoint / join state         retry / delay queues
  HITL: awaiting_human + token

       ┌──────────────┐
       │ WM Orchestrator│
       └───────┬──────┘
               │ dispatch step job (refs only)
               ▼
       ┌──────────────┐     K8s      ┌─────────────────┐
       │  Job / queue  │ ──────────► │ system/worker   │
       │  (via Redis)  │             │ pods (B7)       │
       └──────────────┘             └────────┬────────┘
                                             │
                         async completion ──┘
                                             │
                                             ▼
                                    persist event + enqueue
                                    orchestrator → next step
```

**Step contract:** each **step function** (or step **shard** in a parallel map) **must** be **idempotent** where external effects matter, support **declared retries**, and persist **recoverable checkpoint** hints in **Supabase** when the step spans multiple physical jobs (e.g. crawl shard 7/50).

---

### 3. Logical architecture

```text
                         ┌──────────────────────┐
                         │   Workflow Manager    │
                         │ ┌──────────────────┐ │
                         │ │ Definition       │ │
                         │ │ Registry         │ │
                         │ └────────┬─────────┘ │
                         │ ┌────────▼─────────┐ │
                         │ │ Compiler /       │ │
                         │ │ Bind (B5.3)      │ │
                         │ └────────┬─────────┘ │
                         │ ┌────────▼─────────┐ │
                         │ │ Instance engine  │ │
                         │ │ schedule·retry   │ │
                         │ │ checkpoint       │ │
                         │ └────────┬─────────┘ │
                         └──────────┼──────────┘
                                    │
              events/status         │ work units
                                    ▼
                         ┌──────────────────────┐
                         │  Execution adapters   │
                         │  (B6 / B7)            │
                         │  HTTP /jobs · step    │
                         │  handlers · callbacks │
                         └──────────────────────┘
```

**Callers (non-exhaustive)**

- **AgentMem** — WM-first egress: register mem-event definitions, start instances on `mem.*` events ([`Askable-Agent-Mem-Design-Specification.md`](./Askable-Agent-Mem-Design-Specification.md) §workflow egress).
- **`apps/knowledge-source`** — ingestion **I8**: enqueue `kg.ingest` / crawl continuation after row **4** gate ([`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) §E.1).
- **Schedulers** — deferred and recurring triggers (**B6.4**), same observability path as interactive.
- **Operator dashboards** — timeline, step traces, manual pause/resume where permitted.

---

### 4. Core responsibilities

| Responsibility | Description |
|----------------|-------------|
| **Registry** | Store definition metadata, version lineage, author, **workflow class** (`system` \| `tenant`). |
| **Compile / bind** | Produce **step graph** for a `(definitionVersion, policySnapshotHash)`; cache result; surface compile errors to authors. |
| **Instance lifecycle** | Allocate `instanceId`, persist inputs ref, drive status machine, attach **correlationId**. |
| **Scheduling** | Order **top-level** steps per graph (**sequential** graph sufficient in Phase 1); within a step, run **declared parallel map** (e.g. crawl shards) with **join** before advancing. |
| **Durability** | Append **transition events** before acknowledging volatile side effects where required by step class. |
| **Interrupt** | Accept **durable interrupt** messages; transition to `interrupted` with reason; support **resume** per definition (**B5** C4). |
| **Backpressure** | Surface queue depth / rate limits to callers (**B5.4**). |

---

### 5. Workflow as a Service — API surface (logical)

REST-style resources (paths illustrative; versioning `v1` assumed).

| Operation | Intent | Notes |
|-----------|--------|--------|
| `POST /v1/definitions` | Register or upsert immutable **version** of a definition | Body: `definitionKey`, `scope`, `sourceArtifactRef` or inline `source` (bounded), `workflowClass` |
| `GET /v1/definitions` | List definitions visible to caller | Filter: `tenantId`, `workflowClass` |
| `GET /v1/definitions/{key}/{version}` | Fetch definition metadata + optional compiled handle | |
| `POST /v1/instances` | **Start** instance | Body: `definitionKey`, `definitionVersion`, `inputPayloadRef`, `tenantId`, optional `taskId` / `agentId`; header **`Idempotency-Key`** |
| `GET /v1/instances/{instanceId}` | **Status**: status, `currentStepId`, timestamps, failure reason | |
| `GET /v1/instances` | List instances | Filters: tenant, definitionKey, status, time window |
| `POST /v1/instances/{instanceId}:pause` | Operator / system pause (Phase 1 HITL) | AuthZ-gated |
| `POST /v1/instances/{instanceId}:resume` | Resume from paused / interrupted / **HITL wait** | Body: `resumeToken`, optional human decision payload |
| `POST /v1/instances/{instanceId}:interrupt` | **Durable interrupt** (**B5** C4) | Reason code, actor id |

**Headers (normative)**

- **`X-Correlation-Id`** (or generate and return) — propagated to all step events (**B1.5**).
- **`Idempotency-Key`** — required on **start** and on any client retry that must not double-spawn instances.

---

### 6. Persistence model (Phase 1)

**Stores:** **Supabase (Postgres)** holds all **recovery-required** state (**§1.6 D7**). **Redis** carries **durable-workflow control messages** (completion, retries, orchestrator wake-ups)—consumers **must** tolerate Redis loss by **replaying from Supabase** and reconciling idempotently.

#### 6.1 Definition record (logical)

**Versioning (**§1.6 D11**):** each published change to definition content yields a **new** `definitionVersion`; prior versions remain addressable for in-flight instances.

```text
WorkflowDefinition {
  definitionKey: string          // stable logical name
  definitionVersion: string    // immutable version id (semver or content hash)
  workflowClass: "system" | "tenant"
  tenantId: string | "genticPlatform"
  sourceArtifactRef: string     // pointer to MD/YAML in git or blob store
  policySnapshotRefs: string[] // Phase 1: often empty default per §1.6 D10
  compiledGraphRef?: string      // cache pointer to step graph blob
  createdAt, createdBy
  status: "draft" | "published" | "deprecated"
}
```

#### 6.2 Instance record (logical)

Aligns to **B5** D1 / **B6** C4.

```text
WorkflowInstance {
  instanceId: string
  definitionKey: string
  definitionVersion: string
  tenantId: string
  status: "pending" | "running" | "completed" | "failed" | "interrupted" | "compensating" | "awaiting_human" | "paused"
  currentStepId?: string
  inputPayloadRef: string       // bounded handle
  correlationId: string
  startedAt, updatedAt
  auditTrailRef: string         // append log / event stream id
  idempotencyKey?: string       // from client, unique per (tenant, scope)
}
```

#### 6.3 Transition event (append-only)

```text
WorkflowTransitionEvent {
  instanceId: string
  seq: bigint                   // monotonic per instance
  type: "STEP_STARTED" | "STEP_COMPLETED" | "STEP_FAILED" | "STEP_SHARD_COMPLETED" | "JOIN_SATISFIED" | "INTERRUPT" | "RESUME" | "HITL_REQUESTED" | "HITL_RESOLVED" | ...
  stepId?: string
  payloadRef?: string           // small JSON or ref; no large blobs on control plane
  actor: { type: "system" | "user" | "executor", id: string }
  timestamp: timestamp
}
```

**Replay:** Rehydrate instance by applying transition events in `seq` order until deterministic state matches **B6.3**.

---

### 7. Compilation and execution envelope

#### 7.1 Compilation (**B5.3**)

- **Input:** definition artifact + **policy snapshot** (tools, knowledge collections, agent bindings). **Phase 1:** snapshot may be **minimal**—empty object or fixed **`policySnapshotHash`** when no tenant-specific bind is supplied (**§1.6 D10**).
- **Output:** **step graph** nodes: `stepId`, `executorBinding`, `allowedKnowledgeRefs`, `allowedToolRefs`, `retryPolicyRef`, `timeoutBudget`, `idempotencyKeyTemplate`, optional **`parallelMap`** descriptor (fan-out count or dynamic list ref, join policy).
- **Determinism:** Same inputs → same graph; compiler version recorded on instance for audit.

#### 7.2 Envelope (**B5.3**)

Every step dispatch **must** include at minimum:

`tenantId`, `workflowInstanceId`, `taskId`, `agentId` (or role), `knowledgeSourceScope`, `correlationId`, `definitionVersion`, `policySnapshotRefs`, `stepId`.

**Phase 1 implementation note (D1.2 / B5.3):** the Redis **`askable:wm:dispatch:v1`** JSON envelope uses **`executorAgentId`** for the infra step executor binding and may add optional catalog **`agentId`**, **`task`** (`instructions` + optional `details`), **`stepConfig`**, and **`knowledgeScope`** when the compiled graph step was authored for **AgentsRegistry**—see **`@repo/lib/gentic/wm`** **`workflowDispatchPayloadSchema`** and **`hydrateWmDispatchAgentPayload`** (consumed by **`apps/agent-runtime`** **`tryHydrateWmDispatchFromRegistries`**).

```text
  Definition (version V) + Policy snapshot (hash H)
              │
              ▼
       ┌──────────────┐
       │   Compiler   │
       └──────┬───────┘
              ▼
       Step graph G(V,H)
              │
              ▼
  Instance start ──► Step 1 executor + envelope
              │
              ▼
       append STEP_STARTED / COMPLETED events
```

### 8. Idempotency, retries, ordering, and parallel map

- **Start instance:** `(tenantId, definitionKey, definitionVersion, Idempotency-Key)` **must** return the **same** `instanceId` on retry (**B6.3**).
- **Step side effects:** Non-idempotent shard handlers **must** use **external idempotency** keys in templates or idempotent upserts (**B5** C2). **Retries** **must** be bounded and **jittered**; after max attempts the step fails and the instance follows the definition’s **failure branch** or `failed` terminal.
- **Top-level graph (Phase 1):** steps are **sequentially** ordered unless/until product adds explicit **multi-step fork/join** in a later revision.
- **Within-step parallel map (Phase 1, required pattern):** a single logical step may declare **`parallelMap`** (e.g. crawl **N** pages). The runtime **fans out** **N** **shard jobs** (K8s workers), each emitting **`STEP_SHARD_COMPLETED`** (async message → **Redis** → orchestrator persists **`JOIN_SATISFIED`** in **Supabase** when all shards succeed or defined partial-success policy fires). **Join** completion **then** emits **`STEP_COMPLETED`** for that step id so the **sequential** graph advances.

```text
  Step "crawl_pages" (parallelMap N=50)
        │
        ├──► shard job 1 ──┐
        ├──► shard job 2 ──┼──► Redis: shard completions
        │    ...             │
        └──► shard job 50 ─┘
                    │
                    ▼ (join)
            Supabase: JOIN_SATISFIED + STEP_COMPLETED
                    │
                    ▼
            orchestrator schedules next sequential step
```

---

### 9. System vs tenant workflows (**B5.2**)

| Dimension | Enforcement in Manager |
|-----------|-------------------------|
| **Authoring** | `workflowClass=system` writable only by platform principals; tenant definitions rejected if claiming system-only executors. |
| **Audit** | System instances emit **stronger** audit metadata (cross-tenant jobs, cohort ids). |
| **Rollout** | System definition canary by **tenant allowlist** or **percentage** without leaking other tenants’ traces. |

#### 9.1 Definition registration and ownership (**Phase 1**)

- **`definitionKey` + `definitionVersion`** are **central registry** entries in the Workflow Manager (backed by **Supabase**).
- The **owning product component** (e.g. **AgentMem**, **knowledge-source**, **agent-runtime** processors) **registers** its definitions at **deploy or process startup**—callers **must not** invent unregistered keys.
- **Step handler code** for that definition lives with the **owner** (e.g. **`packages/lib/...`** library for **AgentMem** workflows, imported by **system** workers); WM stores **metadata + graph**, not business logic.

---

### 10. Phase 1 orchestration semantics (**B6.1**)

**Bounded orchestration** only:

- **Allowed:** start workflow, advance **sequential** steps; **parallelMap** shards within a step (**§8**); record failures; expose status; **HITL** steps (**§10.1**); operator **pause** / **interrupt** / **resume** per **§11**.
- **Not allowed:** autonomously **inserting** new steps, **reordering** intent, or **spawning** unbounded sub-workflows without explicit definition support (deferred to Phase 2+).

```text
  Phase 1 runtime loop (conceptual)

  START
    │
    ▼
  schedule next step ──► dispatch jobs (sequential or parallelMap shards)
    │                        │
    │                        └── async completions (Redis) → persist (Supabase)
    ▼
  append events / join
    │
    ├── more steps? ── yes ──► schedule
    │
    └── no ──► COMPLETED (or FAILED)
```

#### 10.1 Human-in-the-loop (HITL) in the definition

- **Step type `human_approval` (or equivalent):** definition declares **approval channel** (e.g. **email** template id, recipient resolver), **timeout**, and **branches** (`approved` \| `rejected` \| `timed_out`).
- **Runtime:** on entry, persist **`HITL_REQUESTED`**, set instance **`awaiting_human`**, send notification via governed integration; **no** subsequent step runs until **`HITL_RESOLVED`** + **`RESUME`** (or branch timeout written as transition events).
- **Resume:** authorized actor (human link, operator API) submits decision; orchestrator records **`HITL_RESOLVED`** and follows the **approved** edge (or failure path).

```text
  ... automated step ──► human_approval step
                              │
                              ▼
                    awaiting_human (Supabase)
                              │
              human clicks approve in email
                              │
                              ▼
                    HITL_RESOLVED + resume
                              │
                              ▼
                    next automated step
```

---

### 11. Interrupts and pause (**B5** C4)

- **Interrupt** is a **durable control message**, not only an in-process cancel.
- Engine sets instance / step to `interrupted` with **reason code** and **actor**.
- **Resume** requires explicit authorized transition; **timeout-driven** branches are defined in the **step graph**, not ad hoc in the Manager.
- **HITL** uses **`awaiting_human`** and **`HITL_*`** events (**§10.1**); operator **pause** may set **`paused`** without implying approval workflow.

```text
  RUNNING ──interrupt(reason)──► INTERRUPTED ──resume──► RUNNING
                                    │
                                    └── timeout / policy ──► FAILED or branch
```

---

### 12. Integration contracts

#### 12.1 AgentMem (**B3** / AgentMem spec)

- **Register** mem-event workflow definitions via the **owning library** at startup (**§9.1**); env vars such as **`AGENT_MEM_WORKFLOW_MANAGER_*`** supply **key/version** for preflight—**must** match a **pre-registered** definition in WM.
- **Start** instance with payload references to **mem events** (node ids, operation type); Manager **does not** store MemNode bodies on control plane—**refs only**.

#### 12.2 Knowledge ingestion (**B8** / ingestion spec)

- **I8** enqueue: `kg.ingest`, crawl segments, post-process jobs—all **system** or **tenant** class per job type.
- **Checkpoint** payloads for long crawls stored in **data plane** (e.g. Supabase); Manager holds **checkpointRef** on instance or step state.

#### 12.3 Job completion and runtime fallback (**Phase 1**)

**Normative path:** workers complete units of work and publish **`WorkflowCompletionMessage`** to **Redis** (type, `instanceId`, `stepId`, optional `shardId`, status, small result ref). A **durable consumer** (co-located with WM or trusted worker) **appends** the corresponding **`WorkflowTransitionEvent`** to **Supabase**, updates **instance** / **join** counters, and **wakes** the orchestrator to schedule the **next** step or shard.

**Normative:** **Supabase** is authoritative for **whether** a step may advance; **Redis** is an **at-least-once delivery** channel—replays **must** dedupe by `(instanceId, stepId, shardId?, completionSeq)`.

**Fallback `POST /jobs`:** when used, the job payload **must** include `workflowInstanceId`, `stepId`, and correlation handles; completion **still** flows through the **same** completion message path above (not a silent alternate history).

```text
  Worker pod                         Workflow Manager path
  ──────────                         ───────────────────────
       │                                     │
       │  STEP_SHARD_COMPLETED              │
       ├──────────► Redis list/stream ─────► consumer persists
       │                                     │  Supabase append
       │                                     ▼
       │                              orchestrator tick
       │                                     │
       │                                     └──► next step / join
```

---

### 13. Security, tenancy, and audit

- **AuthN (Phase 1):** **either** shared-secret **Bearer** **or** **JWT** validation for WM APIs—**§1.6 D1**. **AuthZ:** **tenant** scoping on every mutating route; **`system`** definitions writable only by platform principals.
- **Immutable audit trail:** `auditTrailRef` points to append-only **Supabase**-backed log (or equivalent); supports export for compliance (**B5.4**).
- **Retention:** **global defaults** in Phase 1 (**§1.6 D6**); per-tenant tuning is follow-on unless required earlier.

---

### 14. Observability

- **Metrics:** starts/sec, failure rate by `definitionKey`, queue depth, p95 step latency, interrupt count.
- **Logs:** structured fields `correlationId`, `instanceId`, `definitionKey`, `definitionVersion`, `stepId`; **redact** payloads per **S5** / Part C.
- **Traces:** span linking from Manager → executor for end-to-end latency.

---

### 15. Phase 1 implementation checklist (suggested)

| # | Task | Outcome |
|---|------|---------|
| WM1 | **Registry + Supabase persistence** | Tables for **definitions**, **instances**, append **transition** log + join/HITL state |
| WM2 | **Start + status API** | `POST /instances`, `GET /instances/:id` with **Idempotency-Key**; **Bearer or JWT** auth |
| WM3 | **Compiler hook** | Sequential step graph + **`parallelMap`** descriptor for at least crawl-style steps |
| WM4 | **Redis control path** | Completion / retry queues; consumer persists to **Supabase** before advancing orchestrator |
| WM5 | **K8s executor adapter** | Dispatch to **system/worker** pods; bounded retries per shard |
| WM6 | **AgentMem registration** | Library-owned definitions **registered** at startup; start/status from **`agent-mem`** |
| WM7 | **HITL step** | `awaiting_human` + email (or stub) + **`HITL_RESOLVED`** path |
| WM8 | **Replay / chaos** | Kill Redis consumer or worker; recover from **Supabase** + redelivered messages without corrupt joins (**Phase 1:** opt-in **`wm-w18-replay.integration.test.ts`** in **`apps/workflow-manager`** — **`WM_REPLAY_INTEGRATION`**, **`DATABASE_URL`**, optional **`WORKFLOW_MANAGER_REDIS_URL`**) |
| WM9 | **Observability** | Correlation id end-to-end; redaction defaults (**S5**) |

---

### 16. Summary

The **Workflow Manager** is the **durable**, **tenant-safe**, **auditable** **Workflow as a Service** control plane mandated by **B5.4** and **B6**. Phase 1 uses **Supabase** for durable state, **Redis** for async **completion and control** messages, **K8s pods** for execution, **sequential** graphs with **parallelMap** shards inside steps, **HITL** in definitions, **Bearer or JWT** auth, **global** retention/retry defaults, **simple** per-change definition versions, and **component-owned** definition registration—without embedding retrieval, memory, or ingestion logic inside the Manager itself.
