# Askable by Gentic AI Architecture - Voice-Led AI Agents for Sales and Customer Support
| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | April 30, 2026 |
| **Version** | **1.0** |
| **Status** | **Approved** |
| **Approved** | June 23, 2026 |
| **Audience** | Architects, principal engineers, security and compliance reviewers, product and platform leads |

## Scope summary

**In scope:** Platform architecture for autonomous, collaborative agents on Askable by Gentic: configurable agent definitions (principles, values, policies, roles, traits, tools, workflows), memory semantics with strict tenancy, durable workflows, runtime execution with separated control and data planes, knowledge ingestion and graph-backed retrieval (including region-scoped activation and hash-oriented retrieval patterns), multimodal orchestration for voice-led sales and support, observability and explainability hooks, and governance surfaces (administration, audit, regional anonymization requirements).

**Out of scope:** Concrete implementation stacks (languages, cloud SKUs, specific vector databases), pricing, commercial SLAs unless later attached, and detailed API schemas (those belong in design documents). Legal interpretation of regulations remains with counsel; this document states **system obligations** and evidence hooks only.

**Assumptions:** Multi-tenant SaaS posture; organizations connect approved knowledge sources; voice and web channels share a logical agent platform with channel-specific adapters; workflow semantics align with the separate workflow engine architecture reference in this repository where deeper execution detail is required.

### Document outline

1. **Part A - Introduction and framing** - first-person objectives and scope commitments  
2. **Architectural principles** - durable invariants  
3. **System context, actors, and trust boundaries** - logical view and trust-zone placeholder  
4. **Part B - Core platform architecture**  
5. **Part B1 - Agents** (definitions, taxonomy, thoughts/decisions, Agents as a Service)  
6. **Part B2 - Guardrails and alignment**  
7. **Part B3 - Agent memory architecture** (AgentMem, graph semantics, MemNode vs KnowledgeNode)  
8. **Part B4 - Organizational knowledge architecture** (knowledge graphs, regions, triggers, hybrid retrieval, Knowledge as a Service)  
9. **Part B5 - Workflow architecture** (durability, orchestration, interruptions)  
10. **Part B6 - Workflow orchestration runtime architecture** (multi-actor orchestration, durable execution, scheduling)  
11. **Part B7 - Agent execution runtime architecture** (control plane vs data plane, guardrails, runtime topology)  
12. **Part B8 - Knowledge and ingestion architecture** (pipeline into graph-ready representations; complements B4)  
13. **Part B9 - Multimodal orchestration and voice-led interaction model**  
14. **Part C - Architecture requirements and other considerations**  
15. **Part D - Evolution, risks, and appendices**

#### ARCH1. Platform architecture specification

This document is the **approved canonical architecture** for the Askable by Gentic AI platform. Downstream design documents, build plans, and ADRs **must not** contradict it without an explicit ADR and coordinated updates to dependent specs. Changes after approval require a **version bump** in **Document history** and reviewer sign-off.

---

## Part A - Introduction: Askable by Gentic AI Platform Overview 

We are building **Askable by Gentic** as a voice-led agentic platform for **sales and customer support**: expert-style agents that hold structured conversations, execute predefined and adaptive workflows, retrieve grounded knowledge at low latency, and coordinate with one another under explicit guardrails. The platform must support **real-time** interaction (notably voice) while remaining safe, auditable, and operable at multi-tenant scale.

**Primary purpose of this architecture** is to align engineering, security, and compliance on **subsystem boundaries**, **non-functional requirements**, and **reviewable guarantees**-so that detailed design documents can implement the platform without collapsing policy, retrieval, memory, and orchestration into a single undifferentiated “LLM service.”

**Primary objectives** for this specification are:  
(1) To establish comprehensive definitions for **agents and workflows**-including explicit agent attributes (roles, policies, and memory semantics), structured workflow formulations, and the implementation of a resilient **management plane** to enable configurable lifecycle control and governance of agents;  
(2) To create advanced **knowledge representations** that systematically organize organizational data and optimize it for agentic retrieval, enabling secure, efficient, and authorization-aware access;  
(3) To deliver a **high-performance agent execution environment** that empowers collaborative agents to achieve durable objectives without state loss across partial failures, enforces strict tenant isolation, encompasses **orchestration logic for complex task execution**, separates control and data planes, and prioritizes policy-over-capability ordering to prevent harmful, non-compliant, or cross-tenant data exposure;  
(4) To ensure **decisions are backed by attributable evidence**-retrieval provenance, workflow branches, and retained explainability artifacts suitable for review;  
(5) To implement a **real-time ingestion pipeline** that enables rapid intake of organizational data into graph and vector-based knowledge structures, supporting high-speed, secure, and authorization-scoped ingestion with traceability and explainability guarantees.
We are building Askable by Gentic as an AI platform where multiple agents can collaborate, reason, and act toward user and business goals in voice-led sales and customer support contexts. We must support low-latency interactions, durable workflow execution, and policy-governed autonomy while preserving tenant boundaries and auditability.

The initial objectives are to: (1) define platform-level responsibilities and negative scope per subsystem; (2) establish durable execution and traceability expectations for thoughts, actions, reasoning, and decisions; (3) codify separation between control-plane coordination and data-plane movement; and (4) set the baseline architecture requirements for scale, security, compliance, responsible AI, documentation discipline, and testability.

The sections below follow the domain core first (agents through orchestration), then mandatory cross-cutting concerns (scale, security, compliance, responsible AI, documentation, testability), then closure and appendices.

## System context, actors, and trust boundaries

External actors include **end customers** (voice and web), **business administrators** configuring agents and knowledge, **internal operators** running the platform, and **integrations** (telephony, CRM, ticketing, calendars, enterprise identity). Trust boundaries exist between **customer content** and **platform telemetry**, between **tenants**, and between **human administrators** and **autonomous tool execution**.

At a system level, trust boundaries exist between:

- tenant-isolated customer data and shared platform telemetry,
- runtime execution contexts and external tool/integration boundaries,
- user-visible responses and internal thought/decision traces,
- privileged administrative controls and business-operator controls.

The architecture must preserve identity context across all boundaries (tenant, user, thread, session, and agent where applicable), and every cross-boundary action must remain observable and reviewable.

The logical view below situates the **agentic core** between real-time interaction modalities and backend capabilities (events, workflows, knowledge, tools). It is normative for **naming** and **dependency direction**; physical deployment is a separate view.

![High-level agentic system: realtime interactions, core cognitive and governance blocks, and supporting subsystems](./assets/Askable_Gentic-AgentFoundation-31631446-5d9d-48a0-8b56-4006100c559b.png)

*Figure: Realtime interactions feed the agentic system; the core combines operational elements (traits, decisions, workflows, thoughts, knowledge) with governance (principles, rules, values, guardrails, context). Events, workflows, agent knowledge, and tool chains attach at explicit subsystem boundaries.*

<!-- DIAGRAM PLACEHOLDER: Trust zones and data classes - show customer PII, tenant configuration, model prompts, knowledge corpora, audit stores, and which zones may communicate under which policy gates -->

A reviewer must be able to prove from the eventual trust-zone diagram **which paths carry customer content**, **where redaction or minimization applies**, and **where cross-tenant aggregation is forbidden** versus permitted only under statistical and contractual constraints.

## Architectural Principles

| # | Principle | Description |
|---|-----------|-------------|
| 1 | **Explicit Separation of Concerns** | Strong boundaries isolate agent definitions, workflow orchestration, memory/knowledge, policy, and runtime. Subsystems avoid monolithic or hidden dependence. |
| 2 | **Principle-Over-Policy, Policy-Over-Implementation** | Architectural principles (e.g., no cross-tenant leakage, decision traceability) supersede downstream policy and implementation trade-offs. Policies and technical choices must not contradict platform principles. |
| 3 | **Multi-Tenancy and Strong Isolation** | By default, all customer, agent, and knowledge objects are tenant-scoped and isolated. Shared components (e.g., models, tools) enforce regional and tenant boundaries, with privileged accesses fully auditable. |
| 4 | **Transparent Orchestration and Auditable Execution** | Agent actions, knowledge access, and workflow branches produce durable, attributable logs and explainability records at key trust boundaries, supporting review and compliance. |
| 5 | **Deterministic and Recoverable Workflows** | Workflow orchestration is built to be safe across interruptions; partial failures never corrupt agent or memory state. Resumability and audit trails are architectural requirements. |
| 6 | **Voice-Led, Real-Time Responsiveness** | All platform interactions must meet low-latency voice requirements, using architectural strategies (pre-fetch, streaming, stateful sessions) that uphold security and traceability. |
| 7 | **Composable, Policy-Aligned Extension** | Agents, tools, and integrations are only added through policy-abiding composition, ensuring all extensions respect security and governance from the outset. |
| 8 | **Evidence-First Knowledge and Retrieval for Explainable AI** | Knowledge ingestion and retrieval are attributable and immutable as evidence. Retrieval for agent reasoning must always be source- and scope-attributed for full explainability. |
| 9 | **Least Privilege and Observability at Boundaries** | Subsystems and APIs default to least privilege, with all cross-boundary actions observable, rate-limited, and auditable; no implicit trust across tenant, execution, or admin boundaries. |
| 10 | **Secure by Default, Evolvable by Design** | Identity, cryptography, memory, and policy primitives are secure by default, supporting regulatory overlays and architectural evolution (new agents, knowledge forms) without violating principles. |

