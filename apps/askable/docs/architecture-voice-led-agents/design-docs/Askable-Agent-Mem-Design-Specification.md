#### C1. AgentMem & MemGraph design doc

This subsection titles the canonical Phase 1 AgentMem and MemGraph specification; the headings below are the normative design contract for implementation, testing, and operational review. All runtime and service behavior must be traceable to sections here or to explicit follow-on ADRs.

### 1. Introduction and Scope

This section frames what the memory subsystem must prove in Phase 1: correctness of isolation, predictable latency classes, and observable evolution of graph state. It bounds scope so implementation teams do not conflate knowledge ingestion, workflow engine internals, or unrestricted cross-tenant aggregation with AgentMem responsibilities.

This design defines the implementation of AgentMem and MemGraph for Phase 1, aligned to architecture sections B3 and B4. The objective is to provide low-latency memory retrieval for live conversations, strict tenant and user isolation, and auditable memory evolution through workflow-driven post-processing.

In scope for this design:

- Memory as a graph using MemNodes, weighted links, and workflow-derived connected nodes.
- Space-based partitioning with `space-name`, `tenant-id`, `user-id`, and optional `agent-id`.
- Retrieval modes: keyed reads, configured semantic retrieval (RAG), NL QnA, and graph/activation traversal.
- Reinforcement and suppression mechanics.
- Memory workflows, schema sweeps, and collective memory materialization.
- Tenant controls, privacy hooks, operational dashboards, test hooks, and load testing.
- Service boundaries: core library in `packages/lib/gentic/mem`, service and debug APIs in `apps/agent-mem`.

The following exclusions keep Phase 1 deliverable bounded: multimodal-heavy memory, unrestricted cross-tenant sharing, and any anonymous access plane are intentionally deferred so core graph semantics and tenancy can harden first.

Out of scope for Phase 1:

- Full multimodal memory persistence (v2 roadmap).
- Cross-tenant raw data pooling.
- Unauthenticated REST access.

### 2. Memory as a Graph

Memory is modeled as a typed, weighted graph rather than a chronological log so retrieval can follow relevance-ranked activation and policy-scoped regions. The design favors explicit partition keys and stable addressing over implicit naming, which keeps multi-tenant isolation enforceable in storage and at query time.

#### 2.1 Memory Spaces and Partitioning

Spaces are the primary unit of data-plane partitioning: every node and link resolves to a scope that the policy layer can allow or deny before any read or write. Partitioning is implemented so bulk operations (for example user deletion) and caching keys can be derived deterministically from `tenantId`, `userId`, and `spaceName`.

Memory is organized into explicit spaces. Every read/write requires a resolved memory scope:

`{ tenantId, userId, spaceName, agentId? }`

Partitioning rules:

- `tenantId` is mandatory for all nodes and links.
- `userId` is mandatory for all MemNodes.
- For collective/system nodes, `userId` must use a reserved non-human value (for example `collective` or `system`) to preserve uniform partition keys and deletion semantics.
- `agentId` is required for agent-private spaces and optional for shared tenant spaces.
- Cross-space reads are denied unless explicitly allowed by policy bindings.

Suggested base spaces for Phase 1:

- `session:short-term`
- `profile:preferences`
- `conversation:distilled`
- `outcomes:history`
- `collective:anonymized` (system-managed only)

#### 2.1.1 Agent spaces - what are the different spaces an agent has access to

Agent binding to spaces is declared in tenant configuration and enforced on every call path; an agent never receives a blanket grant to all spaces within a tenant. Collective and system spaces use stricter write paths so application agents cannot mutate aggregate or operational state without going through approved workflows.

Agent access is capability-bound and policy-first:

- **Private agent spaces**: owned by one agent (`agentId` scoped).
- **Shared tenant spaces**: shared across selected agents in same tenant.
- **User-isolated spaces**: strict `tenantId + userId` access only.
- **Collective spaces**: read-only for runtime agents; write only by memory-system workflows.
- **System spaces**: reinforcement/suppression metadata, workflow traces, migration checkpoints.

ASCII model:

```text
Tenant (t1)
|
+-- User (u1)
|   +-- Space: session:short-term        [agent-a rw, agent-b r]
|   +-- Space: profile:preferences       [agent-a rw]
|   +-- Space: conversation:distilled    [agent-a rw, system-agent rw]
|
+-- Tenant Shared
|   +-- Space: tenant:playbooks          [agent-a r, agent-b r]
|
+-- Collective
    +-- Space: collective:anonymized     [runtime agents r, system-agent rw]
```

#### 2.2 Memory Data Model - MemNodes

The data model separates durable vertex identity (MemNode) from traversable relationships (MemLink) and from derived projections used for fast retrieval. Storage layout in Redis (or equivalent) should mirror this logical model so graph repair, sweeps, and audits can operate on explicit node and edge records without scanning opaque blobs.

MemGraph is a weighted directed graph:

- Vertex = `MemNode`
- Edge = `MemLink`
- Link weights evolve via reinforcement/decay and policy filters.

#### 2.2.1 Structure of a MemNode

The MemNode record is the single source of truth for durable content, policy classification, and scoring inputs. Derivation and activation behavior is intentionally excluded from the node and defined in Graph Schema so behavior can evolve without rewriting node payloads.

```text
MemNode {
  id: string
  tenantId: string
  userId: string
  agentId: string | null
  spaceName: string
  nodeType: string
  content: { text, summary?, attributes? }
  tags: string[]
  createdAt: timestamp
  updatedAt: timestamp
  eventTime: timestamp
  source: { type, refId, provenance[] }
  scores: {
    relevanceBase: number
    recency: number
    reinforcement: number
    suppression: number
    quality: number
  }
  policy: {
    piiClass: string
    retentionClass: string
    accessTier: string
    suppressUntil?: timestamp
  }
  schemaVersion: string
}
```

Field-level design notes complement the schema block above. Relationship lineage and query-time activation rules are defined in Graph Schema and applied via `MemLink` traversal plus retrieval plans, not embedded per node.

#### 2.2.2 Derived MemNodes and Node Types

Node types encode lifecycle and trust level: conversational hot path emits minimal `raw_turn` artifacts, while async workflows tighten the graph through typed distillations. The type system guides which suppressions, reinforcement rules, and promotion gates apply so operators can reason about data quality without reading raw embeddings.

Phase 1 node types:

- `raw_turn`: minimally processed turn memory.
- `distilled_fact`: extracted durable fact.
- `preference`: user preference and constraints.
- `outcome`: result labels (won/lost/callback/etc.).
- `summary`: synthesized thread summary.
- `recommendation`: offers, promotions, product suggestions, and other important guidance captured for continuity and personalization.
- `knowledge_ref`: memory pointer to knowledge evidence.
- `collective_pattern`: anonymized aggregate pattern (system-generated).

Derived node generation:

- `raw_turn` is written in hot path.
- async workflows derive `distilled_fact`, `preference`, `outcome`, `summary`.
- collective jobs emit `collective_pattern` in collective spaces only.
- each derivation creates typed graph links (`MemLink`) from source to derived nodes for connected retrieval.

Graph connectivity is modeled through explicit `MemLink` records only. Workflow attribution for derivations is stored on links and workflow logs.

Connected node behavior:

- connected nodes are traversable in graph mode and activation mode.
- connected nodes are included in hybrid retrieval only after policy checks.
- connected node traversals return derivation metadata (`relationType`, `createdByWorkflow`) for debugging and auditability.

Operational and commercial guidance must persist with the same tenancy and policy envelope as factual memory so continuity (for example “offer already shown”) is enforceable. Recommendation records are first-class nodes to avoid burying business-critical state in unstructured summaries alone.

Recommendation memory note:

- agents must store material recommendations (offers/promotions/product suggestions/guidance) as memory artifacts with attribution and timestamps.
- each stored recommendation should include a `rationale` field for system decision traceability and quality review.
- recommendation rationale is strictly system-internal metadata and must never be communicated directly to end users.

#### 2.2.3 Mem Node Tags

Tags are deliberately lightweight facets for retrieval filtering and dashboards; they are indexed or denormalized as needed per mode (keyed versus semantic versus graph). The design forbids relying on tags alone for authorization so mis-tagged nodes cannot widen access beyond space and policy bindings.

Tag families:

- `topic:*` (billing, pricing, objections)
- `intent:*` (upgrade, cancel, support)
- `channel:*` (voice, web)
- `region:*` (geo and compliance domain)
- `sensitivity:*` (pii, financial, health)
- `workflow:*` (which workflow produced/used node)
- `quality:*` (high-confidence, low-confidence, disputed)

Tags are query filters, not security controls. Security is enforced by scope and policy checks.

#### 2.3 Individual vs Collective Memory

Individual and collective subgraphs remain logically separate at storage and query boundaries; blending happens only inside the retrieval merger after anonymization checks and disclosure rules succeed. Collective outputs must remain statistical or pattern-shaped so they cannot reconstruct a single identifiable user narrative.

Isolation contract:

