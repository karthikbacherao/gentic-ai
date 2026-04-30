# Askable by Gentic AI Architecture — Voice-Led AI Agents for Sales and Customer Support

| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | April 29, 2026 |
| **Status** | Draft |
| **Audience** | Architects, principal engineers, security and compliance reviewers, product and platform leads |

## Scope summary

**In scope:** Platform architecture for autonomous, collaborative agents on Askable by Gentic: configurable agent definitions (principles, values, policies, roles, traits, tools, workflows), memory semantics with strict tenancy, durable workflows, runtime execution with separated control and data planes, knowledge ingestion and graph-backed retrieval (including region-scoped activation and hash-oriented retrieval patterns), multimodal orchestration for voice-led sales and support, observability and explainability hooks, and governance surfaces (administration, audit, regional anonymization requirements).

**Out of scope:** Concrete implementation stacks (languages, cloud SKUs, specific vector databases), pricing, commercial SLAs unless later attached, and detailed API schemas (those belong in design documents). Legal interpretation of regulations remains with counsel; this document states **system obligations** and evidence hooks only.

**Assumptions:** Multi-tenant SaaS posture; organizations connect approved knowledge sources; voice and web channels share a logical agent platform with channel-specific adapters; workflow semantics align with the separate workflow engine architecture reference in this repository where deeper execution detail is required.

### Document outline

1. **Part A — Introduction and framing** — first-person objectives and scope commitments  
2. **Architectural principles** — durable invariants  
3. **System context, actors, and trust boundaries** — logical view and trust-zone placeholder  
4. **§1 Agents** — configurable value-set agents, taxonomy, management  
5. **§2 Agent memory** — regions, isolation, individual vs collective  
6. **§3 Agent workflows** — durable graphs and execution modes  
7. **§4 Agent runtime** — control plane vs data plane  
8. **§5 Agent knowledge graphs** — ingestion, regions, hash-oriented retrieval  
9. **§6 Orchestration** — multimodal, goal-oriented coordination  
10. **§7 Voice-led sales and support** — channel-specific obligations  
11. **Part C — Cross-cutting** — scale, security, compliance, responsible AI, documentation, testability  
12. **Part D — Evolution, risks, appendices** — terminology, open questions, asset index  

---

## Part A — Introduction and framing

We are building **Askable by Gentic** as a voice-led agentic platform for **sales and customer support**: expert-style agents that hold structured conversations, execute predefined and adaptive workflows, retrieve grounded knowledge at low latency, and coordinate with one another under explicit guardrails. The platform must support **real-time** interaction (notably voice) while remaining safe, auditable, and operable at multi-tenant scale.

**Primary purpose of this architecture** is to align engineering, security, and compliance on **subsystem boundaries**, **non-functional requirements**, and **reviewable guarantees**—so that detailed design documents can implement the platform without collapsing policy, retrieval, memory, and orchestration into a single undifferentiated “LLM service.”

**Objectives** we hold this specification accountable for: (1) a **high-performance agent execution environment** where multiple agents collaborate toward durable objectives without losing state across partial failures; (2) **separation of control and data planes** so coordination remains low-latency while bulk knowledge movement remains throughput-oriented and isolated; (3) **safe execution** through policy-before-capability ordering, guardrails, and alignment definitions that reduce harmful or non-compliant outputs and **prevent unintended data exposure** across tenants and users; (4) **decisions backed by attributable evidence**—retrieval provenance, workflow branches, and retained explainability artifacts suitable for review; (5) **foundations for a high-speed ingestion pipeline** from organizational sources into graph and vector primitives usable under authorization-aware query paths.

The sections below follow the domain core first (agents through orchestration), then mandatory cross-cutting concerns (scale, security, compliance, responsible AI, documentation, testability), then closure and appendices.