These principles govern **all subsystems** of the Askable by Gentic platform and form non-negotiable architectural requirements. Any exception must be formally reviewed and justified against these durable invariants.





---

## Part B - Core Platform Architecture

### B1. Agents -- configurable, value-oriented expert systems with governance controls

Agents are **expert systems** grounded in organizational knowledge, governed by explicit definitions, and capable of **agentic execution** through workflows and tools. A **Gentic Agent** is the composition of **agent definition**, **memory**, **knowledge linkage**, and **workflows**, under organizational guardrails.

This subsystem defines the architectural contract for how agents are declared, governed, and operated in Askable by Gentic. Agent definitions must remain deterministic, versioned, and auditable across tenant boundaries. They are configuration artifacts that shape runtime behavior; they are not runtime logic engines by themselves.

The following figure summarizes how **system principles**, **agent values**, **knowledge**, and **long-term context** interlock as first-class configuration, not as afterthought prompts.

![Four pillars: system principles, agent values, agent knowledge, long-term context](./assets/Askable-Gentic-Agents-75c5f29f-0ae2-4aeb-b86a-1cc55458657c.png)

*Figure: Principles and values constrain behavior; knowledge and memory supply factual grounding and continuity.*

**System principles** define non-negotiable platform invariants that an agent must obey regardless of role or channel. They set hard boundaries for safety, compliance, and tenant isolation, and act as the final architectural guardrail when lower-level policies conflict.

**Agent values** shape judgment style and behavioral priorities within allowed policy boundaries. Values guide how an agent balances outcomes such as helpfulness, caution, and escalation, so behavior remains consistent and reviewable across interactions.

**Agent knowledge** anchors responses and actions in organizationally trusted sources and explicit provenance. Knowledge linkage must preserve source attribution and scope constraints so the agent can explain why it acted and what evidence it used.

**Long-term context** preserves durable continuity across sessions without collapsing tenant or user boundaries. It allows agents to apply prior preferences and learned interaction signals in a controlled way while keeping retrieval and retention policy-compliant.

Agent definitions must include role, policy bindings, traits, tool capability boundaries, workflow attachments, and explainability controls. Governance controls must enforce policy-before-capability. Runtime execution must reject invalid or out-of-policy definitions rather than attempting unsafe best-effort operation.

Negative scope: this subsystem must not own workflow scheduling internals, low-level memory graph traversal algorithms, or connector-specific integration implementations. Those belong to dedicated core sections and their linked design documents.

#### B1.1 Definition boundaries that preserve portability and control

Agent definitions must be declarative and portable across environments (development, staging, production) without semantic drift. Every mutable definition object must be versioned and attributable to an actor (human or system) with change context.

A definition must separate architectural intent from design detail:

- Architecture layer: what an agent is allowed to do and under which policy envelope.
- Design layer: how each subsystem validates, stores, compiles, and executes those definitions.

The architecture must require compatibility rules between definition versions to prevent silent runtime breakage when policies, traits, tools, or workflow bindings evolve.

#### B1.2 Value-set agents - defining values to govern judgment

Value-set agents are agents whose judgment envelope is explicitly constrained by principle and policy definitions. Values must be represented as machine-evaluable constraints and human-readable governance declarations so audit and operations teams can trace why an action was allowed, blocked, or escalated.

#### B1.3 Agent taxonomy

The platform recognizes two primary architectural agent types:

- **Application Agents** are customer-facing agents that directly handle business journeys such as sales and support. They must prioritize user safety, interaction quality, policy compliance, and explainability for externally visible outcomes.
- **System Agents** are internal agents orchestrated by workflows and platform services to execute bounded subtasks. They must prioritize deterministic execution, least privilege, operational safety, and auditable machine-to-machine behavior.

###### Application Agents - subcategories

| Subcategory | Responsibilities | Interaction medium | Governance emphasis | Example |
|-------------|------------------|--------------------|---------------------|---------|
| **Sales engagement agent** | Qualification, product guidance, objection handling, and conversion-supporting actions under policy | Voice, chat, API-assisted channels | Offer/policy conformance, disclosure correctness, decision traceability | Inbound product advisor agent |
| **Customer support agent** | Case triage, troubleshooting flows, refund/status guidance, and escalation routing | Voice, chat, support widget, API response paths | Resolution safety, policy adherence, escalation correctness | Order support agent |
| **Account success agent** | Onboarding guidance, renewal assistance, usage nudges, and customer education | Voice follow-up, chat, scheduled outreach | Consistency of advice, preference-safe personalization, auditable recommendations | Renewal readiness assistant |

> **Note:** This is not an exhaustive list of agent types. For a complete and authoritative list, refer to the `agent-types` documentation corresponding to the release version.


###### System Agents - subcategories

| Subcategory | Responsibilities | Interaction medium | Governance emphasis | Example |
|-------------|------------------|--------------------|---------------------|---------|
| **Workflow execution agent** | Executes structured workflow steps, validates preconditions, and reports deterministic outcomes | Internal workflow runtime interfaces | Determinism, idempotency, retry safety, bounded side effects | Step executor agent |
| **Knowledge processing agent** | Normalizes sources, enriches metadata, and proposes knowledge graph updates | Ingestion and post-processing pipelines | Source provenance, change governance, authorization-scoped updates | Knowledge normalization agent |
| **Supervision and policy agent** | Reviews risky branches, applies policy checks, and triggers escalation/handoff | Internal review channels and control-plane events | Risk gating, policy enforcement, explainability completeness | Policy-review agent |
| **Operations and scheduler agent** | Handles deferred jobs, scheduled tasks, and operational maintenance routines | Scheduler events, admin workflow channels | Administrative boundary controls, audit integrity, tenant-safe execution | Scheduled reconciliation agent |

#### B1.4 Thoughts, actions, reasoning, and judgment

Agents must produce traceable records for thought intent, action execution, reasoning references, and judgment outcomes. The architecture must preserve the distinction between internal deliberation artifacts and customer-visible responses, while ensuring both are reconstructable for governance and incident analysis.

Judgment must be policy-grounded and evidence-attributed. Where an agent chooses between alternatives (for example escalation versus autonomous response), the architecture must require durable decision records with policy and evidence pointers. These records are mandatory architecture outputs; generation strategy and storage optimization are design concerns.

##### Agent thoughts (thought guidance)

Agents must be configured by default to think with a budgetable configuration and to create thought traces. The system must also allow an administrator to train agents to think better by providing guidance artifacts tied to policy and operational contexts.

**Thought guidance** is configurable content-principles, feedback, and situation-specific hints-that shapes how an agent reasons without replacing guardrails. Thought guidance must be managed (versioned, attributable), traceable (linked to sessions and workflow steps), and explainable in the same sense as other explainability artifacts: a reviewer must be able to see which guidance version was active when a trace was produced.

##### Agent decisions (auditing and configurability)

Decisions that materially affect users (for example differential discounts or offers) must be auditable and traceable, including enough structured context to answer questions such as why one user received a twenty percent discount while another received only an upsell path.

Whether every decision dimension is customer-configurable versus model- or policy-derived is a product and governance choice; the architecture must support configurable decision policies where the business requires them, and must support feedback loops (human labels, outcome signals) feeding evaluation and optional policy updates without bypassing change control.

##### Self-learning agents and the learnings namespace

Where self-learning is enabled, what an agent has learned must be materialized in a dedicated `.learnings` namespace (or equivalent file-backed artifact) visible to Askable/Gentic administrators, not blended invisibly into weights alone.

Each learning entry should carry audit traces and reasoning references (how, when, what was learned, and source pointers such as conversation ids, documents, or aggregate statistics as permitted). What agents may learn-versus what remains frozen until an admin approves-must be governed by tenant policy and regional constraints; unresolved policy detail is listed under open questions.