- Individual memory never leaks across users or tenants.
- Collective memory is anonymized and aggregated.
- Runtime retrieval can blend individual + collective only after policy gate passes.

ASCII retrieval blend:

```text
Query
  |
  +--> Individual graph (tenant t1, user u1) ----+
  |                                               |
  +--> Collective graph (tenant t1, anonymized) -+--> Policy filter --> Ranked context
```

### 3. Memory Retrieval

Retrieval is split into composable modes so the hot path can stay on keyed reads while richer context is assembled through hybrid and graph paths under explicit budgets. Each mode returns explainability metadata (seeds, activated edges, suppressed counts) sufficient for debugging without leaking internal rationale to end users.

#### 3.1 Retrieval Modes

Modes are selected by caller contract and tenant policy: production agents typically use hybrid or graph with caps, while admin tools may run comparative queries across modes for validation. Semantic (RAG) slices are constrained to tenant-allowed projections so vector search cannot escape space boundaries without an explicit gateway.

1. **Keyed Read** (`mem.get`): deterministic by keys and tags; target hot path 5-10 ms class.
2. **Configured Semantic Retrieval (RAG)** (`mem.query` semantic): vector/semantic projection over allowed spaces.
3. **Natural Language QnA** (`mem.query` standard): paraphrase-aware user-memory retrieval, sub-second class.
4. **Hybrid Retrieval** (`mem.query` hybrid): semantic seeds + connected-node activations for richer retrieval context.
5. **Graph Mode** (`mem.query` graph): seed, traverse weighted links with depth/strategy; target 200-300 ms class.

Graph traversal strategies:

- `related`: weighted breadth with relevance cutoff.
- `path`: shortest/strongest path to answer target.
- `depth_first`: loudest-first expansion with bounded fanout.

Hybrid retrieval contract:

- semantic retrieval identifies top candidate seeds.
- MemGraph then activates connected nodes via graph links to enrich final context.
- activation depth and node caps are schema-driven and role-specific.

#### 3.2 Memory Activation

Activation expands the candidate set beyond the immediate semantic hits by applying schema-defined triggers in a fixed order with hard caps per type. The activation engine treats suppression as a hard filter applied before ranking so unsafe or policy-blocked paths never influence scores.

Activation pipeline:

1. Resolve allowed spaces for caller.
2. Seed candidates by lexical/semantic match.
3. Resolve activation schema profile (default + role override).
4. Apply connected-node + link traversal (`depth`, `fanout`, `strategy`).
5. Run configured activation types (topical, collective, outcome-focused, dynamic, contextual).
6. Score each node: relevance + recency + reinforcement - suppression.
7. Apply policy masks and final filters.
8. Return activated set with explainability metadata and activation traces.

Activations are dynamic triggers configured via graph schema:

- default activation profile applies to all roles.
- role-specific profiles override defaults (for example `sales` vs `support`).
- schema controls per-activation limits, ordering, and enabled query expansions.
- contextual activations can trigger additional memory-region queries based on incoming context attributes.

ASCII activation:

```text
[Seed Node A]* ---> [B] ---> [D]
      |             / \
      +--> [C]* ---   [E]

* = loudest nodes selected first
Greyed/suppressed nodes are never surfaced even if connected
```

Role-based activation example:

```text
Activation Schema
  default: { topical: on, max: 3 }
  sales:   { outcome_focused: on, collective: on, dynamic: ["pricing_objections"], contextual: ["buyer_stage", "product_family"] }
  support: { topical: on, collective: limited, dynamic: ["similar_resolution_paths"], contextual: ["order_status", "issue_type"] }
```

Activation types:

1. **Topical Activation**
   - triggers nodes where similar topics were discussed.
   - default max activated nodes: `3`, sorted by relevance then time.
2. **Collective Activation**
   - links to collective memory where topic was discussed with other users.
   - can include `collective_pattern` summaries and schema-approved collective QnA context.
3. **Outcome-Focused Activation**
   - collective activation focused on historical outcome context for similar topic/action.
   - answers questions like "what was the overall outcome when this was discussed before?"
4. **Dynamic Activations**
   - schema-defined additional memory queries executed during retrieval.
   - results are merged with strict policy boundaries and traceable query IDs.
5. **Contextual Activations**
   - schema-defined context triggers that activate additional memory regions based on incoming context.
   - incoming context keys (for example `buyer_stage`, `order_status`, `issue_type`, `product_family`) run additional contextual queries.
   - contextual query results activate additional memory nodes and are merged into final retrieval context with policy gating.

#### 3.3 Reinforcement

Reinforcement is designed as bounded feedback into ranking weights rather than unchecked popularity: updates batch separately from the request path, respect decay and quality floors, and emit audit records when policy-relevant thresholds change. This prevents a single noisy session from permanently skewing retrieval for a user or tenant.

Reinforcement updates are asynchronous and auditable:

- positive signals: successful retrieval reuse, user confirmation, positive outcome association.
- dampening: time decay, low confidence, stale references.
- suppression override always takes precedence.

Controls:

- decay window per tenant.
- max reinforcement cap per node/link.
- quality floor for reinforcement eligibility.

### 4. Mem Workflows

Workflows carry all non-hot-path enrichment: distillation, link repair, collective materialization, and suppression propagation. They are invoked asynchronously with durable enqueue semantics so conversational latency stays within architecture targets while graph consistency converges within a tenant-configured window.

Normative platform binding: memory workflow definitions **must be registered with the Workflow Manager**, and runnable instances **must execute in agent runtimes on system nodes** (the workflow-system execution tier), not inline on conversational-agent hot paths. Registration and routing through the Workflow Manager preserves durable lifecycle, observability, and capability boundaries consistent with Workflow as a Service.

#### 4.1 Schematic Derivation

Schemas are versioned artifacts that drive which derived nodes exist, which activation edges are eligible, and which promotion gates apply. Changing a schema schedules sweeps rather than mutating historic nodes silently, preserving auditability and rollback.

Memory workflows are schema-driven. A memory schema defines:

- required distillations on each core memory add.
- user-level derivations (`userId:fields`, derivation logic, confidence thresholds, and write targets).
- space-level activations (space-scoped triggers, expansion limits, and traversal strategy).
- tenant-level activations (tenant-wide defaults, policy-gated collective expansion, and global caps).
- role-specific activations (for example sales/support/system role overrides on activation types and query expansions).
- promotion candidates and validation checks.

Regional schemas may add activation links for relevance in specific geographies, products, or compliance zones.

#### 4.1.1 Graph Schema model (Phase 1)

Graph Schema is the authoritative definition for derivation and activation behavior. It is versioned per tenant and evaluated at retrieval/workflow time.

Graph Schema supports:

- **User-level derivations**: synthesized from memory additions; defined as `userId:fields`, derivation logic, thresholds, and output node mapping.
- **Space-level activations**: triggers and expansion rules scoped to a memory space.
- **Tenant-level activations**: tenant-wide defaults, caps, and policy-gated activation paths.
- **Role-specific activations**: overrides for roles such as sales/support/system on activation modes, depth, and contextual query expansions.

Activation and derivation changes are applied by updating schema versions and sweeps/projections, not by mutating existing MemNode payload shape.

Graph Schema examples (illustrative):

```text
graphSchema:
  version: "v1.3"
  tenantId: "askable"

  userLevelDerivations:
    - key: "u-ecom-143:conversation:distilled:facts"
      fields: ["business_type", "platform", "pain_point", "integration_requirements"]
      logic: "distill_facts_from_recent_turns"
      confidenceThreshold: 0.70
      outputNodeType: "distilled_fact"
      outputSpace: "conversation:distilled"
    - key: "u-ecom-143:profile:preferences"
      fields: ["pricing_sensitivity", "onboarding_preference", "compliance_priority", "communication_style"]
      logic: "infer_preferences_from_multi_turn_signals"
      confidenceThreshold: 0.72
      outputNodeType: "preference"
      outputSpace: "profile:preferences"
    - key: "u-ecom-143:outcomes:history"
      fields: ["objection_type", "conversion_state", "resolution_path", "final_outcome"]
      logic: "label_outcomes_from_events_and_confirmed_actions"
      confidenceThreshold: 0.80
      outputNodeType: "outcome"
      outputSpace: "outcomes:history"
    - key: "u-ecom-143:conversation:distilled:summaries"
      fields: ["session_summary", "decision_rationale", "next_best_action"]
      logic: "summarize_thread_with_time_decay_weighting"
      confidenceThreshold: 0.68
      outputNodeType: "summary"
      outputSpace: "conversation:distilled"
    - key: "u-ecom-143:conversation:distilled:recommendations"
      fields: ["offer", "promotion", "product_suggestion", "guidance", "internal_rationale"]
      logic: "derive_recommendations_from_user_context_and_policy"
      confidenceThreshold: 0.75
      outputNodeType: "recommendation"
      outputSpace: "conversation:distilled"
    - key: "u-ecom-143:conversation:distilled:knowledge_refs"
      fields: ["knowledge_source_id", "provenance_refs", "citation_anchor"]
      logic: "extract_referenceable_knowledge_links"
      confidenceThreshold: 0.78
      outputNodeType: "knowledge_ref"
      outputSpace: "conversation:distilled"

  spaceLevelActivations:
    - spaceName: "conversation:distilled"
      triggers: ["topic_match", "intent_match"]
      maxNodes: 8
      strategy: "related"

  tenantLevelActivations:
    default:
      enabledTypes: ["topical", "collective", "contextual"]
      depth: 3
      fanout: 12
      collectiveCap: 2
    tenantOverrides:
      askable-enterprise-eu:
        enabledTypes: ["topical", "contextual", "outcome_focused"]
        depth: 2
        fanout: 8
        collectiveCap: 1
        contextAllowlist: ["region", "compliance_tier", "buyer_stage"]
        suppressionPolicyPack: "eu-strict-v2"
      askable-smb-us:
        enabledTypes: ["topical", "collective", "dynamic", "contextual"]
        depth: 4
        fanout: 15
        collectiveCap: 3
        dynamicQueryBudget: 2
        suppressionPolicyPack: "standard-v1"

  roleSpecificActivations:
    sales:
      enabledTypes: ["topical", "outcome_focused", "dynamic", "contextual"]
      dynamicQueries: ["pricing_objections", "conversion_path"]
    support:
      enabledTypes: ["topical", "collective", "dynamic", "contextual"]
      dynamicQueries: ["similar_resolution_paths", "delivery_exception_playbook"]
```