**Design Doc Link:** [Introduction — detailed product and NFR traceability](#)

---

## Architectural principles

These principles are intended to survive changes in models and infrastructure.

| Principle | What it commits the platform to |
|-----------|----------------------------------|
| **Policy before capability** | Guardrails, authentication context, and authorization filters must be applied before retrieval, tool invocation, workflow side effects, or outbound responses. |
| **Durable execution for long-running work** | Conversations, workflows, and scheduled tasks must persist explicit state so restarts, retries, and human interrupts do not silently discard obligations. |
| **Tenant-scoped identity everywhere** | Every control and data path must carry a resolvable tenant (and, where applicable, user or thread) context into storage, caches, search, logs, and traces. |
| **Acyclic control dependencies** | Supervision, delegation, and orchestration must avoid cycles in authority without an explicit, audited override mechanism. |
| **Negative scope per subsystem** | Each major subsystem owns a bounded contract; “do everything” runtime components are an architecture failure mode. |
| **Versioned definitions** | Agent definitions, workflow graphs, tool manifests, and event schemas must evolve with explicit versioning to avoid silent behavioral drift. |
| **Explainability as data** | Decisions that affect users or downstream systems must emit or retain structured rationale hooks tied to evidence and policy evaluation—not narrative alone. |

**Design Doc Link:** [Architectural principles — ADR index](#)

---

## System context, actors, and trust boundaries

External actors include **end customers** (voice and web), **business administrators** configuring agents and knowledge, **internal operators** running the platform, and **integrations** (telephony, CRM, ticketing, calendars, enterprise identity). Trust boundaries exist between **customer content** and **platform telemetry**, between **tenants**, and between **human administrators** and **autonomous tool execution**.

The logical view below situates the **agentic core** between real-time interaction modalities and backend capabilities (events, workflows, knowledge, tools). It is normative for **naming** and **dependency direction**; physical deployment is a separate view.

![High-level agentic system: realtime interactions, core cognitive and governance blocks, and supporting subsystems](./assets/Askable_Gentic-AgentFoundation-31631446-5d9d-48a0-8b56-4006100c559b.png)

*Figure: Realtime interactions feed the agentic system; the core combines operational elements (traits, decisions, workflows, thoughts, knowledge) with governance (principles, rules, values, guardrails, context). Events, workflows, agent knowledge, and tool chains attach at explicit subsystem boundaries.*

<!-- DIAGRAM PLACEHOLDER: Trust zones and data classes — show customer PII, tenant configuration, model prompts, knowledge corpora, audit stores, and which zones may communicate under which policy gates -->

A reviewer must be able to prove from the eventual trust-zone diagram **which paths carry customer content**, **where redaction or minimization applies**, and **where cross-tenant aggregation is forbidden** versus permitted only under statistical and contractual constraints.

**Design Doc Link:** [System context and trust boundaries — detailed design](#)

---

## 1. Agents — configurable, value-oriented expert systems

Agents are **expert systems** grounded in organizational knowledge, governed by explicit definitions, and capable of **agentic execution** through workflows and tools. A **Gentic Agent** is the composition of **agent definition**, **memory**, **knowledge linkage**, and **workflows**, under organizational guardrails.

The following figure summarizes how **system principles**, **agent values**, **knowledge**, and **long-term context** interlock as first-class configuration—not afterthought prompts.

![Four pillars: system principles, agent values, agent knowledge, long-term context](./assets/Askable-Gentic-Agents-75c5f29f-0ae2-4aeb-b86a-1cc55458657c.png)

*Figure: Principles and values constrain behavior; knowledge and memory supply factual grounding and continuity.*

**Agent taxonomy.** We distinguish **application agents** (customer-facing, industry and role scoped) from **system agents** (spawned by orchestrators for discrete workflow steps with tighter tool and model bindings). Agents also classify by **channel hierarchy**—at minimum **website** and **telephony**—each imposing different latency, barge-in, and session semantics while sharing logical definitions where appropriate.

**Definition surface (non-exhaustive).** **Guardrails** bound permissible behavior; **policy** spans organizational and team levels; **role** templates (for example sales specialist) are extensible per org or team; **traits** inherit from base templates and may specialize persona attributes (verbosity, tone); **definition** content captures responsibilities and exemplar behaviors; **tools** grant bounded side effects; **workflows** encode multi-step, observable, explainable, recoverable, and interruptible execution; **delegation** and **supervision** policies state how subtasks route to more qualified agents or human supervisors.

**Agent management** must expose configuration for principles, values, functional role, industry associations, and engagement guidelines. It must also support operational visibility: execution logs, audit trails, per-interaction inspection where policy allows, scheduled tasks, **explainability traces** (decision records with reasoning references), and **regionally appropriate anonymized** aggregates—exact retention and pseudonymization rules are compliance-governed but the **platform must emit** the underlying events and references.

**Skills** are declarative guidance (for example markdown skill packs). **Platform administrators** govern baseline skills; enterprise offerings may allow customer-controlled extensions under the same policy gates as tools and workflows.

What this subsystem **must not** own: raw ingestion implementation detail (owned by knowledge pipeline), low-level telephony codecs (channel adapters), or legal classification of data—though it **must** respect classifications supplied by configuration and metadata.

**Design Doc Link:** [Agents — definition schema and admin surfaces](#)

---

## 2. Agent memory — regions, isolation, and retrieval semantics

Memory provides **hyper-low-latency** retrieval of **memory regions** keyed by **thread or user** identifiers with **strict access control**. Memory is modeled as logically unbounded; practical retrieval **must** default to bounded working sets (for example the **n** most recent items) plus **summarized or indexed** recall of older material **when relevance warrants**, with tunable algorithms and parameters.

Thread-scoped memory groups include **user preferences**, **learnings**, **tendencies** (interaction style preferences inferred under policy), and **knowledge pointers** that reference organizational sources—not a conflation of personal memory with shared corpora without authorization.

The **MemGraph** model below conveys **query-triggered activation**, **relevance weighting**, and reinforcement of frequently used paths—without prescribing a specific storage engine.

![MemGraph: query trigger, loudest node, secondary nodes, retrieval cycle](./assets/Askable_Knowledge_Mem_Graph-8a70d2c7-357b-409e-bf40-73c256099121.png)

*Figure: A query activates a subgraph; the strongest node dominates immediate reasoning while secondary nodes supply supporting conversational context.*

**Individual versus collective memory** introduces a deliberate split between **privacy-preserving per-user state** and **anonymized aggregate intelligence**. Per-user memory **must** remain tenant-isolated and must not leak identifiers into cross-user analytics. Collective patterns **may** inform routing or phrasing strategies only where **explicit governance**, statistical safeguards, and regional rules allow—legal interpretation is out of scope, but the architecture **must not** silently merge PII into global stores.

![Individual isolated memory versus anonymized global collective memory](./assets/CollectiveMemory-739fbf93-2f58-4d05-9590-1cf6d9c21730.png)

*Figure: NLU over the query fans out to isolated user memory and anonymized global patterns; outcomes fuse under policy.*

Negative scope: memory **must not** substitute for **authorized knowledge retrieval** from organizational sources; it **should** store **references** and **summaries** with clear lineage where decisions depend on them.

**Design Doc Link:** [Agent memory — retention, encryption, and retrieval evaluation](#)

---

## 3. Agent workflows — durable, observable task graphs

The **workflow manager** defines, schedules, and monitors executions. Workflows are **predefined steps** that one or more agents perform to complete a task, yielding **deterministic structure** where the product requires it, while still permitting model-mediated branches where explicitly modeled.

Workflow instances **must** be **durable** (survive process loss), **repeatable** (idempotent transitions where required), **recoverable** (retry policies, compensations), **observable** (step-level telemetry), and **interruptible** (supervisor or higher-order agent stop or redirect). Graphs **may** be sequential, parallel, or cyclical with explicit exit guards.

Task execution modes include **synchronous conversational** steps, **asynchronous API**-driven jobs, and **scheduled** batch patterns—each with distinct SLOs and backoff behavior described at architecture level as **separate lanes**, not a single queue pretending to be universal.

For additional execution-engine decomposition (compilers, schedulers, state machines), we treat `WORKFLOW_ENGINE_ARCHITECTURE.md` in this application as a **companion design-level reference**; this document owns **platform boundaries** and **contracts** only.

**Design Doc Link:** [Workflows — graph schema, human-in-the-loop, and recovery](#)

---

## 4. Agent runtime — execution environment and dual messaging planes

The runtime hosts **collaborating agents** working on shared objectives. It **must** separate **control plane** traffic—small, latency-sensitive messages for coordination, heartbeats, step acknowledgements, policy decisions—from **data plane** traffic—high-throughput movement of chunks, embeddings batches, large tool payloads, and replayable event streams.

Failure isolation **must** ensure that a stalled data transfer does not block control decisions beyond defined timeouts, and that runaway control chatter does not starve bulk synchronization jobs—achieved through **distinct channels**, **quotas**, and **backpressure** rather than a single undifferentiated bus.

The runtime **must** provide **session affinity** semantics appropriate to voice (low jitter, stateful media control delegated to channel gateways) while keeping **authoritative workflow and memory state** in durable stores.

Negative scope: the runtime **must not** embed organization-specific business rules without passing them through versioned definition layers; **hot patches** to production behavior without audit trails are out of scope as a supported pattern.

**Design Doc Link:** [Agent runtime — scheduling, quotas, and plane separation](#)

---

## 5. Agent knowledge graphs — ingestion, regions, chunking, and hash-oriented retrieval

**Organizational knowledge** attaches through **knowledge graph identifiers** (preferred for relational queries), **collections**, **individual sources**, or **prompt-embedded knowledge bases** where explicitly accepted. **System knowledge** defaults from model and role configuration but **may** be augmented with curated sources; a **rules engine** **must** be able to **override** default behaviors where policy demands.

**Gentic contexts** are assembled within model window constraints. Context construction **must** remain **configurable** along dimensions that include: document relevance policies, graph traversal rules, memory retrieval parameters, optional **context protocols**, and attached **MCP-style** tool or knowledge endpoints—without mandating a specific protocol implementation in this architecture layer.

### Ingestion pipeline

The platform **must** support a **high-speed ingestion pipeline** from unstructured files, cloud object stores, and structured databases through extraction, transformation, privacy-preserving treatment, and loading into **vector**, **graph**, and **warehouse**-class destinations consumable by agents, applications, and APIs.

![Agentic AI-ready data pipeline from sources through processing to knowledge-as-a-service](./assets/Askable-LLM-Ready-Data-Pipeline-5c781e3b-c734-4639-b1bf-7e2bd948505a.png)

*Figure: Sources feed extract/transform with chunking, embeddings, workflow-aware processing, KG construction, and de-identification before landing in vector, graph, and warehouse stores.*

### Region-scoped graph access

Large graphs **must** support **selective activation**: a knowledge query **triggers** one or more **knowledge regions**; only activated regions are eligible as **grounding inputs** for that query, keeping latency and context windows bounded.

![Knowledge regions: triggers versus static links; activated subgraph](./assets/Askable-Gentic-Knowledge-Graph-cedeabe2-b6ec-4a0e-bb33-fe876bb0718d.png)

*Figure: Triggers follow active paths; inactive regions remain unreachable for the current query.*

### Hash-oriented retrieval (“hashRag”)

Architecturally, **hashRag** denotes **content-addressed or hash-keyed retrieval stages** that deduplicate ingested artifacts, anchor citations to stable identifiers, and support **integrity checks** across re-ingestion. The platform **must** preserve **stable references** from agent answers to **source identities** where grounding is claimed; specific hashing algorithms and index structures belong in design documentation.

Negative scope: this subsystem **must not** bypass **tenant authorization** at query time; graph topology alone **must never** imply permission to read a node.

**Design Doc Link:** [Knowledge graphs — ingestion contracts, authZ at query, evaluation harness](#)

---

## 6. Orchestrating multimodal, goal-oriented agents

Orchestration coordinates **voice, chat, video where applicable, and API** inputs into unified **sessions** and **workflow instances**. The agentic core shown earlier applies here as the **coordination hub**: traits and thoughts inform decisions; workflows structure longer arcs; knowledge and memory supply facts and continuity; guardrails constrain outputs before they reach customers or systems.

Eventing **must** carry **task updates, notifications, system messages, and agent-to-agent messages** with correlation identifiers spanning control plane, workflow engine, and channel gateways. **Goal orientation** is expressed as **explicit objectives** attached to sessions or workflow scopes, not inferred solely from free-form chat.

Supervision policies (self-supervised versus hierarchical) **must** be representable in configuration and enforceable at runtime when escalation triggers fire—for example low confidence, policy risk scores, or regulated intents.

**Design Doc Link:** [Orchestration — session model, multimodal fusion, escalation](#)

---

## 7. Voice-led sales and support — channel obligations

Voice-led use cases impose **stricter** requirements on **end-to-end latency**, **partial recognition repair**, and **graceful degradation** than asynchronous chat. The architecture **must** treat **streaming inference and tool calls** as potentially overlapping with user audio; **barge-in** **must** cancel or supersede in-flight generation according to policy to avoid talking over customers in regulated moments.

Sales and support **must** share **policy**, **knowledge**, and **workflow** layers while **may** diverge in **traits**, **default workflows**, and **tool sets** (for example quoting versus ticketing). **Website** and **telephony** agents **must** map to the same tenancy and audit model even when media paths differ.

<!-- DIAGRAM PLACEHOLDER: Voice session timeline — show STT, policy gate, retrieval, LLM, TTS, tool calls, and cancellation edges -->

**Design Doc Link:** [Voice-led channel architecture — telephony and web adapters](#)

---

## Part C — Mandatory cross-cutting sections

### Scalability, performance, and observability requirements

Scale dimensions include **tenants**, **concurrent voice and web sessions**, **workflow instances**, **ingestion throughput**, **graph region count**, and **observability event volume**. Hot paths—**real-time voice** and **interactive retrieval**—**must** remain separable from batch **re-embedding** and **warehouse** synchronization so cost and contention stay bounded.

Latency posture: conversational steps **should** meet interactive targets appropriate to voice (organization-specific SLOs TBD); batch ingestion **may** be minutes to hours with explicit progress surfaces. **Backpressure** **must** propagate from saturated retrieval or model gateways to orchestrators, which **must** degrade to safe responses (for example concise acknowledgment plus async follow-up) rather than unbounded queue growth.

Reliability: workflow and session state that customer commitments depend on **must** be **durable**; at-least-once event delivery **must** be tolerated through **idempotent** consumers. Observability **must** correlate **trace IDs** across STT/LLM/TTS boundaries, workflow transitions, retrieval calls, and tool executions. SLIs for error budget tracking **should** include voice start latency, retrieval p95, workflow stall rate, and tool failure rate—numeric targets belong in service level documentation once baselined.

Cost awareness: embedding churn, graph growth, and verbose logging **must** be controllable per tenant through quotas and sampling policies without breaking audit obligations.

**Design Doc Link:** [Scalability, performance, and observability — detailed design](#)

### Security and safety

Authentication and authorization **must** bind **subject, tenant, and session** before any retrieval or tool call. **Secrets** **must** reside in dedicated secret stores; agents and workflows **must** receive **scoped** credentials with **least privilege**. **Tenant isolation** **must** be provable in tests: no cross-tenant identifiers in cache keys, index partitions, or trace attributes by default.

Data protection **must** cover data at rest and in transit; **logs and traces** **must** scrub or gate sensitive payloads according to classification. **Safety** includes **kill switches** for runaway tools, **rate limits** on abuse-prone endpoints, and **blast-radius limits** when autonomous loops are detected.

**Design Doc Link:** [Security and safety — detailed design](#)

### Compliance

Obligation classes **may** include regional privacy regimes (for example GDPR-style rights), sector-specific customer terms, and **telecommunications-adjacent** retention rules—**exact mappings are TBD with legal and DPO**, but the architecture **must** already support **configurable retention**, **export**, **erasure requests** threaded through memory, knowledge stores, logs, and backups; **regional partitions** for data residency; and **subprocessor-aware** data flow documentation hooks.

Controller versus processor framing **must** be expressible at integration edges: customer content versus platform telemetry. **Auditability** **must** capture administrative changes to agents, policies, and knowledge connections alongside runtime policy evaluations material to a decision.

**Design Doc Link:** [Compliance — detailed design](#)

### Responsible AI and explainability

**Enforcement points** **must** exist **before retrieval augmentation**, **before tool execution**, **before external side effects**, and **before customer-visible delivery**, each able to **deny, rewrite, or escalate**. **Explainability artifacts** **must** link outputs to **retrieved source references**, **workflow branch identifiers**, and **policy evaluation summaries** where automated decisions affect users materially.

Human review hooks **must** exist for **high-stakes** or **low-confidence** branches; retention of model-adjacent artifacts **must** align with the compliance lifecycle section.

**Design Doc Link:** [Responsible AI and explainability — detailed design](#)

### Documentation

This architecture is a **living document** with named owners and periodic review when agent definitions, workflow semantics, or trust boundaries change. **Design docs implement architecture**, not the reverse. Runbooks for incidents, public versus internal API descriptions, and threat models **must** link from the documentation index referenced here.

**Design Doc Link:** [Documentation and information architecture — detailed design](#)

### Testability and testing

Contract tests **must** cover **workflow engine boundaries**, **retrieval authorization**, and **event consumers**. Fault injection **must** validate **retry idempotency** and **partial failure recovery** on critical paths. **Evaluation harnesses** **should** exist for **retrieval quality** and **task success** by vertical, not only offline model benchmarks. Release exit criteria **must** include **no cross-tenant leakage** in integration environments and **redaction conformance** for logging pipelines.

**Design Doc Link:** [Testability and testing strategy — detailed design](#)

---

## Part D — Evolution, risks, and appendices

### Evolution and extensibility

Extension points—new channels, tools, knowledge sources, and model providers—**must** register through **versioned manifests** with **schema validation**, **default quotas**, and **observability templates**. Each extension **must** declare **failure isolation** expectations so a single connector cannot collapse shared runtimes.

**Design Doc Link:** [Evolution and extensibility — plugin contracts](#)

### Risks, trade-offs, and open decisions

| Risk or trade-off | Architectural response |
|-------------------|---------------------------|
| Voice latency versus deep retrieval | Region-scoped activation, caching, and async enrichment with explicit UX contracts |
| Strong autonomy versus compliance | Policy gates, workflow interrupts, human escalation |
| Rich explainability versus storage cost | Tiered retention, summarization with pointer integrity |
| Global learning versus privacy | Strict anonymization pipeline and separation of stores |

**Unknown versus deferred:** numeric SLOs, full regional deployment matrix, and sector certifications are **unknown or deferred** pending product and legal input; hooks above remain valid.

**Design Doc Link:** [Risk register — architecture steering](#)

### Terminology

| Term | Meaning |
|------|---------|
| **Agent definition** | Versioned configuration composing policies, traits, role, tools, workflows, and knowledge bindings |
| **Application agent** | Customer-facing agent with industry and role |
| **System agent** | Ephemeral or service-scoped agent executing a workflow step |
| **Memory region** | Addressable slice of thread memory with access rules |
| **Knowledge region** | Activated subgraph eligible for grounding for a query |
| **Control plane** | Low-latency coordination messages between runtime components |
| **Data plane** | High-throughput bulk and streaming data movement |
| **hashRag** | Hash-keyed or content-addressed retrieval stage for deduplication and citation stability |

### Open questions (for appendix tracking)

- Formal SLO table per channel and region.
- Which interactions require **immutable** WORM-style audit trails versus standard logs.
- Statistical disclosure review process for **collective memory** features.

### Standards and references

- RFC 2119 requirement keywords as used throughout.
- Internal: `apps/askable/WORKFLOW_ENGINE_ARCHITECTURE.md` for workflow engine depth.

### Patterns applied and antipatterns avoided

**Patterns applied:** control versus data plane separation; policy before capability; durable workflow execution; tenant-scoped identity; correlation across modalities; versioned definitions; explicit extension points with gates; negative scope per major subsystem.

**Antipatterns avoided:** diagram-only architecture without binding requirements; treating the LLM as the sole runtime; undifferentiated “RAG” without ingestion, authorization, provenance, and evaluation hooks; security as a single closing paragraph; passive ownership language where accountability matters; duplicated observability essays inside each domain section (cross-cutting owns depth); default five-bullet scaffolding per subsection; interchangeable section openers.

---

## Anti-rote checklist (brief)

1. **Domain-specific?** Yes—voice-led sales/support, Gentic agent definitions, dual planes, hashRag and regions.  
2. **“Must” tied to reviewer questions?** Yes—isolation, gates, durability, correlation.  
3. **Failure modes named?** Stalls, runaway loops, partial failure, abuse—paired with backpressure, kill switches, idempotency, rate limits.  
4. **Negative scope for complex subsystems?** Agents and knowledge graph sections include explicit non-ownership.  
5. **Extension points guarded?** Versioned manifests, quotas, observability.  
6. **Generic LLM slop avoided?** No filler metaphors; claims bounded.  
7. **Design Doc Link on major sections?** Yes.  
8. **Five-bullet listicles avoided?** Structure varied with tables and prose.  
9. **Opening “we” arc?** Yes under Part A.  
10. **Mandatory cross-cutting present and substantive?** Yes in Part C.  
11. **Diagram placeholders plus figures?** Yes—two placeholders, six embedded figures with binding captions.

---

## Asset index

| File | Use in this document |
|------|----------------------|
| `assets/Askable_Gentic-AgentFoundation-31631446-5d9d-48a0-8b56-4006100c559b.png` | System context / orchestration hub |
| `assets/Askable-Gentic-Agents-75c5f29f-0ae2-4aeb-b86a-1cc55458657c.png` | Agent definition pillars |
| `assets/Askable_Knowledge_Mem_Graph-8a70d2c7-357b-409e-bf40-73c256099121.png` | Memory retrieval and weighting |
| `assets/CollectiveMemory-739fbf93-2f58-4d05-9590-1cf6d9c21730.png` | Individual vs collective memory |
| `assets/Askable-LLM-Ready-Data-Pipeline-5c781e3b-c734-4639-b1bf-7e2bd948505a.png` | Ingestion and knowledge-as-a-service |
| `assets/Askable-Gentic-Knowledge-Graph-cedeabe2-b6ec-4a0e-bb33-fe876bb0718d.png` | Knowledge regions and triggers |