#### B1.5 Agents as a Service - management, governance, explainability, and logs

Agents as a Service establishes centralized control for agent lifecycle management in a multi-tenant platform. The service must expose consistent control points for registration, policy binding, lifecycle state transitions, and deactivation.

Governance controls must include:

- tenant-scoped policy enforcement;
- role- and capability-scoped access controls;
- immutable audit trails for definition and policy changes;
- explainability event contracts for major runtime decisions;
- execution log contracts that correlate agent actions with workflow, session, and tenant contexts.

Execution logs must be structured, queryable, and correlation-ready across subsystems. Explainability and logging contracts must remain architecture-level invariants, while log schemas, storage partitioning, retention tuning, and query implementations belong in design.

**Design Doc Link:** [`Agent Definitions and Governance - Detailed Design`](./design-docs/B1-Agent-Definitions-and-Governance-Design.md)

### B2. Guardrails and Alignment

Guardrails and alignment define how Gentic agents remain safe, value-centered, and contextually appropriate when autonomy increases. Alignment is not a single model-tuning objective; it is an operating system for agentic behavior that combines organizational principles, value sets, cultural context, and enforceable runtime constraints.

At architecture level, Gentic must support organization-controlled alignment definitions and enforcement conditions as first-class artifacts. The platform must provide governance interfaces where organizations can define what agents **must do**, what agents **must not do**, and how agents should resolve sensitive trade-offs when human judgment would ordinarily dominate.

Negative scope: this section does not prescribe training techniques, model fine-tuning mechanics, or prompt-engineering templates. Those are design and implementation concerns and belong in the linked design document.

#### B2.1 Alignment in AI @ Gentic workflows

Automated workflows will encounter moments where an AI agent may choose differently from a subject matter expert human. The architecture must therefore model alignment as an explicit contract: expected behavior under policy, expected behavior under uncertainty, and expected escalation paths when the system cannot satisfy both task goals and human-value constraints.

Alignment must incorporate contextual dimensions such as geography, audience sensitivity, cultural norms, and risk class of the decision. For complex mixed-context scenarios (for example in sensitive scenarios involving gender, race, and other such sensitive subjects), the system must require decision ordering policies and empathy-aware response constraints rather than leaving ordering to unconstrained generation. Aligment must ensure that in all such sensitive scenarios, agent generations and actions must align with that of an SME human by also considering contextual dimensions.

#### B2.2 Principle alignment, value alignment, and cultural alignment

Principle alignment defines non-negotiable behavioral boundaries rooted in organizational principles. Value alignment defines preference ordering for what should be optimized when multiple valid actions exist. Cultural alignment defines contextual appropriateness for language, tone, sequencing, and sensitivity in region- and audience-specific settings.

These alignment dimensions must remain externally configurable and versioned, not buried in opaque model behavior. Agents must be able to explain which principle/value/alignment profile influenced a decision path.

#### B2.3 Critical guardrails and governing principles

| Guardrail / Principle | What the system must define | Enforcement expectation | Reviewer-verifiable outcome |
|-----------------------|-----------------------------|--------------------------|-----------------------------|
| **Policy-before-capability** | No tool call, retrieval action, or external side effect before policy evaluation | Runtime pre-action gate | Out-of-policy action attempts are denied and logged |
| **Harm and unacceptable behavior boundaries** | Explicit unacceptable action classes and response prohibitions | Hard deny + escalation | Prohibited outputs/actions are blocked deterministically |
| **Value-centered workflow behavior** | Value priorities for fairness, dignity, and sensitive handling | Decision policy layer | Decision traces show value profile used |
| **Cultural appropriateness controls** | Region/audience-aware language and sequencing constraints | Alignment profile evaluation | Responses follow configured cultural constraints |
| **Empathy and humanitarian framing** | Required empathy markers and welfare-first constraints for sensitive contexts | Response policy + quality gate | Sensitive scenarios show humane-first ordering in traces |
| **Principle-constrained autonomy** | Maximum autonomy level by task/risk class | Dynamic guardrail strictness | High-risk tasks trigger stricter controls/escalation |
| **Escalation and human override** | Mandatory handoff conditions and override rights | Supervisor/human-in-loop gateway | Escalation events are visible and attributable |
| **Decision explainability and auditability** | Structured decision records with principle/value references | Explainability emitter contract | Differential outcomes can be reconstructed and justified |
| **Alignment profile governance** | Versioned templates for organizational alignment parameters | Change control + approvals | Active profile version is queryable per interaction |
| **Continuous alignment feedback loop** | Human labels/outcome feedback ingestion with bounded update policy | Governed policy update workflow | Updates occur through reviewed changes, not hidden drift |

#### B2.4 Alignment parameterization and strictness model

The architecture must support templated alignment parameters that organizations can configure by tenant, geography, audience segment, and workflow context. Guardrails must support both coarse strictness levels (low/medium/high) and custom organization-defined rules for unacceptable behavior.

Strictness must be composable. A low-risk workflow may run under medium strictness, while a high-risk workflow in a sensitive domain must automatically elevate strictness and reduce autonomous action latitude.

#### B2.5 Guardrails + Alignment operating model

In Gentic architecture, **(Alignment + Guardrails) = Trusted Autonomy = Gentic agents**. Guardrails define preventive mechanisms to avoid unacceptable outcomes by setting operational boundaries; alignment defines the preferred and contextually appropriate action among acceptable options.

This distinction is essential for future-proof extensibility. As new modalities, regions, and regulated domains are added, organizations must be able to evolve alignment and guardrail definitions without re-architecting runtime foundations.

**Design Doc Link:** [`Guardrails and Alignment - Detailed Design`](./design-docs/B2-Guardrails-and-Alignment-Design.md)

### B3. Agent memory architecture (short-term, long-term, graph semantics)

Agent memory architecture defines how an agent preserves continuity, retrieves relevant prior context, and learns safely over time. This subsystem must provide low-latency retrieval for active conversations, strict tenant/user isolation, and policy-governed aggregation for collective learning.

#### B3.1 Agent Memory

**AgentMem** is the performant memory layer for Gentic agents. It must support two memory forms: **short-term memory** for immediate conversation state and **long-term memory** for distilled facts, preferences, outcomes, and learned insights.

Memory architecture must preserve three invariants. Isolation is non-negotiable. Retrieval must be fast enough for realtime agent interactions. Learning must remain auditable and policy-bound.

![MemGraph: query trigger, loudest node, secondary nodes, retrieval cycle](./assets/Askable_Knowledge_Mem_Graph-8a70d2c7-357b-409e-bf40-73c256099121.png)

*Figure: Query-triggered activation surfaces a loudest memory path, then expands to secondary related nodes while preserving inactive regions outside retrieval scope.*


Negative scope: this section does not define storage engine internals, embedding model selection, or index-implementation details; those belong in the linked design doc.

#### B3.1.2 All you need is Memory

Memory is the continuity substrate across sessions and workflows. Agents must be able to retrieve user-level preferences, prior outcomes, and interaction-specific facts without re-deriving them from raw transcripts on every turn.

The architecture must support:

- **Low-latency keyed reads** for space-scoped memory access (target class: ~5-10 ms order for hot-path reads).
- **Sub-second QnA-style memory queries** for user-scoped retrieval.
- **Graph-mode retrieval queries** in a bounded latency envelope suitable for conversational turn-taking (target class: ~200-300 ms order).
- **Asynchronous write-to-link updates** so memory adds can trigger workflows and relational graph updates without blocking critical response paths.

Illustrative interface shape (non-binding API standard):

`mem.get(space-name, agent-id, user-id, { optional config })`  
`mem.query(space-name, agent-id, user-id, { q: "What was the price quoted to the user?" })`  
`mem.query(space-name, agent-id, user-id, { q: "...", retrieval: { mode: "graph", depth: 5, strategy: "related" } })`

Memory must be partitioned into explicit **spaces**, and agent access must be space-assigned. Architectural identity for a space must include at minimum **space-name**, **tenant-id**, and **user-id** context; shared or cross-agent scopes must remain policy-gated and auditable.

#### B3.1.3 Memory is a Graph
##### B3.1.3.1 Memory as a graph, not a chronological tape

A differentiating constraint: agent memory **must not** be modeled solely as a **sequential chronological list**. A **MemGraph** query **must** return **nodes** and **weighted** relationships ranked by **relevance** (and, where configured, **recency**), with traversal depth and activation rules explicit. Two node classes participate in retrieval:

- **User memory** - what the agent retains from prior interactions **with this user** (isolated per compliance rules).
- **Collective memory** - anonymized patterns from **similar conversations** and outcomes across the agent’s lifetime, usable only under aggregate governance.