#### 4.1.2 Memory Sweeps to update schema

Sweeps are the safe mechanism for schema evolution: they walk node sets in checkpoints, apply re-tagging or reprojection rules idempotently, and report progress metrics to operators. Dry-run mode is mandatory for risky changes so blast radius can be estimated before committing writes.

Schema sweeps are resumable batch jobs that reprocess existing nodes when schema versions change.

Sweep requirements:

- versioned checkpoints.
- tenant-scoped execution windows.
- dry-run mode with diff counts.
- rollback by writing new corrected versions, not destructive rewrites.

#### 4.1.3 Mem Add Workflow

The mem-add path deliberately splits durable append from graph enrichment: the client receives success once the authoritative `raw_turn` (or equivalent) and workflow ticket are persisted. Async workers consume a single stream of events per tenant where possible to preserve ordering assumptions for downstream projections.

Hot path:

1. write core `raw_turn` node.
2. enqueue memory workflow event.
3. return control without waiting for distillation graph repair.

Async path:

1. distill facts/preferences/outcomes/summaries.
2. write/update graph links with derivation attribution.
3. apply Graph Schema activation definitions (user/space/tenant/role scopes) to refresh activation-ready projections.
4. apply tags and policy metadata.
5. emit reinforcement baseline and retrieval projections.
6. refresh activation schema projections if schema version or role/profile mappings changed.

#### 4.2 Collective Memory Workflows

Collective workflows run in the system trust tier with inputs restricted to anonymized aggregates and eligibility-tagged outcomes. Published `collective_pattern` snapshots are immutable for a version window so runtime retrieval can cite stable aggregate evidence without race conditions.

Collective pipeline:

1. consume eligible individual memory outcomes.
2. anonymize + aggregate by tenant and policy region.
3. materialize `collective_pattern` nodes.
4. publish read-only snapshots for runtime retrieval.

No direct PII-bearing node can enter collective spaces.

#### 4.3 Suppression Workflow (toxicity, compliance, safety, and negative filters)

Suppression is modeled as a first-class pipeline with explicit outcomes and versioned policy packs so compliance teams can reason about what was evaluated, when, and under which thresholds. Downstream retrieval and reinforcement consumers read suppression state from node metadata and projection indexes rather than re-running classifiers on every read.

Suppression is an explicit workflow that evaluates memory nodes against configured risk thresholds and negative filters, then applies retrieval-time and storage-time controls without breaking auditability.

Suppression trigger sources:

- toxicity scoring thresholds (abuse, hate, harassment, explicit unsafe language).
- compliance policies (regulated categories, residency restrictions, contractual constraints).
- safety thresholds (self-harm, violence, fraud, policy-restricted content classes).
- tenant-configured negative filters (custom deny terms, blocked intents, banned topics, legal hold flags).
- human/operator actions (manual suppress or emergency kill-switch rules).

Suppression workflow stages:

1. ingest or memory-workflow event emits candidate node IDs.
2. suppression evaluator runs policy packs (toxicity/compliance/safety/custom filters).
3. decision engine assigns outcome:
   - `allow`
   - `suppress_soft` (exclude from standard retrieval)
   - `suppress_hard` (exclude from all non-forensic retrieval and optionally redact content projection)
   - `quarantine` (isolate pending human review)
4. node metadata is updated (`scores.suppression`, `policy.suppressUntil`, reason codes, rule IDs).
5. graph/link propagation updates connected nodes and retrieval projections where required.
6. audit event is written with actor/model/rules/thresholds and decision rationale.

Threshold and policy configuration:

- thresholds are tenant-scoped with optional region overrides.
- policy packs are versioned and pinned per evaluation run.
- default-safe behavior applies when policy services are unavailable (fail closed for risky classes).
- suppression precedence is higher than reinforcement and activation ranking.

Retrieval behavior under suppression:

- suppressed nodes do not appear in normal keyed, semantic, hybrid, or graph responses.
- connected traversal skips suppressed nodes and re-ranks remaining path candidates.
- response metadata includes suppression counters (not sensitive content) for explainability.
- privileged forensic views require elevated scopes and explicit audit reason.

Operational guarantees:

- suppression propagation latency is measured and alerted.
- suppression decisions are replayable when policy versions change.
- bulk re-evaluation (sweeps) is supported after threshold/config updates.
- every suppression decision is immutable in audit logs.

### 5. Memory - Tenant Management

Tenant management is the control plane for memory: it defines which agents may touch which spaces, which retrieval modes are enabled, and how long data may live. All runtime requests resolve effective config from tenant policy plus optional regional overlays before touching the data plane.

Tenant configuration is stored and enforced per tenant:

- allowed spaces and agent bindings.
- retrieval mode enablement.
- depth/fanout defaults and caps.
- retention, decay, and suppression policies.

#### 5.1 Reinforcement Config

Reinforcement parameters are tuned per tenant to match risk appetite: aggressive commercial tenants may allow faster strengthening of proven paths, while regulated tenants may cap influence and require higher quality bars. Changes should version and optionally trigger re-scoring jobs for active nodes when material.

Configurable per tenant:

- reinforcement weight factors.
- decay interval.
- max node/link weight.
- outcome multipliers.
- min quality threshold.

#### 5.2 Suppression/negative filters

This subsection lists tenant-facing sources that feed the suppression workflow configuration: static lists, compliance classes, and operator overrides. Runtime behavior for evaluation stages and audit requirements is defined in section 4.3; here the emphasis is on what tenants and admins can configure without bypassing global safety minima.

Suppression sources:

- compliance policies.
- toxicity and unsafe content monitors.
- tenant-admin manual suppression.
- legal hold or user deletion requests.

Suppressed nodes remain durable for audit if required, but are excluded from retrieval views unless privileged forensic access is authorized.

### 6. Data Privacy and Compliance Hooks

Privacy is enforced as cross-cutting hooks on write, read, export, and delete paths rather than as optional logging. The design assumes counsel-defined retention and residency requirements are expressed as policy that AgentMem enforces uniformly across API and workflow surfaces.

Privacy/compliance hooks are mandatory in all memory paths:

- ingestion-time and workflow-time PII classification.
- masking/tokenization at rest where policy requires.
- region-aware storage and processing constraints.
- right-to-access / right-to-delete execution hooks.
- immutable audit records for every read/write/suppress/promote action.

Access control:

- all service calls carry `tenantId`, `actorId`, and auth context.
- collective retrieval returns only anonymized aggregates.
- no unauthenticated memory API path.
- user data deletion must support tenant-scoped purge by `userId` with full audit trail and policy checks.

### 7. Performance Requirements

Performance targets are architecture-level goals validated by load tests and production SLO dashboards, not per-instance guarantees. When async lag exceeds configured windows, the system must surface degraded-read semantics explicitly rather than silently returning stale graph views.

Architecture targets for Phase 1 validation:

- keyed read: 5-10 ms class for small, cached reads.
- NL QnA: sub-second typical query latency.
- graph retrieval: 200-300 ms class with bounded depth.
- memory add hot path: non-blocking enqueue and durable write.

Latency requirements table:

| Operation class | Requirement | Target / Notes |
|---|---|---|
| `user:space` keyed reads (for example `user:preferences`, `user:facts`) | Must be **O(1)** for configured retrieval window | Return all known preferences and configured `n` facts in O(1) class for bounded payload reads |
| Small keyed read (`mem.get`) | Keep existing requirement | 5-10 ms class for compact, cached payloads |
| Natural-language memory QnA (`mem.query`) | Keep existing requirement | Sub-second typical latency |
| Graph retrieval (`mem.query` graph/hybrid) | Keep existing requirement | 200-300 ms class with bounded depth/fanout |
| Memory add hot path | Keep existing requirement | Non-blocking enqueue with durable write acknowledgement |

