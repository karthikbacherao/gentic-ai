#### C1. AgentMem & MemGraph design doc

### 1. Introduction and Scope

This design defines the implementation of AgentMem and MemGraph for Phase 1, aligned to architecture sections B3 and B4. The objective is to provide low-latency memory retrieval for live conversations, strict tenant and user isolation, and auditable memory evolution through workflow-driven post-processing.

In scope for this design:

- Memory as a graph using MemNodes, weighted links, and workflow-derived connected nodes.
- Space-based partitioning with `space-name`, `tenant-id`, `user-id`, and optional `agent-id`.
- Retrieval modes: keyed reads, configured semantic retrieval (RAG), NL QnA, and graph/activation traversal.
- Reinforcement and suppression mechanics.
- Memory workflows, schema sweeps, and collective memory materialization.
- Tenant controls, privacy hooks, operational dashboards, test hooks, and load testing.
- Service boundaries: core library in `packages/lib/gentic/mem`, service and debug APIs in `apps/agent-mem`.

Out of scope for Phase 1:

- Full multimodal memory persistence (v2 roadmap).
- Cross-tenant raw data pooling.
- Unauthenticated REST access.

### 2. Memory as a Graph

#### 2.1 Memory Spaces and Partitioning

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

#### 2.1.2 Agent spaces - what are the different spaces an agent has access to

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

MemGraph is a weighted directed graph:

- Vertex = `MemNode`
- Edge = `MemLink`
- Link weights evolve via reinforcement/decay and policy filters.

#### 2.2.1 Structure of a MemNode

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
  derivedNodes: {
    nodeId: string
    relationType: "derived_from" | "distills" | "summarizes" | "outcome_of" | "connected"
    createdByWorkflow: string
    createdAt: timestamp
    confidence?: number
  }[]
  activations: {
    schemaVersion: string
    defaultProfile: string
    roleProfiles: {
      role: "sales" | "support" | "system" | string
      enabledTypes: ("topical" | "collective" | "outcome_focused" | "dynamic")[]
      config: {
        topicalMaxNodes?: number
        collectiveMaxNodes?: number
        outcomeWindowDays?: number
        dynamicQueries?: string[]
      }
    }[]
  }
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

`derivedNodes` is the canonical list of connected nodes created by memory workflows from this node. It supports explainability for "what this node produced later" and enables hybrid retrieval to activate distilled context quickly.

#### 2.2.2 Derived MemNodes and Node Types

Phase 1 node types:

- `raw_turn`: minimally processed turn memory.
- `distilled_fact`: extracted durable fact.
- `preference`: user preference and constraints.
- `outcome`: result labels (won/lost/callback/etc.).
- `summary`: synthesized thread summary.
- `knowledge_ref`: memory pointer to knowledge evidence.
- `collective_pattern`: anonymized aggregate pattern (system-generated).

Derived node generation:

- `raw_turn` is written in hot path.
- async workflows derive `distilled_fact`, `preference`, `outcome`, `summary`.
- collective jobs emit `collective_pattern` in collective spaces only.
- each derivation appends a `derivedNodes[]` entry to the origin node and creates graph links for connected retrieval.

Connected node behavior:

- connected nodes are traversable in graph mode and activation mode.
- connected nodes are included in hybrid retrieval only after policy checks.
- connected node traversals return derivation metadata (`relationType`, `createdByWorkflow`) for debugging and auditability.

#### 2.2.3 Mem Node Tags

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

#### 3.1 Retrieval Modes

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
- MemGraph then activates connected nodes (including `derivedNodes`) to enrich final context.
- activation depth and node caps are schema-driven and role-specific.

#### 3.2 Memory Activation

Activation pipeline:

1. Resolve allowed spaces for caller.
2. Seed candidates by lexical/semantic match.
3. Resolve activation schema profile (default + role override).
4. Apply connected-node + link traversal (`depth`, `fanout`, `strategy`).
5. Run configured activation types (topical, collective, outcome-focused, dynamic).
6. Score each node: relevance + recency + reinforcement - suppression.
7. Apply policy masks and final filters.
8. Return activated set with explainability metadata and activation traces.

Activations are dynamic triggers configured via graph schema:

- default activation profile applies to all roles.
- role-specific profiles override defaults (for example `sales` vs `support`).
- schema controls per-activation limits, ordering, and enabled query expansions.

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
  sales:   { outcome_focused: on, collective: on, dynamic: ["pricing_objections"] }
  support: { topical: on, collective: limited, dynamic: ["similar_resolution_paths"] }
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

#### 3.3 Reinforcement

Reinforcement updates are asynchronous and auditable:

- positive signals: successful retrieval reuse, user confirmation, positive outcome association.
- dampening: time decay, low confidence, stale references.
- suppression override always takes precedence.

Controls:

- decay window per tenant.
- max reinforcement cap per node/link.
- quality floor for reinforcement eligibility.

### 4. Mem Workflows

#### 4.1 Schematic Derivation

Memory workflows are schema-driven. A memory schema defines:

- required distillations on each core memory add.
- optional regional activation link rules.
- default activation profiles and role-specific activation overrides.
- promotion candidates and validation checks.