#### B3.2 MemNode versus KnowledgeNode

Gentic memory graphs use two primary node types: **MemNodes** and **KnowledgeNodes**. MemNodes are the foundational units of conversational memory, capturing short-term and long-term interaction signals with retrieval-oriented tags and contextual attributes.

KnowledgeNodes are a **specialized type of MemNode** designed for grounded, provenance-aware retrieval. They extend the base memory model with stronger source lineage, richer metadata for knowledge access patterns, and governance constraints suitable for durable organizational knowledge use.

| Aspect | **MemNode** | **KnowledgeNode** |
|--------|-------------|---------------------|
| Origin | Created **during and after** conversations, often via **memory workflows**; indexed into short- or long-term regions. | Created primarily during **knowledge ingestion**; **may** also be minted from **memory post-processing** when patterns warrant. |
| Grounding | Episodic and interpretive; tagged for retrieval. | **Grounded** organizational facts; **must** carry **source** provenance. |
| Relationship to MemNode | Baseline memory primitive. | **Specialized MemNode** with **additional** tags, context, and metadata optimized for retrieval. |
| Latency posture | Writes follow conversational cadence; async graph repair **may** trail. | Ingestion path **should** favor **lower write latency** than conversational MemNode fan-out where product SLOs demand it. |

**MemNode** fields and tags **must** support query-time filters, including **location** (where created), **time**, **conversational context**, and **post-processed retrieval tags**. **Recency** and **relevance** scores **must** influence ranking. **Reinforcement** is modeled via **access counts** (or equivalent): frequently retrieved nodes strengthen **reinforced memory regions**; low-count nodes **may** be **evicted** per **tenant storage policy**. A **monitor** **may** **repress** nodes (for example toxicity or compliance flags) so they do not surface despite graph adjacency.

**Memory links** connect nodes; during retrieval, links **activate** according to **configured depth** and **session context**, not merely static adjacency.

**V2 multimodal MemNodes (roadmap):** memory nodes **should** support **visual and audio associations** (for example photographic or interaction-state snapshots) and **may** be **activated** by multimodal cues, not only text. Retrieval **may** return visual artifacts with textual descriptions; privacy and retention rules **must** apply to media as strictly as to text.

**Knowledge links** for organizational knowledge are created during **ingestion** and connect subgraphs according to **retrieval-oriented** criteria; they are part of the knowledge graph surface but **must** remain subject to **authorization at query time**.

The **MemGraph** figure above conveys **query-triggered activation**, **loudest** (primary), **second- and third-ranked** bright nodes, lighter activated neighbors, and **greyed inactive** nodes-binding the informal “loudness” metaphor to **relevance-ranked activation** reviewers can test.

#### B3.3 Individual memory isolation and collective memory learning

An agent’s memory must combine **individual isolated user memory** with **anonymized collective memory learnings**. Per-user memory must never cross tenant or user boundaries. Collective learning outputs must be anonymized, policy-reviewed, and regionally compliant.

![Individual isolated memory versus anonymized global collective memory](./assets/CollectiveMemory-739fbf93-2f58-4d05-9590-1cf6d9c21730.png)

*Figure: Memory retrieval fuses user-isolated state with anonymized collective learnings under policy constraints, without exposing identifiable cross-user data.*

Use case framing: for a query like “What is the best billing option for me?”, retrieval may combine user-specific history with aggregate anonymized outcome trends (for example upsell conversion tendencies), but must preserve non-identifiability and disclosure constraints.

#### B3.4 Hybrid knowledge retrieval versus memory retrieval

**Knowledge retrieval** **must** support a **hybrid** strategy: a **top-n** slice from the configured knowledge index plus **graph activation** driven by **depth** parameters (how far triggers propagate) and **breadth** constraints (min/max graph distance for included nodes). **Memory retrieval** is typically **depth-first** from seed nodes: the **loudest** memory **should** expand to surrounding nodes; each successful read **reinforces** the node. **Secondary regions** **may** open only when the **quality score** of the initial traversal crosses a threshold. Both algorithms **must** be **tenant-configurable**; a **memory monitor** **may** suppress nodes regardless of score.

#### B3.5 Memory workflows and promotion to knowledge

Each new durable memory **should** enqueue a **memory workflow**-post-conversation processing that distills **new facts**, **preference updates**, **outcome labels**, and **timestamped summaries**. Workflows **may** also compute **persona mapping** (how style affects outcomes) and feed **collective** statistics when anonymization passes.

**Realtime memory access** during an active turn **must** be supported for quality and outcome optimization (for example recalling prior topical threads such as sports only when policy and relevance allow).

**Memory → knowledge:** for **self-learning** agents, repeated conversational patterns, explicit user corrections, or high-confidence extractions **may** mint or update **KnowledgeNodes** or organizational graph elements through **governed** promotion pipelines-never silently bypassing **source tagging** and **approval** where the tenant requires it.

#### B3.6 Memory spaces, identifiers, and access rules

Memory **must** be partitioned into **spaces**-compartments an agent **may** access only if assigned. A space **must** be addressable with stable identity; architecturally we express this as **`space-name`**, **`tenant-id`**, and **`user-id`** (and **agent-id** where needed for shared versus per-agent partitions). Example shape (illustrative, not a binding API standard):

`mem.get(space-name, agent-id, user-id, { optional config })`  
`mem.get("agent-name:conversations:summary", "askable-sales", "karthik-bacherao", { recent: 5 })`

**Latency targets (architecture-level SLOs to validate in design):**

| Operation class | Target (indicative) | Notes |
|-----------------|---------------------|--------|
| **Hot path space read** | **5–10 ms** order for small keyed reads (preferences, facts, compact summaries) | Supports realtime dialog turns. |
| **Natural-language QnA over user memory** | **Sub-second** for typical queries | Bounded payload; may use pre-indexed projections. |
| **MemGraph query** | **200–300 ms** for graph-mode retrieval with depth and strategy | Example: `mem.query(..., { retrieval: { mode: "graph", depth: 5, strategy: "related" } })`. |

**Indexed similarity:** spaces **must** support **semantic or embedding-backed similarity** queries so that paraphrases (for example “rode a bike in Chennai by the beach” versus “drove a convertible on US 1 by the beach”) **can** surface related memories when scores exceed configured thresholds; results **must** be sortable by **relevance and recency**.

**Mem add** paths **must** optionally **trigger workflows** and **asynchronous** relational updates to the graph, completing within a **tenant-configured window** or surfacing **degraded-read** semantics explicitly-never silent loss of durability guarantees.

#### B3.7 Schema evolution on Mem and Knowledge nodes

The graph **must** tolerate **schema evolution**: when **MemNode** or **KnowledgeNode** retrieval sections change, the platform **must** support a **full traversal** (or equivalent batch reprojection) to **re-tag** or **reshape** nodes per new schema definitions. Such migrations **must** be **versioned**, **resumable**, and **observable** for blast-radius control.

#### B3.8 Caller agent example (scheduling and inference)

A **caller** (or outbound voice) agent **may** read **user-stated call windows** from memory first; if absent, it **may** infer windows from a **callee profile** built only from **permitted** attributes (for example age band, location tier, profession category, income band, education-each subject to consent and regional law). **Collective memory** **may** supply **anonymized** acceptance patterns (“senior software engineers in India…”); such statistics **must** remain non-identifying. Learned preferences **must** land in **user preference** spaces with full auditability.

Negative scope: memory **must not** substitute for **authorized knowledge retrieval** from organizational sources; it **should** store **references** and **summaries** with clear lineage where decisions depend on them.

#### B3.9 Memory workflows, reinforcement, and memory-to-knowledge promotion

Each durable memory add may trigger a **memory workflow**. Workflows should distill conversational outputs such as new facts, updated preferences, outcomes, and timestamped summaries. They may also produce persona-linked outcome learnings where policy allows.

**Reinforcement** in memory is the controlled increase of retrieval influence for nodes and links that repeatedly prove relevant during real interactions. Reinforcement signals (for example access frequency, successful outcome association, and repeated retrieval across similar contexts) must update ranking weights over time, while preserving policy constraints and avoiding runaway bias.

Reinforcement must not be an unbounded “popularity boost.” The architecture should require decay windows, quality thresholds, and suppression controls so stale or low-quality nodes do not dominate retrieval simply because they were accessed often. Reinforcement updates must be auditable and attributable so reviewers can explain why a memory path became “louder” for a given query class.

Realtime memory access during active conversation must be supported so agents can improve answer quality and outcomes without violating latency or policy constraints.