Operational targets:

- p95 and p99 latency reported by tenant and mode.
- queue lag and sweep lag visible in dashboard.
- degraded-read state surfaced when async graph updates fall behind configured windows.

### 8. Mem as a Service

The library-service split keeps hot algorithms and types reusable across apps while isolating transport, auth, and operational UI in `apps/agent-mem`. REST remains a debug and integration surface only; production agent runtimes should prefer in-process or internal RPC to the same core library with identical policy enforcement.

Service decomposition:

- **Core library**: `packages/lib/gentic/mem`
  - node model, scoring, traversal, policy checks, workflow contracts.
- **Service app**: `apps/agent-mem`
  - authenticated APIs, worker processors, dashboards, and debug tooling.

For debugging and testing only, provide REST API endpoints in `apps/agent-mem`:

- `POST /api/mem/add`
- `POST /api/mem/query` — `mode`: **`keyed`** | **`graph`** | **`qna`** | **`graph_semantic`**. For **`qna`** / **`graph_semantic`**: optional natural-language **`query`**; optional **`queryEmbedding`** (finite **`number[]`**, length ≥ 2); optional **`semanticWeight`** in **[0, 1]** (library default **0.5** when hybrid activates). Stored node vectors use **`content.attributes.memEmbedding`** (**`MEM_NODE_EMBEDDING_ATTRIBUTE`** in **`@repo/lib/gentic/mem`**) with the **same dimension** as **`queryEmbedding`**. Query/add embedding generation uses a managed provider chain (optional centralized provider endpoint, deterministic local fallback).
- `GET /api/mem/node/:id`
- `GET /api/mem/spaces` — CMS **`spaceName`** catalogue for **`X-Tenant-Id`** + whether allowlist enforcement is on (**`mem:read`**).
- `POST /api/mem/suppress`
- `POST /api/mem/reinforce`
- `DELETE /api/mem/user/:userId`
- `POST /api/mem/link` — create/update **`MemLink`** (endpoints must exist, same **`userId`**; **`mem:write`**).
- `DELETE /api/mem/link/:linkId` — remove link record + indexes (**`mem:write`**).
- `GET /api/mem/node/:id/links?direction=outgoing|incoming` — edges from or into node id (**`mem:read`**; default outgoing).
- `POST /api/mem/sweep/recency-decay` — full or incremental decay sweep (**`mem:sweep`** on normal tokens, or **`AGENT_MEM_SWEEP_CRON_SECRET`** Bearer for job runners — same **`X-Tenant-Id`** + body, default cron grant **`mem:sweep`**, optional **`AGENT_MEM_SWEEP_CRON_SCOPE=mem:*`**).
- `GET /api/mem/sweep/status` — operator-safe sweep posture (cron configured/scope, workflow webhook configured) for dashboard visibility (**`mem:read`**).
  Includes Workflow Manager config + definition preflight cache visibility (definition key/version, cache primed boolean), never secrets.
- `POST /api/mem/sweep/status` — manual “prime WM definition now” action for the current process cache (**`mem:write`**), returns updated WM definition status.
- `GET /api/mem/workflow/instance/:id` — debug Workflow Manager instance status lookup (**`mem:read`**).
- `GET /api/mem/workflow/definitions` — debug Workflow Manager definition catalogue lookup (**`mem:read`**).
- `GET /api/mem/workflow/definition/:key/:version` — debug Workflow Manager definition detail lookup (**`mem:read`**).
- `GET /api/health` — liveness (no Redis). `GET /api/health/ready` — readiness (**Redis** **`PING`**).
- `GET /api/mem/sweep/last?userId=` — last **completed** sweep checkpoint (**`mem:read`**).
- `GET /api/mem/sweep/progress?userId=` — **in-flight incremental** decay cursor (**`mem:read`**).

`DELETE /api/mem/user/:userId` behavior:

- deletes all memory nodes and links for the target `tenantId + userId`.
- performs hard-delete or policy-configured soft-delete based on compliance settings.
- enqueues cleanup for derived nodes, graph links, and retrieval projections.
- emits immutable audit entries with actor, reason, timestamp, and deleted counts.
- requires capability scope such as `mem:delete:user` in the API token.

All REST endpoints must require authentication. Minimum requirement for Phase 1:

- `Authorization: Bearer <token>` plus `X-Tenant-Id`. **Static token:** `<token>` equals **`AGENT_MEM_API_TOKEN`**; scopes come from optional **`AGENT_MEM_ALLOWED_SCOPES`** (comma-separated) or default **`mem:*`**. **Optional JWT:** when **`AGENT_MEM_JWT_HS256_SECRET`** is set, `<token>` may be an **HS256** JWT instead; payload must include **`tenantId`** or **`tenant_id`** matching **`X-Tenant-Id`**; scopes from **`scope`** (OAuth-style), **`scopes`** / **`permissions`** (array), or default **`mem:*`**; optional **`exp`** enforced. **`AGENT_MEM_ALLOWED_SCOPES`** remains a **deployment ceiling** on JWT-claimed scopes (JWT **`mem:*`** expands only to allowed concrete scopes, not platform-wide).
- Sweep cron runner option: **`AGENT_MEM_SWEEP_CRON_SECRET`** enables a dedicated Bearer for **`POST /api/mem/sweep/recency-decay`**; grant defaults to **`mem:sweep`**, optionally **`AGENT_MEM_SWEEP_CRON_SCOPE=mem:*`**.
- Optional **`AGENT_MEM_ENFORCE_SPACE_ALLOWLIST=true`** restricts **`spaceName`** (writes + **`POST …/query`**) to names declared in **`apps/agent-mem/src/cms/agent-mem-spaces.ts`** (per-tenant rows or **`tenantPattern: "*"`** fallback); default leaves enforcement off (backward compatible).
- token bound to tenant and capability scopes.
- per-token rate limits and audit logs.
- destructive endpoints (for example user-level memory deletion) require elevated scope and optional step-up verification.

### 9. Mem Dashboard - administration and debugging

The dashboard is the primary operator surface for proving isolation, explaining retrieval, and triaging workflow backlog without raw store access. Every view should bind to `tenantId` and respect the same capability model as APIs so internal tools cannot become a shadow admin path.

Dashboard capabilities (admin/internal):

- browse spaces and nodes by tenant/user/agent.
- inspect activation paths and score components.
- compare retrieval mode outputs side-by-side.
- view suppression and reinforcement histories.
- run safe replay for a query against historical schema versions.
- monitor workflow queue lag and sweep progress.

### 10. Testability and Test Hooks

Testability is a design requirement: deterministic seeds, frozen schema fixtures, and replayable activation traces allow CI to catch ranking and policy regressions. Fault injection covers partial failure modes that are easy to miss in happy-path integration tests alone.

Required hooks:

- deterministic fixtures for graph traversal tests.
- synthetic tenant datasets for isolation tests.
- replay harness for activation/scoring regression tests.
- contract tests for auth and capability checks.
- fault-injection hooks for queue lag, partial writes, and suppression outages.

Test matrix:

- unit: scoring, decay, suppression precedence.
- integration: API auth, mem add -> async distillation.
- e2e: agent query with policy gates and explainability metadata.
- compliance: delete/export paths and audit proof checks.

### 11. Detailed Example - Askable Sales Agent (1-month journey)

This walkthrough illustrates how the same user narrative exercises multiple retrieval modes, activations, and workflow-derived edges over time. It is illustrative of expected MemGraph behavior rather than prescribed product copy.

Scenario:

- Tenant: `askable`
- Agent role: `sales`
- User: `u-ecom-143` (owner of a growing e-commerce business)
- Goal: evaluate Askable for SaaS sales enablement, then subscribe
- Time window: 30 days, multiple website visits

Activation profile used for this agent role:

```text
default: {
  topical: { enabled: true, maxNodes: 3 }
}
sales: {
  collective: { enabled: true, maxNodes: 2 },
  outcome_focused: { enabled: true, windowDays: 90 },
  dynamic: { enabled: true, queries: ["pricing_objections", "onboarding_time_to_value"] }
}
```

#### Visit 1 (Day 1) - Discovery and fit

Design focus: establish initial `raw_turn` anchors and cold-start retrieval with minimal individual memory plus light collective scaffolding.

Conversation narrative:

- User: "I run a Shopify-based e-commerce store. We lose leads after first contact. Can Askable help with inbound qualification?"
- Agent: explains qualification playbooks, CRM handoff, and lead scoring behavior.
- User: "I have a small team. We need fast onboarding and predictable pricing."

Memory retrieval used:

- Mostly cold start (minimal user memory).
- Semantic retrieval from tenant sales playbooks (RAG) + sales defaults.
- Collective activation (light) to surface common onboarding concerns from anonymized patterns.

Memory stored:

- `raw_turn` nodes for key user statements.
- derived `distilled_fact`:
  - "business_type=ecommerce"
  - "platform=shopify"
  - "pain_point=lead_drop_after_first_contact"