Regional schemas may add activation links for relevance in specific geographies, products, or compliance zones.

#### 4.1.1 Memory Sweeps to update schema

Schema sweeps are resumable batch jobs that reprocess existing nodes when schema versions change.

Sweep requirements:

- versioned checkpoints.
- tenant-scoped execution windows.
- dry-run mode with diff counts.
- rollback by writing new corrected versions, not destructive rewrites.

#### 4.1 Mem Add Workflow

Hot path:

1. write core `raw_turn` node.
2. enqueue memory workflow event.
3. return control without waiting for distillation graph repair.

Async path:

1. distill facts/preferences/outcomes/summaries.
2. write `derivedNodes` relations on source nodes.
3. update/add links and activation-ready connected edges.
4. apply tags and policy metadata.
5. emit reinforcement baseline and retrieval projections.
6. refresh activation schema projections if role/profile mappings changed.

#### 4.2 Collective Memory Workflows

Collective pipeline:

1. consume eligible individual memory outcomes.
2. anonymize + aggregate by tenant and policy region.
3. materialize `collective_pattern` nodes.
4. publish read-only snapshots for runtime retrieval.

No direct PII-bearing node can enter collective spaces.

### 5. Memory - Tenant Management

Tenant configuration is stored and enforced per tenant:

- allowed spaces and agent bindings.
- retrieval mode enablement.
- depth/fanout defaults and caps.
- retention, decay, and suppression policies.

#### 5.1 Reinforcement Config

Configurable per tenant:

- reinforcement weight factors.
- decay interval.
- max node/link weight.
- outcome multipliers.
- min quality threshold.

#### 5.2 Suppression/negative filters

Suppression sources:

- compliance policies.
- toxicity and unsafe content monitors.
- tenant-admin manual suppression.
- legal hold or user deletion requests.

Suppressed nodes remain durable for audit if required, but are excluded from retrieval views unless privileged forensic access is authorized.

### 5. Data Privacy and Compliance Hooks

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

### 5. Performance Requirements

Architecture targets for Phase 1 validation:

- keyed read: 5-10 ms class for small, cached reads.
- NL QnA: sub-second typical query latency.
- graph retrieval: 200-300 ms class with bounded depth.
- memory add hot path: non-blocking enqueue and durable write.

Operational targets:

- p95 and p99 latency reported by tenant and mode.
- queue lag and sweep lag visible in dashboard.
- degraded-read state surfaced when async graph updates fall behind configured windows.

### 5. Mem as a Service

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

### 6. Mem Dashboard - administration and debugging

Dashboard capabilities (admin/internal):

- browse spaces and nodes by tenant/user/agent.
- inspect activation paths and score components.
- compare retrieval mode outputs side-by-side.
- view suppression and reinforcement histories.
- run safe replay for a query against historical schema versions.
- monitor workflow queue lag and sweep progress.

### 7. Testability and Test Hooks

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

### Detailed Example - Askable Sales Agent (1-month journey)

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
- `derivedNodes[]` on the source turn links to created fact/preference/summary nodes.

#### Visit 2 (Day 7) - Pricing and ROI objection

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
- source nodes record new `derivedNodes[]` references and connected edges.

#### Visit 4 (Day 22) - Compliance and trust check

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

### Detailed Example - Askable Customer Support Agent (1-month journey)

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

- `derivedNodes[]` links purchase outcome to earlier sizing preference nodes.
- reinforcement increases on nodes that informed successful conversion.

#### Visit 3 (Day 11) - Delivery tracking question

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

### 9. Performance - load tests and throughput measurements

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

### 8. Implementation plan and tasks

#### A. `packages/lib/gentic/mem` (core library)

1. Define MemNode/MemLink TypeScript schemas and validation.
2. Implement space resolver and policy guard interface.
3. Build retrieval engine (`keyed`, `qna`, `graph`) with explainability payloads.
4. Implement scoring pipeline (relevance, recency, reinforcement, suppression).
5. Add reinforcement/decay processor contracts.
6. Define workflow event contracts for mem add, distillation, and collective materialization.
7. Add schema sweep/reprojection runner interfaces and checkpoint model.
8. Ship unit and deterministic traversal fixtures.

#### B. `apps/agent-mem` (service + dashboard)

1. Create authenticated REST debug APIs for add/query/node/suppress/reinforce/delete-by-user.
2. Implement API token middleware with tenant binding and capability scopes.
3. Add service adapters for Redis persistence and queue processors.
4. Implement memory workflow workers (distillation, link update, reinforcement update).
5. Implement collective memory workflow workers with anonymization guards.
6. Create admin dashboard pages for retrieval inspection and activation graphs.
7. Add operational pages for queue lag, sweep status, suppression events, and audit trails.
8. Add integration/e2e tests and load test harness scripts, including user-level memory deletion coverage.

#### C. Milestones

- **M1**: Core data model + keyed retrieval + token-authenticated API skeleton.
- **M2**: QnA/graph retrieval + reinforcement/suppression + explainability payload.
- **M3**: Memory workflows + collective materialization + schema sweeps.
- **M4**: Dashboard + load tests + compliance test hooks + Phase 1 sign-off.