Self-learning promotion from memory patterns to knowledge must be governed through explicit policy gates and auditable transitions. Promotion criteria and validation mechanics are design concerns and are defined in the linked design doc.

#### B3.10 Multimodal memory (v2 architectural direction)

Memory nodes should evolve to support multimodal associations (text, audio, visual state descriptors) where product and policy permit. Retrieval may return multimodal artifacts with textual summaries, and activation may be triggered by non-text cues.

Multimodal memory remains subject to the same isolation, retention, and explainability obligations as text memory. No modality is exempt from governance.

**Design Doc Link:** [`Agent Memory Architecture - Detailed Design`](./design-docs/B3-Agent-Memory-Architecture-Design.md)

### B4. Organizational knowledge architecture - agent knowledge graphs, retrieval, and graph-native grounding

Structuring an organization’s knowledge sources into **explicit knowledge graphs** is central to producing **accurate, relevant, and grounded** agent responses when sources are **interlinked**, **time-dimensioned or versioned**, and **heterogeneous in format**. Retrieval-augmented patterns can improve recall when combined with hybrid indexing, but **graph-native retrieval** must remain the architectural backbone for **maintainable extensibility**, **clear provenance**, and **inspectable organization of how facts relate and how subgraphs are activated** for a query.

This subsystem defines how tenant-scoped organizational knowledge is represented, queried, and grounded. It must enforce **authorization at query time**, **region-scoped activation**, and **evidence attribution** for every grounding path. It must not subsume conversational **memory** semantics (see `B3`) or **ingestion pipeline mechanics** in full detail (see `B8`); those remain adjacent concerns with explicit contracts.

![Knowledge regions: triggers versus static links; activated subgraph](./assets/Askable-Gentic-Knowledge-Graph-cedeabe2-b6ec-4a0e-bb33-fe876bb0718d.png)

*Figure: Static knowledge links define the graph; query-time **knowledge triggers** activate one or more **knowledge regions**; only **activated regions** may participate in grounding for that query.*

#### B4.1 Graph semantics - regions, links, triggers, and activation boundaries

**Knowledge regions** are logical groupings of **knowledge nodes** that share a coherent scope (for example a product line, policy corpus, or operational domain). Each region must expose a **regional summary** (or equivalent bounded digest) so planners and retrievers can reason about region relevance without materializing the entire subgraph on every query.

**Knowledge links** connect nodes and carry typed relationships (for example hierarchical, temporal, causal, or reference edges). Links exist independently of any single query; they define durable topology and traversal constraints.

**Knowledge triggers** are query-driven activation paths: an incoming query may **fire** one or more links and thereby **activate** additional nodes and regions beyond an initial seed set. Accessing a node must deterministically apply trigger rules under policy, depth, and breadth limits.

**Activated knowledge regions** are the **only** subgraphs eligible as **grounding inputs** for that knowledge query. Inactive regions must remain unreachable to the model for the current retrieval operation, preserving latency budgets and reducing hallucination risk from unscoped context.

#### B4.2 Query, retrieval, hybrid activation, and schema evolution

**Knowledge retrieval** must support a **hybrid** strategy: a bounded **top-n** slice from the configured index (or equivalent ranked projection) combined with **graph activation** driven by **depth** parameters (how far triggers propagate along links) and **breadth** parameters (minimum and maximum graph distance or fan-out between retrieved nodes). Depth and breadth must be tenant-configurable and policy-bounded.

Schema evolution for knowledge (and aligned **MemNode** / **KnowledgeNode** retrieval sections) must be supported: when retrieval-oriented schema definitions change, the platform must support a **full-graph traversal** or equivalent **batch reprojection** to re-tag or reshape nodes under version control, with **resumable** migrations and **observable** blast-radius controls.

#### B4.3 Knowledge as a Service - lifecycle, governance, and operational boundaries

**Knowledge as a Service** is the architectural surface for registering sources, scheduling refresh, versioning corpora, running **post-processing workflows** (enrichment, de-identification tagging, link inference, quality gates), and exposing **authorized retrieval** to agents and workflows. Organizations must be able to define **what** is trusted, **how often** it is refreshed, and **who** may attach knowledge collections to which agents.

**Knowledge agents** (system-scoped agents) may **propose** updates from trusted connectors or approved documents; whether updates apply **autonomously** or require **human approval** must be a **tenant-controlled** mode with audit trails. **Self-learning** from conversational patterns into organizational knowledge must remain **governed** and must not bypass provenance and change-control obligations.

Cross-cutting concerns (security, compliance, responsible AI) apply at every retrieval boundary; depth is deferred to Part C and to the linked design document.

**Design Doc Link:** [`Organizational Knowledge Architecture - Detailed Design`](./design-docs/B4-Organizational-Knowledge-Architecture-Design.md)

### B5. Workflow architecture (durability, orchestration, interruptions)

When a customer asks for “the same outcome every time we run this playbook,” the brittle path is to bury branching and retries inside ad hoc agent prompts. The durable path is to treat **multi-step work** as a first-class, **tenant-governed** execution contract: explicit steps, explicit transitions, explicit failure semantics, and **interruptibility** without corrupting state. This subsystem owns that contract end to end-from **human-readable managed definitions** through **durable instances** to **auditable step traces**-while remaining orthogonal to **how** each step invokes models or tools (that contract lives primarily under `B6`).

We must not conflate **workflow orchestration** with **agent personality or values** (`B1`), with **graph retrieval semantics** (`B4`), or with **ingestion mechanics** (`B8`). Workflows **coordinate** those capabilities; they do not replace their isolation or provenance rules.

#### B5.1 Agent workflows as the foundation for predictable execution

A **workflow** is an ordered (or explicitly cyclic) **control structure** describing the steps an agent or agent ensemble takes to complete a **task** or **business objective**: sequential paths, conditional branches, bounded loops where product policy allows, and defined handoffs. Each **workflow instance** must be **durable**: partial failures, process restarts, and deliberate pauses must not lose progress beyond what the definition allows.

**Skills** and **workflows** solve different layers of the problem and must remain architecturally distinct. A **skill** is a **narrow, reusable capability boundary**-typically a guarded operation with a stable contract (inputs, side-effect class, authorization scope) that an agent may invoke one call at a time. A **workflow** composes skills, retrievals, approvals, and internal system steps into a **longer-horizon plan** with **explicit state**, **retry policy**, and **supervision hooks**. Skills answer “what atomic thing may we do safely?” Workflows answer “in what order, under what guards, and with what recovery, do we pursue this outcome?”

A differentiating posture for the platform is **managed workflows**: workflow definitions that **business administrators** can **inspect and edit** as **plain-text documents** (for example Markdown files checked in or published through the product’s management plane), rather than only as opaque compiled graphs hidden from operators. Those definitions must remain **versioned**, **diffable**, and **attributable** so change control and audit reviewers can reason about behavioral drift the same way they reason about policy changes.

Every **workflow step** must support a common set of operational properties at architecture level:

- **Observable:** emit structured step events and propagate correlation identifiers shared across runtime, workflow, and retrieval boundaries.
- **Explainable:** retain decision material sufficient for reviewers to reconstruct why a branch was taken, not only that it executed.
- **Recoverable:** apply explicit retry behavior and idempotency rules declared per step class.
- **Interruptible:** allow a **system agent** or authorized operator path to pause, redirect, or cancel execution without leaving the instance in an undefined state.
- **Durable and higher-order orchestration:** use a supervising orchestration role (a **workflow monitor** distinct from the business agent executing a step) to track step lifecycle, enforce timeouts, and preserve explainable, auditable traces tied to tenant and task identity.

![Workflow definition-to-execution lifecycle: authoring, compilation, orchestration, execution environment, interrupts, and cross-cutting observability](./assets/Gentic-Workflow-Architecture-2a50c6f4-6c88-4dbc-a396-551cf3073d1b.png)

*Figure: Managed workflow definitions are compiled into bound control flow, executed under a higher-order workflow monitor, interruptible through first-class control messages, and correlated end-to-end through structured events, explainability artifacts, and immutable audit traces.*

The diagram makes provable that **definition changes** do not silently mutate **in-flight instances** unless a versioned migration or explicit policy allows it; that **interrupt** is a first-class message on the control path; and that **observability** spans definition version, instance id, and step id.

#### B5.2 Workflow classes - system workflows versus agent workflows

We distinguish **who may author**, **what scope they affect**, and **what failure blast radius** they carry.