- derived `preference`:
  - "team_size=small"
  - "values=fast_onboarding,predictable_pricing"
- tags: `topic:qualification`, `topic:onboarding`, `intent:evaluation`.

Workflow output:

- `summary` node for visit 1.
- graph links connect source turn to created fact/preference/summary nodes with workflow attribution.

#### Visit 2 (Day 7) - Pricing and ROI objection

Design focus: keyed reads of distilled preferences combine with topical and dynamic activation to reuse prior objections without repeating discovery questions.

Conversation narrative:

- User returns: "What plan should I start with? I worry about overpaying before we prove ROI."
- Agent references starter and growth plans and asks expected monthly lead volume.
- User: "~2,000 monthly visitors, about 120 warm leads."

Memory retrieval used:

- Keyed read of prior preferences (`fast_onboarding`, `predictable_pricing`).
- Topical activation (max 3) surfaces past nodes on onboarding + pricing sensitivity.
- Dynamic activation `pricing_objections` runs additional memory query:
  - "cost sensitivity + small team + early evaluation stage"
- Outcome-focused activation checks anonymized collective outcomes for similar lead volumes and rollout patterns.

Memory stored:

- new `raw_turn` nodes with lead-volume details.
- derived `distilled_fact`: `monthly_visitors=2000`, `warm_leads=120`.
- derived `outcome` candidate: `objection:pricing_risk`.
- updated `summary`: user is interested but requires proof window and safe entry.

Agent behavior impact:

- Agent recommends staged plan with clear success metrics for first 30 days.
- Reinforcement increases weights for pricing + onboarding related nodes due to repeated relevance.

#### Visit 3 (Day 15) - Integration and implementation risk

Design focus: hybrid retrieval merges knowledge-seeded semantics with workflow-connected user facts to constrain implementation advice.

Conversation narrative:

- User: "How hard is setup with HubSpot and WhatsApp follow-ups?"
- Agent: gives implementation path, expected setup timeline, and available templates.
- User: "I cannot afford downtime during campaign week."

Memory retrieval used:

- Hybrid retrieval:
  - semantic seeds from integration knowledge corpus.
  - connected-node activation from user memory about small team and fast onboarding.
- Topical activation links prior onboarding and pricing concerns.
- Collective activation brings anonymized implementation outcomes for similar merchants.
- Dynamic activation `onboarding_time_to_value` fetches relevant historical summaries.

Memory stored:

- derived `distilled_fact`: `requires_hubspot=true`, `requires_whatsapp_followups=true`.
- derived `preference`: `constraint=no_downtime_campaign_week`.
- derived `outcome` marker: `risk_theme=implementation_disruption`.

Workflow output:

- memory workflow creates a `summary` node: "integration confidence improved if staged rollout is guaranteed."
- source and derived nodes are connected through typed graph links with derivation metadata.

#### Visit 4 (Day 22) - Compliance and trust check

Design focus: policy-sensitive retrieval prioritizes provenance-bearing knowledge alongside reinforced user risk preferences without exposing internal rationale externally.

Conversation narrative:

- User: "Do you store customer chat data safely? We handle EU and India customers."
- Agent: explains masking, tenant isolation, API-token-protected surfaces, and regional controls.
- User: "Good. I need proof this won't leak across accounts."

Memory retrieval used:

- Keyed read: previous risk priorities (`predictable`, `no downtime`).
- Semantic retrieval from trust/compliance knowledge docs.
- Topical activation on trust/security discussions.
- Outcome-focused activation shows anonymized retention outcomes where trust concerns were resolved.

Memory stored:

- derived `preference`: `priority=data_security_and_isolation`.
- derived `distilled_fact`: `operates_regions=EU,IN`.
- tags: `topic:compliance`, `topic:security`, `intent:risk_reduction`.

Agent behavior impact:

- Follow-up recommendations become more compliance-forward.
- Sales activation profile prioritizes trust proof points in subsequent retrieval.

#### Visit 5 (Day 30) - Final decision and subscription

Design focus: graph mode over a reinforced subgraph delivers a coherent recommendation path while emitting auditable outcomes and optional collective-pattern contributions.

Conversation narrative:

- User: "Give me a final recommendation. Which plan should I buy now?"
- Agent responds with a tailored summary:
  - start with staged plan aligned to lead volume.
  - week-1 onboarding checklist with no-downtime rollout.
  - HubSpot + WhatsApp integration sequence.
  - KPI targets tied to first-month conversion lift.
- User: "This is exactly what I needed. Let's proceed."

Memory retrieval used:

- Graph mode over reinforced path:
  - onboarding preference
  - pricing objection history
  - integration constraints
  - compliance priorities
- Topical + outcome-focused activations provide the final recommendation ordering.
- Dynamic activation runs final "conversion-path recommendation" query.

Memory stored:

- `outcome` node: `subscription_started=true`.
- `summary` node: month journey and decision rationale.
- `collective_pattern` contribution candidate (anonymized) for similar future sales scenarios.

Successful outcome:

- user subscribes at end of month.
- reinforced memory region for this user now favors:
  - transparent pricing,
  - low-risk onboarding,
  - integration clarity,
  - compliance assurance.
- future conversations start with stronger personalized context and fewer repeated discovery questions.

### 12. Detailed Example - Askable Customer Support Agent (1-month journey)

This narrative spans pre-purchase and post-purchase states to show how order-scoped keyed reads, hybrid policy retrieval, and resolution-oriented activations interoperate across sessions.

Scenario:

- Tenant: `askable`
- Agent role: `support`
- User: `u-shopper-902` (an e-commerce customer purchasing from a merchant using Askable)
- Goal: answer product questions, assist purchase, track delivery, handle refund/exchange, and recommend best exchange item
- Time window: 30 days across pre-purchase and post-purchase interactions

Activation profile used for support role:

```text
default: {
  topical: { enabled: true, maxNodes: 3 }
}
support: {
  collective: { enabled: true, maxNodes: 2 },
  outcome_focused: { enabled: true, windowDays: 60 },
  dynamic: { enabled: true, queries: ["similar_resolution_paths", "delivery_exception_playbook"] }
}
```

#### Visit 1 (Day 2) - Product Q&A before purchase

Design focus: product FAQ semantic retrieval plus topical activation establishes durable fit and sizing preferences linked for later checkout.

Conversation narrative:

- User: "I am looking at your running shoes. Are they good for wide feet and long walks?"
- Agent: explains fit profile, cushioning, return window, and common sizing guidance.
- User: "I usually wear size 9.5 in other brands. Should I size up?"

Memory retrieval used:

- Cold-start keyed profile read (no prior history).
- Semantic retrieval from product FAQ and fit guide.
- Topical activation surfaces nodes about "wide feet", "size guidance", and "walking comfort."

Memory stored:

- `raw_turn` nodes for fit and usage preferences.
- derived `distilled_fact`: `product_interest=running_shoes`, `use_case=long_walks`.
- derived `preference`: `fit_preference=wide_foot`, `usual_size=9_5`.
- `summary` node: "high intent, fit uncertainty, needs size confidence."

#### Visit 2 (Day 5) - Purchase completion

Design focus: hybrid retrieval connects deterministic order facts (`order_id`) back to preference summaries via typed graph links.

Conversation narrative:

- User returns: "I want to buy. Can you confirm the best size and delivery date?"
- Agent checks stock and recommends size 10 for selected model, with standard shipping ETA.
- User completes purchase via guided checkout.

Memory retrieval used:

- Keyed read of prior fit preferences and size uncertainty.
- Hybrid retrieval combines:
  - semantic product sizing docs,
  - connected nodes from visit-1 preference and summary nodes.
- Outcome-focused activation checks anonymized outcomes where similar profiles selected size 10.

Memory stored:

- derived `outcome`: `purchase_completed=true`, `order_id=ORD-78421`.
- derived `distilled_fact`: `selected_size=10`, `shipping_mode=standard`.
- tags: `intent:purchase`, `topic:sizing`, `topic:checkout`.

Workflow output:

- graph links connect purchase outcome to earlier sizing preference nodes.
- reinforcement increases on nodes that informed successful conversion.

#### Visit 3 (Day 11) - Delivery tracking question

Design focus: keyed order lookup combines with dynamic playbooks so exception messaging stays consistent without ad-hoc state.

Conversation narrative:

- User: "Where is my order now? I have not received it yet."
- Agent: provides live status: "In transit, expected delivery Friday."
- User: "Can you alert me if there is any delay?"

Memory retrieval used:

- Keyed read for `order_id=ORD-78421`.
- Dynamic activation `delivery_exception_playbook` runs support workflow query for delay scenarios.
- Topical activation links order-tracking nodes with communication preference nodes.

Memory stored:

- derived `distilled_fact`: `delivery_status=in_transit`, `eta=friday`.
- derived `preference`: `wants_delay_alerts=true`.
- `summary` update: user prefers proactive delivery communication.

#### Visit 4 (Day 18) - Refund and exchange policy

