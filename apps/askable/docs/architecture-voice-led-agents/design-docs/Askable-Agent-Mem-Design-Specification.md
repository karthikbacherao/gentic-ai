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
- `POST /api/mem/query`
- `GET /api/mem/node/:id`
- `POST /api/mem/suppress`
- `POST /api/mem/reinforce`
- `DELETE /api/mem/user/:userId`

`DELETE /api/mem/user/:userId` behavior:

- deletes all memory nodes and links for the target `tenantId + userId`.
- performs hard-delete or policy-configured soft-delete based on compliance settings.
- enqueues cleanup for derived nodes, graph links, and retrieval projections.
- emits immutable audit entries with actor, reason, timestamp, and deleted counts.
- requires capability scope such as `mem:delete:user` in the API token.

All REST endpoints must require API token authentication. Minimum requirement for Phase 1:

- `Authorization: Bearer <token>`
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

Exit criteria:

- architecture latency classes are met or documented with mitigations.
- no cross-tenant leakage under stress tests.
- degraded-read mode is explicit and observable.

### 14. Implementation plan and tasks

The implementation plan sequences shared library contracts before service wiring so multiple consumers can adopt memory APIs without duplication. Tasks are intentionally vertical slices bounded by milestones to keep Phase 1 delivery reviewable.

#### A. `packages/lib/gentic/mem` (core library)

Core library tasks establish types, traversal, scoring, and workflow contracts independent of Redis key layout specifics so persistence adapters can evolve. Tests here should be largely pure-domain with fixture graphs.

1. Define MemNode/MemLink TypeScript schemas and validation.
2. Implement space resolver and policy guard interface.
3. Build retrieval engine (`keyed`, `qna`, `graph`) with explainability payloads.
4. Implement scoring pipeline (relevance, recency, reinforcement, suppression).
5. Add reinforcement/decay processor contracts.
6. Define workflow event contracts for mem add, distillation, and collective materialization.
7. Add schema sweep/reprojection runner interfaces and checkpoint model.
8. Ship unit and deterministic traversal fixtures.

#### B. `apps/agent-mem` (service + dashboard)

Service tasks integrate persistence, auth, workers, and UI while delegating semantics to `packages/lib/gentic/mem`. Operational concerns (queues, backoff, dashboards) belong here exclusively.

1. Create authenticated REST debug APIs for add/query/node/suppress/reinforce/delete-by-user.
2. Implement API token middleware with tenant binding and capability scopes.
3. Add service adapters for Redis persistence and queue processors.
4. Implement memory workflow workers (distillation, link update, reinforcement update).
5. Implement collective memory workflow workers with anonymization guards.
6. Create admin dashboard pages for retrieval inspection and activation graphs.
7. Add operational pages for queue lag, sweep status, suppression events, and audit trails.
8. Add integration/e2e tests and load test harness scripts, including user-level memory deletion coverage.

#### C. Milestones

Milestones gate demo readiness versus production hardening: early milestones prove API safety and basic retrieval, later milestones add collective materialization, sweeps, and operator-grade observability.

- **M1**: Core data model + keyed retrieval + token-authenticated API skeleton.
- **M2**: QnA/graph retrieval + reinforcement/suppression + explainability payload.
- **M3**: Memory workflows + collective materialization + schema sweeps.
- **M4**: Dashboard + load tests + compliance test hooks + Phase 1 sign-off.