**System workflows** are owned and versioned under **Gentic platform administration**. They orchestrate cross-cutting platform behaviors that must remain consistent across tenants except where explicitly parameterized: examples include **memory maintenance** (summarization, reinforcement batch windows), **knowledge graph hygiene** (regional summary refresh, schema reprojection triggers), **ingestion** orchestration (connector scheduling, quarantine, replay), and other **internal operational** sequences. System workflows must enforce **least privilege** when they touch tenant data and must emit **stronger audit** signals than routine agent workflows because they can span many tenants or privileged stores.

**Agent workflows** are **tenant-scoped** definitions managed through the **customer administration** experience (dashboard, API, or repository integration, depending on product packaging). They encode how that organization’s agents execute repeatable sales or support playbooks. They must never widen **authorization** beyond the tenant’s configured agents, tools, and knowledge attachments; system workflows must not be overridable by tenant operators except through explicitly exposed, bounded parameters.

| Dimension | System workflows | Agent (tenant) workflows |
|-----------|------------------|---------------------------|
| Authoring authority | Platform / Gentic admin | Business admins (tenant) |
| Typical scope | Platform operations; parameterized cross-tenant jobs | Single-tenant playbooks |
| Policy baseline | Stricter defaults; privileged steps | Tenant guardrails and approvals |

#### B5.3 Workflow system agents - compilation, assignment, and execution envelope

A **workflow processor** system agent (or logically equivalent compilation service) must translate each **workflow definition artifact**-whether a **system** or **agent** workflow-into a **control-flow graph** of executable **steps**. Each compiled step must be bound to **exactly one responsible executor** for accounting purposes (often a **system agent** specialized for that step class, or a governed runtime primitive presented as such), together with the **knowledge sources** and **tools** that step is permitted to use. Compilation must be **deterministic for a given definition version** and **policy snapshot** so replay and audit remain coherent.

The **execution environment** must supply a structured **state envelope** to each step sufficient for isolation and attribution. At minimum the envelope must carry **task identity**, **agent identity** (or ensemble role), and **knowledge-source scope** (what corpora, regions, or connectors are in play), plus correlation handles linking to the workflow instance. Steps must treat that envelope as authoritative for **authorization projection**-steps may not expand scope ad hoc.

Where human-in-the-loop or operator checkpoints are required, they must appear as explicit **step types** with the same durability and trace obligations as automated steps.

#### B5.4 Workflow as a Service

**Workflow as a Service** is the platform surface for **registering definitions**, **starting and listing instances**, **querying status**, **feeding interrupts and compensations**, and **exporting audit views** without coupling callers to engine internals. Other subsystems (`B3` post-processing, `B4` knowledge operations, `B8` ingestion) should invoke workflows through this service boundary rather than embedding orchestration logic, so retries, idempotency, and observability stay centralized.

The service must expose **tenant-safe partitioning** of metadata and traces, support **backpressure** when step queues grow, and allow **safe rollout** of new system workflow versions (canary, shadow, or explicit tenant cohorts) without cross-tenant leakage.

Execution semantics, state machine details, and storage layout for the workflow engine are specified in repository reference material and the linked design document rather than duplicated here.

**Design Doc Link:** [`Workflow Architecture - Detailed Design`](./design-docs/B5-Workflow-Architecture-Design.md); [`Askable Workflow Manager — Design Specification`](./design-docs/Askable-Workflow-Manager-Design-Specification.md) (service APIs, persistence, Phase 1 checklist).

### B6. Workflow orchestration runtime architecture

This subsystem defines **how multi-actor execution is coordinated** once workflow definitions exist: orchestration authority, inter-agent communication, durable progression semantics, and deferred/recurring scheduling. It must keep execution predictable under failure while allowing phased autonomy growth.

It must not own low-level runtime substrate concerns such as data-plane storage topology, external capability guardrail enforcement internals, or pod-class isolation mechanics; those belong to `B7`.

#### B6.1 Agent orchestrator — multi-actor orchestration with phased autonomy

The runtime must include an **agent orchestrator** role that coordinates business agents, system agents, and supervision roles against a single task or workflow objective.

![B6 workflow orchestration runtime architecture: orchestration core, communication layer, durable execution, scheduling, and phase-gated autonomy](./assets/B6-agent-orchestration-373f4ff4-2158-4718-b545-899770a98826.png)

*Figure: Multi-actor orchestration coordinates commands, pub/sub telemetry, durable transition evidence, and phase-gated autonomy while preserving explicit interrupt, retry, and escalation paths.*

Orchestrator capability evolves in phases:

- **Phase 1 (bounded orchestration):** trigger workflows, monitor step execution, and communicate status/health without changing step intent.
- **Phase 2 (advisory orchestration):** react to execution outcomes and provide suggestive next actions while retaining workflow and policy boundaries.
- **Phase 3 (adaptive orchestration):** handle interrupts, dynamic execution paths, scoped autonomous agent spawning, delegation models, and specialized inter-agent communication patterns.

Phase progression must be policy-gated per tenant and per workflow class; higher autonomy levels must not be globally enabled by default.

#### B6.2 Communication model — messaging, pub/sub, and low-latency requirements

Orchestration communication must combine point-to-point command channels (deterministic control) with pub/sub event streams (state fan-out, monitoring, and coordination). Ordering guarantees must be explicit for state transitions that affect workflow correctness.

For voice-led and real-time channels, orchestration paths must support ultra-low-latency propagation for interrupts, timeout actions, and critical transition events. Backpressure behavior must be explicit so saturation degrades predictably and visibly.

#### B6.3 Durable execution model

Execution must be durable by default: workflow progression survives worker restarts, pod eviction, transport retries, and bounded infrastructure disruption. Every transition must be persisted as auditable state evidence, and replay must reconstruct equivalent outcomes for the same definition version and policy snapshot.

Durability requirements include deterministic idempotency boundaries, checkpointed progress for long-running steps, compensation/rollback pathways for non-idempotent effects, and operator-visible escalation paths for irrecoverable failures.

#### B6.4 Agent scheduler and task scheduler

The orchestration layer must provide deferred and recurring scheduling (for example, tenant-local-time sends and recurring workflow triggers) with timezone correctness, deduplication controls, retry windows, and explicit cancellation/override authority.

Scheduled entries must traverse the same policy and observability boundaries as interactive entries; scheduling must not create a side channel around guardrails.

**Design Doc Link:** [`Workflow Orchestration Runtime Architecture - Detailed Design`](./design-docs/B6-Runtime-Execution-Architecture-Design.md)

### B7. Agent execution runtime architecture

This subsystem defines the **execution substrate** that runs orchestrated work safely and at high throughput: control-plane/data-plane boundaries, artifact update semantics, runtime guardrails, and pod topology isolation.

It must not redefine orchestration intent or workflow semantics from `B5`/`B6`; it executes that intent within enforceable infrastructure boundaries.

#### B7.1 Control plane versus data plane — shared memory semantics

The runtime must separate control from data to protect latency-critical coordination from bulk payload movement:

- **Control plane:** small, structured, reliable orchestration and policy messages with enforced payload limits. Durable low-latency transport semantics are required for reliable delivery and replayability.
- **Data plane:** high-throughput artifact movement and storage (documents, media, retrieval payloads, execution artifacts) using storage optimized for throughput and durability; control messages pass references rather than large blobs.

Shared memory semantics must be reference-oriented: metadata and pointers in control-plane messages, artifacts in authorized data-plane stores with explicit tenancy scope.

![B7 agent execution runtime architecture: control plane versus data plane, guardrails, agent file system, and pod-topology boundaries](./assets/B7-agent-execution-runtime-aecc1a07-8152-465a-a148-9c00118e3c46.png)

*Figure: The execution substrate enforces control/data-plane separation, payload-bounded control messages, agent file-system mutation boundaries, capability-level guardrails, and super/system/worker pod isolation.*

The diagram must prove that large payloads cannot congest orchestration control paths and that cross-plane references remain policy-bound and traceable.

#### B7.2 Agent file system — canonical update boundary for memory and knowledge artifacts

All runtime memory and knowledge updates (`MemNode`, `KnowledgeNode`, related workflow artifacts) must pass through an **agent file system** abstraction that provides CRUD-style operations with lineage, policy checks, and audit hooks.

Phase progression:

- **Phase 1:** simple CRUD with lightweight/in-memory backing; optional copy-on-write blob behavior for append-style immutability.
- **Phase 2:** append-oriented semantics with durable backing on high-performance filesystem or low-latency object storage primitives.
- **Phase 3:** distributed filesystem with unified namespace optimized for throughput, concurrency, and multi-agent access.

Regardless of phase, mutation paths must preserve actor attribution and version lineage.

#### B7.3 Execution environment guardrails