Design focus: policy corpus semantics plus individualized fit history determines eligible resolution paths while collective hints shape non-identifying guidance.

Conversation narrative:

- User: "The shoes arrived, but they feel tight in the toe box. Can I get a refund or exchange?"
- Agent: explains refund policy, exchange eligibility window, and reverse-pickup process.
- User: "I prefer exchange if you can suggest a better fit."

Memory retrieval used:

- Hybrid retrieval:
  - semantic retrieval from refund/exchange policy corpus.
  - connected-node activation from earlier fit and sizing conversations.
- Collective activation surfaces anonymized patterns: users with similar fit complaints often succeed with alternate model + half-size adjustment.
- Outcome-focused activation retrieves successful support resolutions for similar product/fit cases.

Memory stored:

- derived `outcome`: `post_purchase_issue=fit_tight_toebox`.
- derived `preference`: `resolution_preference=exchange_over_refund`.
- tags: `topic:refund`, `topic:exchange`, `intent:resolution`.

Workflow output:

- memory workflow links policy nodes, purchase nodes, and fit issue nodes.
- creates candidate `summary` node for recommendation stage.

#### Visit 5 (Day 27) - Exchange recommendation and closure

Design focus: consolidated graph traversal with outcome-focused ranking closes the journey with traceable recommendation nodes and reinforcement-friendly resolution outcomes.

Conversation narrative:

- User: "Please recommend what I should exchange to."
- Agent provides tailored suggestion:
  - alternate model with wider toe box,
  - size 10.5 recommendation,
  - estimated exchange timeline and pickup steps.
- User confirms exchange request and submits it.
- Agent confirms exchange order and next updates.

Memory retrieval used:

- Graph mode on reinforced support path:
  - original fit preference,
  - purchase details,
  - delivery and issue events,
  - exchange policy constraints.
- Topical activation returns best-fit recommendation nodes.
- Outcome-focused activation ranks exchange options by historical resolution success for similar profiles.
- Dynamic activation `similar_resolution_paths` validates confidence before final recommendation.

Memory stored:

- `outcome` node: `exchange_completed=true`, `recommended_size=10_5`, `recommended_model=wide_toebox_variant`.
- `summary` node: full month support journey with successful resolution.
- anonymized contribution candidate for collective support patterns (fit issue -> exchange recommendation -> resolved).

Successful outcome:

- customer journey remains continuous across pre- and post-purchase phases.
- support agent avoids repetitive questioning by reusing existing memory.
- final exchange recommendation is personalized and evidence-backed.
- user receives a suitable replacement and reports satisfaction, improving retention likelihood.

### 13. Performance - load tests and throughput measurements

Load testing validates envelope claims under realistic tenant mixes, not best-case single-tenant microbenchmarks. Scenarios must include workflow-induced write amplification and suppression propagation so p99 reflects production tail behavior.

Load test plan:

- scenario A: high-rate keyed reads on hot spaces.
- scenario B: mixed NL QnA + graph queries with depth variance.
- scenario C: concurrent writes + async distillation + query traffic.
- scenario D: collective pipeline materialization under normal load.

Measurements:

- p50/p95/p99 latency by retrieval mode.
- throughput (req/s) by tenant and aggregate.
- queue and sweep backlog growth rate.
- reinforcement update latency.
- suppression propagation latency.

Runbook execution contract (Phase 1+):

- `npm run load:slo:smoke` for pre-merge smoke baseline artifact.
- `npm run load:slo:standard` for periodic baseline capture.
- Required env: `AGENT_MEM_BASE_URL`, `AGENT_MEM_API_TOKEN`, `AGENT_MEM_TENANT_ID`.
- Optional SLO controls: `AGENT_MEM_LOAD_SLO_P95_MS`, `AGENT_MEM_LOAD_SLO_P99_MS`, `AGENT_MEM_LOAD_SLO_ERROR_RATE`.
- Optional artifact override: `AGENT_MEM_LOAD_ARTIFACT_PATH`.
- A run is passing only when p95, p99, and error-rate all meet thresholds; harness exits non-zero on SLO failure.

Exit criteria:

- architecture latency classes are met or documented with mitigations.
- no cross-tenant leakage under stress tests.
- degraded-read mode is explicit and observable.

### 14. Implementation plan and tasks

The implementation plan sequences shared library contracts before service wiring so multiple consumers can adopt memory APIs without duplication. Tasks are intentionally vertical slices bounded by milestones to keep Phase 1 delivery reviewable.

#### 14.1 What is already aligned (kickoff readiness)

Enough is specified in this doc and `Askable-Platform-Phase-1-Build-Plan.md` to start **M1**:

- Scope, data model (`MemNode` / `MemLink`), spaces/partition keys, retrieval modes (§2–§3, §8).
- Workflow binding: memory workflows registered with **Workflow Manager** and executed on **system-tier agent runtimes** (§4); hot path enqueue + durability expectations.
- Service split: **`packages/lib/gentic/mem`** (domain + contracts) and **`apps/agent-mem`** (transport, persistence, workers, UI) (§8).

Open at implementation time (not blockers for M1 library + in-memory tests, but required before production wiring):

- **Workflow Manager client contract** in this monorepo (register definition, start instance, status). **`apps/agent-mem`** now includes a typed HTTP shim **`workflow-manager-client.ts`** (`definitions:register`, `definitions:list`, `definitions:get`, `memory-events:start`, `instances/:id` status) gated by **`AGENT_MEM_WORKFLOW_MANAGER_BASE_URL`** (+ optional **`AGENT_MEM_WORKFLOW_MANAGER_BEARER`**, timeout). Egress performs a per-process **definition-registration preflight** once per key/version (**`AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_KEY`**, **`AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_VERSION`**) before WM start attempts, then falls back to **`workflow-webhook-client.ts`** when needed. Full WM definition lifecycle + durable SDK contracts remain build-plan row **4**.
- **Redis deployment and credentials** per environment; use an injectable client (do not couple AgentMem to any app-local default Redis singleton).
- **Registry integration** (JWKS rotation with `kid`, short-lived token mint, issuer lifecycle) on top of **`AGENT_MEM_JWT_HS256_SECRET`** — shared HS256 secret remains a Phase 1 shim until the registry issues managed tokens.

Baseline repo layout for AgentMem lives under **`packages/lib/src/gentic/mem`** (import **`@repo/lib/gentic/mem`**) and **`apps/agent-mem`** (Next.js App Router).

#### 14.2 Recommended build sequence (first weeks)

1. **Scaffold** `packages/lib/src/gentic/mem/` with public `index.ts`, Zod (or equivalent) schemas for `MemNode` / `MemLink`, and **partition-key helpers** (`tenantId`, `userId`, `spaceName`, optional `agentId`).
2. **In-memory store + repository interface** in the library for unit tests and local dev (swap for Redis later without changing retrieval APIs).
3. **Policy guard + space resolver** interfaces; stub tenant config loader until CMS/config path exists.
4. **Retrieval engine v1**: **`keyed`**, **`qna`** (lexical overlap + optional **client-supplied** **`queryEmbedding`** / stored **`memEmbedding`** cosine blend), and **`graph`**, each with explainability payloads. Full RAG (indexer, Gemini rerank, managed vector store) remains a later milestone.
5. **Scaffold `apps/agent-mem`**: Next.js App Router, internal dependency on `@repo/lib/gentic/mem`, health route, env validation.
6. **Redis adapter** in the service layer implementing the library’s persistence port; wire **one** debug API (`POST /api/mem/add` + `POST /api/mem/query` keyed path) behind token middleware.
7. **Workflow event types** in the library; **enqueue on mem add** from the service via Workflow Manager adapter (stub acceptable until row 4 of the build plan is fully integrated).
8. Continue through **§14 A–C** for M2–M4.

#### 14.3 Progress (engineering log)

Tracked against this section and the codebase; update as milestones advance.

#### 14.3.1 Consolidated task status table

| Task area | Status | Notes |
|---|---|---|
| Library scaffold, schemas, repository port, in-memory repo | **Completed** | `packages/lib/src/gentic/mem` scaffolded and validated with tests. |
| Redis repository + core REST debug/service surface (`add/query/link/node/spaces/suppress/reinforce/delete-user/sweep`) | **Completed** | Endpoints and Redis adapter are live in `apps/agent-mem`. |
| AuthN/AuthZ (static bearer + HS256 JWT + scope ceiling + issuer/audience checks) | **Completed** | Includes `AGENT_MEM_ALLOWED_SCOPES`, tenant match, and cron sweep auth path. |
| Sweep runtime + checkpoints + readiness | **Completed** | Incremental/full sweep, progress/last checkpoints, `/api/health/ready`. |
| Workflow egress baseline (WM-first + runtime + webhook fallback) | **Completed** | `workflow-manager-client` + `workflow-runtime-client` + webhook fallback wired. |
| Async memory processors (initial distillation + collective) | **Completed** | Implemented in `apps/agent-runtime` worker (`mem-processors.ts`). |
| Operator surfaces baseline (`/dashboard/sweeps`, `/dashboard/retrieval`, `/dashboard/operations`) | **Completed** | Includes queue/backlog posture + suppression/audit + event metrics API. |
| Retrieval maturity Phase 1 (`qna`, managed embeddings, ANN-like LSH prefilter, `graph_semantic`) | **Completed** | Service-managed embedding provider chain (centralized endpoint + deterministic fallback), probe tags, and semantic seed/graph expansion planner. |
| Test baseline (unit + route + opt-in e2e + load harness) | **Completed** | Vitest coverage across lib/service/runtime; e2e/load harness scripts present. |
| Stronger vector index + Gemini rerank + deeper graph-semantic merging | **Completed** | Shipped stronger vector candidate planning (multi-probe + lexical backfill), optional Gemini rerank hook, and deeper graph-semantic seed+graph merged ranking path. |
| WM canonical durable SDK lifecycle integration | **Completed** | Durable WM lifecycle path now includes idempotent start envelopes, bounded retries/backoff, and optional instance terminal-status reconciliation polling. |
| Link/reinforcement async processors + full suppression propagation | **Completed** | Async processors now handle `mem.link.upserted` / `mem.link.deleted`, reinforcement neighbor propagation, and suppression propagation with loop guards. |
| Registry-native JWKS/kid token lifecycle | **To Be Started** | HS256 path exists; managed key distribution/rotation still open. |
| Activation-graph-centric operator UX and richer drill-downs | **Completed (initial)** | Operations dashboard now supports nodeType/tag/time filters, richer drill-downs, and suppression-audit CSV export. |
| Sustained SLO-grade load runbooks + long-horizon baselines | **Completed (initial)** | Harness now supports SLO presets, pass/fail thresholds, and JSON baseline artifacts for repeatable runs. |

**Done (M1-majority)** — *see `packages/lib/src/gentic/mem` and `apps/agent-mem`*

- **§14.2 steps 1–7**: library scaffold; in-memory repo; partition + policy/resolver stubs; **keyed retrieval** with explainability counts; **`apps/agent-mem`** skeleton; Redis `MemGraphRepository`; debug auth (`Bearer` + `X-Tenant-Id`, optional fixed tenant env); **`mem.node.added` event** + enqueue **stub** after writes (plus **`mem.node.updated`**, links, sweep — see egress bullet below).
- **§8 REST (Phase 1 debug)**: **`POST /api/mem/add`**, **`POST /api/mem/query`** (`mode`: keyed \| graph \| qna + optional **`queryEmbedding`** / **`semanticWeight`**), **`POST /api/mem/link`**, **`DELETE /api/mem/link/[id]`**, **`GET /api/mem/node/[id]`**, **`GET /api/mem/node/[id]/links?direction=outgoing|incoming`**, **`GET /api/mem/spaces`**, **`POST /api/mem/suppress`**, **`POST /api/mem/reinforce`**, **`DELETE /api/mem/user/[userId]`**, **`POST /api/mem/sweep/recency-decay`**, **`GET /api/mem/sweep/last`**, **`GET /api/mem/sweep/progress`** (incremental cursor).
- Retrieval: **suppression-aware** keyed + bounded **graph BFS**, plus **`qnaRetrieval`** (**`@repo/lib/gentic/mem`**) combining lexical overlap (**text** / **summary** / **tags**) with optional **cosine** blend when **`queryEmbedding`** aligns with **`content.attributes.memEmbedding`** on nodes (**`MEM_NODE_EMBEDDING_ATTRIBUTE`**). Explainability exposes **`rankingSignal`**: **`lexical`** \| **`hybrid_semantic_lexical`**. Managed embedding generation is service-integrated via an optional centralized provider URL with deterministic local fallback; vector retrieval now includes repository-level embedding nearest-neighbor candidate fetch (Redis + in-memory adapters) and optional Gemini rerank.
- Helpers: **`applySuppressForRetrieval`**, **`applyReinforcementDelta`**, **`isHiddenByRetrievalSuppression`** (`node-mutations.ts`).
- Redis: **dual index on links** (`lf` / `lt`) so **node delete** removes touching **`MemLink`** records; matches in-memory sweep on delete for tests.
- **Space allowlist (optional)**: CMS module **`apps/agent-mem/src/cms/agent-mem-spaces.ts`** + **`AllowlistMemSpaceResolver`**; enable with **`AGENT_MEM_ENFORCE_SPACE_ALLOWLIST=true`** (default off). Violations → **HTTP 422** `SPACE_NOT_ALLOWED` on **`POST /api/mem/add`**, **`POST /api/mem/query`**, **`POST …/suppress`**, **`POST …/reinforce`**.
- **Decay sweep**: **`inferRecencyDecayUpdates`**, **`POST /api/mem/sweep/recency-decay`** (full sweep or **`incremental: true`** Redis cursor keyed by tenant+user; **`nodesBudget`** per POST; **`abandonIncremental`** clears cursor; deterministic **sorted** id universe + signature resets cursor when membership shifts); optional **`AGENT_MEM_SWEEP_CRON_SECRET`** allows **`Authorization: Bearer <secret>`** (**`sweep-cron-auth`**) instead of deployment token + **`mem:sweep`**. **`GET /api/mem/sweep/last?userId=`** reads completed-run checkpoint (**`saveLastSweepRun`**); **`GET /api/mem/sweep/progress?userId=`** reads saved incremental cursor. **`GET /api/health/ready`** = Redis ping. **`memWorkflowEventSchema`** includes **`mem.sweep.recency_decay.completed`** (emitted once per finished sweep incl. incremental finish). **`applyRecencyHalfLifeDecay`** leaves **`updatedAt`** untouched until an explicit write occurs.
- **Operator UI**: **`/dashboard/sweeps`**, **`/dashboard/retrieval`** (MUI shell + nav); shared **`sessionStorage`** keys for token / tenant / user / **spaceName** **`nodeLookupId`** (`dashboard-storage.ts`). Sweeps page: optional **maxNodes** / **batchSize**, incremental options, **load last sweep** (**`GET …/sweep/last`**) + **load incremental cursor** (**`GET …/sweep/progress`**), **run decay** (**`POST …/recency-decay`**). Retrieval page: **`GET /api/mem/spaces`** hint + allowlist warning, keyed / **qna** (**NL + optional **`queryEmbedding` JSON**) / **graph** playground, **`GET /api/mem/node/[id]`** inspector.
- **Capability scopes**: env **`AGENT_MEM_ALLOWED_SCOPES`** comma list (`mem:*`, **`mem:read`**, **`mem:write`**, **`mem:query`**, **`mem:delete:user`**, **`mem:sweep`**); omit or empty → **`mem:*`** for the **static** API token. JWTs use the same vocabulary in claims; **`AGENT_MEM_ALLOWED_SCOPES`** acts as a **ceiling** for JWT-derived grants. Optional **`AGENT_MEM_JWT_HS256_SECRET`** enables **HS256** Bearer JWTs (`apps/agent-mem` **`jwt-hs256.ts`**, **`mem-auth.ts`**) with optional **`AGENT_MEM_JWT_ISSUER`** and **`AGENT_MEM_JWT_AUDIENCE`** bindings.
- **Workflow egress**: **`workflow-stub`** now uses **WM-first** dispatch with definition preflight cache (register once per process/key-version). Order:
  1) typed **`workflow-manager-client`** start call when configured,
  2) **agent-runtime** durable enqueue via **`workflow-runtime-client`** (`POST /jobs`) when configured,
  3) **`workflow-webhook-client`** fallback (optional Bearer, timeout, retries, idempotency, HMAC signing — see §14.1).
  Events: **`mem.node.added`**, **`mem.node.updated`** (reinforce / suppress), **`mem.link.upserted`** / **`mem.link.deleted`**, **`mem.sweep.recency_decay.completed`**. Dev logging when URL unset.
- **Vitest (@repo/lib)**: keyed + ranking + graph + qna (**lexical + hybrid embedding fixtures**) + decay (`*-retrieval.test.ts`, `recency-decay.test.ts`).
- **Vitest (apps/agent-mem)**: **`mem-scopes`**, **`mem-auth`** (JWT + static token), **`sweep-cron-auth`**, **`workflow-webhook-client`**, **`workflow-manager-client`**, **route-handler coverage for WM debug + sweep status prime** (`workflow-routes.test.ts`), plus opt-in running-service e2e for WM/sweep debug routes (`workflow-routes.e2e.integration.test.ts`, run with **`AGENT_MEM_E2E=1`**) and a Redis-backed end-to-end flow (`service-flows.e2e.integration.test.ts`, requires **`AGENT_MEM_E2E=1`** and **`REDIS_URL`** or **`AGENT_MEM_INTEGRATION_REDIS_URL`**; includes delete-user verification). Includes a load harness script (`npm run load:harness`, `scripts/load-harness.mjs`) for add/query/sweep latency sampling with optional periodic delete-user requests. Sweep signature unit coverage; **`*.integration.test.ts`** Redis adapter / sweep-progress tests run when **`REDIS_URL`** or **`AGENT_MEM_INTEGRATION_REDIS_URL`** is set (skipped otherwise).