The execution environment must enforce capability levels for external tools/APIs, scoped by tenant, workflow, and step class:

- **Level 1:** read-only.
- **Level 2:** read + append-only.
- **Level 3:** read + modify (bounded by policy).
- **Level 4:** broad operational scope, with destructive privileges on critical data classes disabled by default unless separately approved.

Guardrails must be enforced at runtime checks, not only at authoring time. Privilege escalation must require explicit approvals and auditable expiration.

#### B7.4 Runtime deployment topology — super, system, and worker pods

Execution is hosted on Kubernetes-class clustered infrastructure for scalable placement and resilient recovery.

Runtime pod classes:

- **Super pods:** externally reachable boundary hosting orchestrators, monitors, and scheduling services.
- **System pods:** platform/system workflow agents and privileged background execution.
- **Worker pods:** tenant/application workflow execution workers.

Network and identity policies must prevent lateral privilege escalation across pod classes.

The diagram also proves that external ingress reaches only super-pod boundaries and that system and worker paths remain isolated while preserving correlated telemetry.

**Design Doc Link:** [`Agent Execution Runtime Architecture - Detailed Design`](./design-docs/B7-Agent-Execution-Runtime-Architecture-Design.md)

### B8. Knowledge and ingestion architecture

As LLM-driven and agentic workloads expand, the hardest systems problem is no longer model access alone; it is turning fragmented, mostly unstructured enterprise data into governed, retrievable, and time-relevant knowledge assets. This subsystem defines the ingestion architecture that prepares, ingests, loads, transforms, and links source data into AI-ready representations for agents and LLM-enabled tools, while preserving privacy through masking and de-identification controls.

The architecture must deliver three outcomes: low-latency real-time and batch ingestion paths, multimodal transformation/indexing for agentic querying, and privacy-preserving handling of sensitive content before downstream retrieval.

It must not redefine query-time activation semantics (`B4`) or workflow orchestration semantics (`B5`/`B6`); it provides the source-to-knowledge pipeline that those subsystems consume.

![Agentic AI-ready data pipeline from sources through processing to knowledge-as-a-service](./assets/Askable-LLM-Ready-Data-Pipeline-5c781e3b-c734-4639-b1bf-7e2bd948505a.png)

*Figure: Source systems flow through preparation, extraction, loading/chunking/indexing, relational linking, and privacy-preserving controls before publishing governed knowledge services for agent runtime consumption.*

#### B8.1 Data preparation and ingestion

The ingestion perimeter must support heterogeneous source classes (documents, SaaS systems, operational records, transcripts, and media metadata) with explicit tenant identity propagation. Preparation must normalize source metadata, assign provenance attributes, classify content sensitivity, and enforce ingestion contracts before data enters core processing lanes.

#### B8.2 Change Data Capture engine

The architecture should support change data capture (CDC) for near-real-time source updates so knowledge freshness does not rely on full reload cycles. CDC streams must preserve ordering where source semantics require it and emit replayable offsets/checkpoints for deterministic recovery.

#### B8.3 Agentic data extraction

Extraction services must convert raw source payloads into agent-consumable canonical structures: content body, metadata envelope, source lineage, temporal attributes, and policy tags. Extraction may be modality-aware (text/audio/image-derived descriptors) but must produce a uniform contract for downstream chunking and indexing.

#### B8.4 Loading, chunking, and indexing for knowledge processing

The loading pipeline must provide bounded, replayable stages:

- **Data loader:** staged load into processing buffers with tenant-safe partitioning and lineage retention.
- **Node processors:** chunking, normalization, enrichment, and structure-aware segmentation.
- **Knowledge graph builders:** generation of linkable node/edge artifacts aligned to organizational knowledge models in `B4`.

#### B8.5 Node retrievers, chunk reranking, and time-weighted querying

Retrieval precomputation and serving layers should support configurable reranking and recency strategies:

- reranking profiles configurable by content type and query intent;
- time-weighted retrieval to bias toward recency where business domains require freshness;
- self-querying retrieval capabilities for relational/vector-hybrid queries over structured metadata.

These retrieval capabilities must remain policy-bound and provenance-preserving.

#### B8.6 Data transformers for relational links

Transformers must derive relational links across chunks and entities (temporal, hierarchical, causal, and reference associations) so knowledge remains navigable as a graph, not only as isolated vector fragments. Link derivation rules must be versioned and auditable to control drift in graph topology over time.

#### B8.7 Privacy-preserving pipeline — masking PII data

Privacy controls must run as first-class pipeline stages, not optional post-processing. Sensitive classes (PII and equivalent regulated identifiers) must be masked, tokenized, or de-identified according to policy before exposure to retrieval surfaces that do not require raw values. Re-identification pathways, where allowed, must be explicitly gated and auditable.

#### B8.8 Knowledge as a Service

Knowledge as a Service is the serving boundary that publishes curated, indexed, and policy-scoped knowledge collections to agent runtime and orchestration subsystems. The service must expose tenant-safe access controls, versioned corpus contracts, freshness indicators, and evidence-grade provenance for every retrievalable unit.

Cross-cutting concerns (security, compliance, responsible AI, observability) apply to each ingestion and transformation stage; full depth is specified in Part C.

**Design Doc Link:** [`Knowledge and Ingestion Architecture - Detailed Design`](./design-docs/B8-Knowledge-and-Ingestion-Architecture-Design.md)

### B9. Multimodal orchestration and voice-led interaction model

For Askable by Gentic, modality is not a presentation detail; it changes interaction timing, interruption behavior, and evidence requirements. This subsystem defines the architecture for orchestrating voice, chat, and API interactions through a unified agent runtime while preserving channel-specific latency and safety constraints.

It must not redefine workflow/state semantics from `B5`/`B6` or ingestion/knowledge semantics from `B8`; it governs session lifecycle, modality adapters, turn-handling contracts, and degradation behavior across channels.

#### B9.1 Channel lifecycle and session model

The platform must support a consistent session lifecycle across channels: session initiation, context hydration, turn execution, response streaming, escalation/handoff, and closure. Voice sessions must additionally support barge-in, mid-turn interruption, and resume semantics without losing tenant or thread identity context.

#### B9.2 Modality adapters and normalization boundary

Each channel should attach through a modality adapter that normalizes inbound events into a common interaction contract (identity, intent envelope, timing metadata, confidence signals, and policy context). Outbound responses may remain channel-specific, but core runtime decisions must be made against normalized structures to reduce behavior drift across modalities.

#### B9.3 Planning and decision loop for multimodal turns

Each turn must pass through a bounded decision loop: interpret input, select policy-safe action path, retrieve or execute tools where allowed, produce response artifacts, and emit trace records. Voice and streaming channels require partial-response handling and incremental decision checkpoints so long responses remain interruptible and auditable.

#### B9.4 Channel-specific latency and streaming obligations

Latency obligations must be declared per channel class (interactive voice, chat, API/webhook), including first-response budgets and end-to-end completion envelopes. The architecture should prioritize fast-path responses for high-urgency turns while deferring heavy enrichment to asynchronous follow-up where policy permits.

Backpressure and queueing behavior must remain explicit; saturation must trigger controlled degradation rather than silent timeout cascades.

#### B9.5 Degradation and fallback model

Degradation paths must be deterministic and explainable. When full multimodal capability is unavailable, the system must fall back to reduced modes (for example: voice to text-confirmed chat style, tool-disabled safe response, or human handoff) while preserving continuity and user-visible status.

Failure domains for transport, speech processing, retrieval, and tool execution must be isolated so one failing dependency does not collapse all channel interactions.

#### B9.6 Multimodal observability and evidence boundaries

Observability for multimodal sessions must correlate channel events, orchestration transitions, retrieval/tool decisions, and response artifacts under shared correlation identifiers. Voice-specific artifacts (timing events, interruption markers, transcript revisions) must be captured with the same tenant isolation and retention controls as text artifacts.

<!-- DIAGRAM PLACEHOLDER: Multimodal interaction lifecycle — show voice/chat/API adapters, normalized turn contract, decision loop, streaming responses, interruption/handoff paths, and correlated evidence artifacts -->

The diagram must prove that channel adapters converge on one runtime contract, that interruption and fallback remain first-class control paths, and that traces can reconstruct a full session across modality boundaries.

Cross-cutting concerns (security, compliance, responsible AI, testability) apply to every modality path and are expanded in Part C.

**Design Doc Link:** [`Multimodal Orchestration and Interaction Model - Detailed Design`](./design-docs/B9-Multimodal-Orchestration-and-Interaction-Model-Design.md)

---

## Part C - Architecture requirements and other considerations

### Scalability, performance, and observability requirements

The platform must scale along tenants, concurrent interactions, workflow executions, ingestion volume, and memory/knowledge graph growth without collapsing low-latency user paths into batch-heavy workloads. Hot interactive paths and heavy data-processing paths must remain isolatable at architecture level.

Performance requirements must distinguish synchronous user-facing operations from asynchronous and scheduled operations. The architecture should state target latency classes (interactive, near-real-time, deferred) and define backpressure behavior so overload degrades predictably rather than failing silently.

Observability requirements must ensure end-to-end correlation across session events, workflow steps, retrieval calls, tool calls, and response emission. We must be able to reconstruct both execution flow and policy decisions for incident response and quality evaluation.

**Design Doc Link:** [Scalability, performance, and observability](#)

### Security and safety

The architecture must apply authentication and authorization before retrieval, tool access, and external side effects. Tenant isolation guarantees must be explicit across storage, cache, logs, traces, and runtime contexts.

Safety requirements must include bounded autonomy, kill-switch paths for runaway behavior, privilege-tier enforcement for integrations, and blast-radius controls for misconfigured workflows or agents. Secrets and credentials must be scoped and rotated under least-privilege principles.

**Design Doc Link:** [Security and safety architecture](#)

### Compliance

Compliance architecture must define the technical hooks needed to satisfy regional and contractual obligations without embedding legal interpretation in this document. This includes retention and deletion controls, export/erasure pathways, residency-aware partitioning, subprocessor-boundary traceability, and evidence capture.

The architecture must distinguish customer content from platform telemetry and support controller/processor boundary documentation at integration edges. Any unknown legal classification must be explicitly marked as TBD while still preserving architecture hooks required for future control mapping.

**Design Doc Link:** [Compliance architecture and evidence model](#)

### Responsible AI and explainability

Responsible AI requirements must be enforceable at runtime boundaries: before retrieval augmentation, before tool invocation, before external effect, and before user-visible response. Explainability must be represented as structured artifacts (decision records, evidence references, policy outcomes, branch selections), not only narrative summaries.

The architecture should provide escalation pathways for low-confidence or high-stakes outcomes and keep explainability artifacts aligned with data minimization and retention obligations from compliance.

**Design Doc Link:** [Responsible AI and explainability architecture](#)

### Documentation

This architecture document is a living artifact. It must define ownership, review cadence, and change-control expectations. Major architecture decisions should be linked to dedicated design docs or ADRs rather than duplicated in long-form prose across documents.

The documentation model should include a clear onboarding path for engineers and reviewers: system context, terminology, sequence/trust diagrams, and design-doc index.

**Design Doc Link:** [Documentation and governance model](#)

### Testability and testing

Architecture-level guarantees must be testable. The document must allow teams to derive contract tests, integration tests, resilience/fault-injection tests, policy enforcement tests, and retrieval/evaluation tests from subsystem boundaries and stated invariants.

Exit criteria for major releases should include tenant-isolation verification, auditable trace completeness, and policy/guardrail conformance across key user journeys.

**Design Doc Link:** [Testability and verification strategy](#)

---

## Part D - Evolution, risks, and appendices

### Evolution and extensibility

The platform must evolve through versioned contracts for agent definitions, workflow schemas, tool interfaces, event structures, and knowledge/memory metadata. Extension points are allowed, but only with explicit guardrails for authorization, observability, and failure isolation.

**Design Doc Link:** [Evolution and extensibility strategy](#)

### Risks, trade-offs, and open decisions (initial)

| Risk or trade-off | Initial architectural posture |
|-------------------|-------------------------------|
| Low latency vs deep retrieval breadth | Prioritize bounded retrieval on hot paths and defer expanded retrieval through async enrichment where needed |
| Agent autonomy vs policy safety | Enforce policy-before-capability and configurable supervision/escalation models |
| Explainability depth vs storage cost | Keep structured minimal traces mandatory; tier richer traces by retention policy |
| Shared learnings vs privacy isolation | Separate user-isolated memory from anonymized collective analytics with strict controls |

**Design Doc Link:** [Risk register and decision log](#)

### Terminology (initial)

| Term | Initial meaning |
|------|-----------------|
| **Agent definition** | Versioned config for role, policy, tools, workflows, traits, and operational constraints |
| **Workflow instance** | Durable execution record for a specific task or conversation objective |
| **Memory space** | Isolated compartment for agent memory access scoped by identity and policy |
| **MemNode** | Memory unit with retrieval metadata and relevance/recency semantics |
| **KnowledgeNode** | Source-grounded node used for knowledge retrieval and provenance |
| **Control plane** | Coordination and policy messaging path for runtime orchestration |
| **Data plane** | High-throughput data movement path for ingestion/retrieval payloads |
| **Agent orchestrator** | Runtime supervisory role coordinating multi-actor execution against workflow/task objectives |
| **Workflow monitor** | Higher-order supervision role enforcing timeouts and transition integrity |
| **Agent file system** | Canonical CRUD/append boundary for runtime memory and knowledge artifact updates |
| **Super pod** | Externally reachable runtime pod role hosting orchestrators, monitors, and schedulers |
| **System pod** | Internal runtime pod role for platform/system workflow agents |
| **Worker pod** | Internal runtime pod role for tenant/application workflow execution |
| **Policy gate** | Explicit enforcement point before sensitive action or external effect |
| **Knowledge region** | Grouped knowledge nodes with a regional summary; activated selectively per query |
| **Knowledge link** | Durable typed edge between knowledge nodes |
| **Knowledge trigger** | Query-driven rule that activates links and expands into regions |
| **Activated knowledge region** | Subgraph permitted for grounding for a specific query |
| **Skill** | Reusable, narrowly scoped capability with a stable contract; invocable without embedding full multi-step control flow |
| **Managed workflow** | Human-inspectable workflow definition (e.g. Markdown) under version control and admin governance |
| **System workflow** | Platform-owned workflow for memory, knowledge, ingestion, or internal operations |
| **Agent workflow** | Tenant-owned playbook defining how customer agents execute a task |
| **Workflow processor** | Compilation path that maps a definition to a durable control-flow graph and per-step bindings |
| **Workflow as a Service** | Platform API and tenancy boundary for definitions, instances, interrupts, and audit export |

### Open questions (initial appendix)

- What are final numeric latency/SLO targets per channel and region?
- Which classes of traces require immutable WORM retention versus standard lifecycle?
- What level of autonomous knowledge updates is allowed without human approval?
- Which decision categories must be business-configurable versus model-derived by default?
- What residency partitioning model is required for each target geography?
- Which compliance frameworks are in-scope for the first production wave?

### Asset index

| File | Initial intended use |
|------|----------------------|
| `assets/Askable_Gentic-AgentFoundation-31631446-5d9d-48a0-8b56-4006100c559b.png` | System context and subsystem boundary overview |
| `assets/Askable-Gentic-Agents-75c5f29f-0ae2-4aeb-b86a-1cc55458657c.png` | Agent principles, values, knowledge, and context framing |
| `assets/Askable_Knowledge_Mem_Graph-8a70d2c7-357b-409e-bf40-73c256099121.png` | Memory graph activation and relevance model |
| `assets/CollectiveMemory-739fbf93-2f58-4d05-9590-1cf6d9c21730.png` | Individual vs collective memory model |
| `assets/Askable-LLM-Ready-Data-Pipeline-5c781e3b-c734-4639-b1bf-7e2bd948505a.png` | Ingestion and transformation pipeline |
| `assets/Askable-Gentic-Knowledge-Graph-cedeabe2-b6ec-4a0e-bb33-fe876bb0718d.png` | Knowledge regions and activation behavior |
| `assets/Gentic-Workflow-Architecture-2a50c6f4-6c88-4dbc-a396-551cf3073d1b.png` | Workflow definition-to-execution lifecycle (durability, orchestration, interruptions) |
| `assets/B6-agent-orchestration-373f4ff4-2158-4718-b545-899770a98826.png` | B6 workflow orchestration runtime architecture (phases, scheduling, durable execution) |
| `assets/B7-agent-execution-runtime-aecc1a07-8152-465a-a148-9c00118e3c46.png` | B7 execution runtime architecture (control/data planes, guardrails, pod isolation) |

### Document history

| Version | Date | Notes |
|---------|------|--------|
| 0.1 | 2026-04-30 | Initial draft — Parts A–D, subsystem boundaries B1–B9, cross-cutting requirements |
| **1.0** | **2026-06-23** | **Approved** — canonical platform architecture; normative for Phase 1 design docs and build plan |