**Outstanding before calling M1 “closed”**

- **Registry-native tokens**: JWKS (`kid`) + key rotation + mint UX — today’s **`AGENT_MEM_JWT_HS256_SECRET`** path already supports per-request differentiated scopes and optional **`aud`/`iss`** checks, but not managed key distribution.

**Now executing (M2)**

- **`qna` hybrid (done in repo):** service-managed query embeddings (optional caller-supplied `queryEmbedding`) + optional **`memEmbedding`** on nodes; provider chain supports centralized embedding endpoint integration with deterministic local fallback. Repository adapters now expose vector nearest-neighbor candidate retrieval to complement recency/LSH paths, and Gemini rerank hooks are wired in query flow.
- **Workflow egress (partial):** typed **`workflow-manager-client`** (`definitions:register/list/get`, start/status) + webhook fallback (timeout/retries/idempotency/HMAC) are in repo — **still open:** canonical **Workflow Manager SDK** integration (full definition lifecycle/retries across instances, durable envelopes), **cron / system-job** sweep vs operator-only REST.


---

#### A. `packages/lib/gentic/mem` (core library)

Core library tasks establish types, traversal, scoring, and workflow contracts independent of Redis key layout specifics so persistence adapters can evolve. Tests here should be largely pure-domain with fixture graphs.

1. **Done** — Scaffold package path and exports under `packages/lib/src/gentic/mem` (consumed as `@repo/lib/gentic/mem`).
2. **Done** — Define MemNode/MemLink TypeScript schemas and validation; document reserved `userId` values for collective/system (§2.1).
3. **Done** — Repository / store port + **InMemoryMemRepository**; **`listNodeIdsForUser`** for decay sweeps.
4. **Partial** — Resolver + guard interfaces (**`StubMemSpaceResolver`** / **`AllowlistMemSpaceResolver`**, **`PermissiveMemPolicyGuard`**); tenant **`spaceName`** allowlist lives in **`apps/agent-mem/src/cms/agent-mem-spaces.ts`**, gated by **`AGENT_MEM_ENFORCE_SPACE_ALLOWLIST`**. Caller-scoped refinement still queued.
5. **Completed (Phase 1+)** — **`keyed`**, **`graph`**, **`qna`** (lexical + optional **stored-vector** cosine via **`memEmbedding`** / **`queryEmbedding`**) plus **`graph_semantic`** seed+expand planning; repository-level vector candidate retrieval and deeper merge/rerank flow are now wired.
6. **In progress** — Composite **ranking** + lexical / hybrid **qna** scores; widen further when managed embeddings + activation graph converge.
7. **Partial — decay sweep** — HTTP sweep route + **`inferRecencyDecayUpdates`**; orchestrate via **Workflow Manager / cron** instead of REST in production.
8. **Completed (Phase 1+)** — **`memWorkflowEventSchema`**: **`mem.node.added`**, **`mem.node.updated`** (reinforce / suppress), **`mem.link.upserted`**, **`mem.link.deleted`**, **`mem.sweep.recency_decay.completed`** (telemetry/webhook), with async processors now covering distillation, collective, link/reinforcement handling, and suppression propagation.
9. **Partial — A9 checkpoint envelope** — **`SweepCheckpoint`** Zod (`sweep/checkpoint.ts`) + **`POST …/recency-decay`** with **incremental Redis progress** (`sweep-progress` rows); fuller WM-owned checkpoint serialization + graph reprojection sweeps still queued.
10. **Partial** — Unit tests cover **keyed**, **graph**, **qna** (**lexical + embedding-blend fixtures**), **ranking**, **decay** / **infer** / **listNodeIds**; Redis integration when env set; **HTTP e2e** + workflow processor E2E next.

#### B. `apps/agent-mem` (service + dashboard)

Service tasks integrate persistence, auth, workers, and UI while delegating semantics to `packages/lib/gentic/mem`. Operational concerns (queues, backoff, dashboards) belong here exclusively.

1. **Done (REST §8 + sweep)** — Authenticated **add**, **query**, **link POST/DELETE**, **node links** (**`direction=outgoing|incoming`**), **`GET …/spaces`**, **suppress**, **reinforce**, **delete-by-user**, **sweep POST** + **checkpoint/progress GET** (**capabilities** to harden later).
2. **Done (scopes)** — **`AGENT_MEM_ALLOWED_SCOPES`** ceilings static token + JWT claims; optional **`AGENT_MEM_JWT_HS256_SECRET`** accepts HS256 **Bearer** with **`tenantId`** claim matching **`X-Tenant-Id`**, plus optional **`AGENT_MEM_JWT_ISSUER`** / **`AGENT_MEM_JWT_AUDIENCE`** binding. **B2 follow-on:** JWKS + key rotation when registry integration lands.
3. **Done** — **Injectable Redis** via env; enqueue **stub** fires after **`add`**, **`reinforce`**, **`suppress`** (**`mem.node.updated`**), link writes, decay sweep (**Workflow Manager adapter** pending).
4. **Async memory processors (completed, Phase 1+)** — distillation + collective derived nodes, link upsert/delete handling, reinforcement neighbor propagation, and suppression propagation are implemented in **`apps/agent-runtime`** by consuming AgentMem workflow events enqueued by `agent-mem` (durable enqueue via WM-first → `POST /jobs`).
5. **Collective memory (initial complete)** — collective output is anonymized (lightweight redaction heuristic in Phase 1) and written as `collective_fact` into allowed spaces, with suppression propagation now wired in async processors.
6. **Partial** — **`/dashboard/sweeps`** (checkpoint read + sweep **POST** tuning: maxNodes/batchSize) + **`/dashboard/retrieval`** (query playground incl. **qna** / **graph_semantic** + node lookup) + **`/dashboard/operations`** (queue lag/backlog posture, suppression/audit trails, workflow posture, and event metrics via **`GET /api/mem/operator/overview`**); activation graph editor + dense vector consoles still queued.
7. **Done (initial)** — operational page for queue lag/backlog and suppression/audit/event operator view shipped via **`/dashboard/operations`** and **`/api/mem/operator/overview`**. Remaining UX depth: activation graph-centric visualization and richer drill-down filters.
8. **Completed (Phase 1+)** — integration/e2e tests and load harness now exist (`workflow-routes.e2e.integration.test.ts`, `service-flows.e2e.integration.test.ts`, `scripts/load-harness.mjs`) including user-level memory deletion coverage in e2e and optional periodic delete in load harness; SLO runbook presets, thresholds, and baseline artifact outputs are now in place.

#### C. Milestones

Milestones gate demo readiness versus production hardening: early milestones prove API safety and basic retrieval, later milestones add collective materialization, sweeps, and operator-grade observability.

Milestone deliveries that include memory workflows assume the same constraint as §4: workflow definitions registered with the **Workflow Manager**, with execution hosted in **agent runtimes on system nodes** rather than conversational replicas.

- **M1 — Core slice** — per-caller differentiated scopes enabled via **`AGENT_MEM_JWT_HS256_SECRET`** + JWT claims (with optional **`aud`/`iss`** env checks); JWKS deferred to registry hardening.  
  - Library: **A1–A5** — **`keyed`**, **`qna`** (lexical + optional **`queryEmbedding`** / **`memEmbedding`** blend), **`graph`** + suppression-aware behavior.  
  - Service: **B1 REST surface** + **B2 scopes** (static token + optional HS256 JWT, **`AGENT_MEM_ALLOWED_SCOPES`** ceiling) + **B3 Redis** + enqueue **stub + optional webhook egress** + **@repo/lib** / **apps/agent-mem** vitest proofs.  
  - Workflow: **webhook client** (**timeout / retries / idempotency / optional HMAC**) + dev logging; WM **definition/instance API** remains build-plan row **4**.

- **M2 — Retrieval depth** *(current sprint)* —  
  - **A6–A8**: composite ranking across **keyed / graph / qna** (**lexical + bounded hybrid cosine when vectors present**); **decay sweep** + **A8** **`mem.sweep.recency_decay.completed`** (HTTP + webhook); embedding pipeline supports centralized provider integration + deterministic fallback, with repository-level vector nearest-neighbor candidate retrieval enabled. **Still queued:** **WM-driven** periodic sweeps vs REST.
  - **Async processing status:** distillation/collective, link/reinforcement handlers, and suppression propagation are implemented in `agent-runtime`; durable WM lifecycle is now integrated.
  - Reinforcement/suppression semantics reflected in retrieval and writes per §5 / §7.

- **M3 — Async graph convergence**  
  - **B4–B5** wired to system runtimes via **`agent-runtime` async processors** (distillation, collective, link/reinforcement, suppression propagation) and durable Workflow Manager lifecycle integration. **A9** sweep interfaces with at least one runnable sweep job; collective path remains behind policy gates.

- **M4 — Operator readiness + Phase 1 sign-off**  
  - **B6–B8** dashboard, observability pages, integration/e2e + load harness; latency and isolation exit criteria from §13.

