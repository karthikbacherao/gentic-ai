# B3 Agent Memory Architecture — Detailed Design

## A) Introduction and scope

This design document defines implementation-level decisions for AgentMem, the memory subsystem for Askable by Gentic agents. It translates architecture requirements for low-latency memory retrieval, graph-based activation, policy-compliant isolation, collective learning, and memory-to-knowledge promotion into concrete system design.

### Scope

In scope:

- memory space model and identity boundaries;
- MemNode and KnowledgeNode design;
- memory indexing and retrieval mode design (keyed, query, graph-mode);
- reinforcement, suppression, and workflow-triggered post-processing;
- self-learning promotion pathways and `.learnings` integration points;
- multimodal memory-ready node extensions.

Out of scope:

- model-provider prompt behavior;
- workflow-engine orchestration internals unrelated to memory contracts;
- non-memory subsystem storage architecture, except interface contracts.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B1` Agent definitions and governance controls | Internal architectural dependency | Supplies access controls, thought/decision tracing, and learning governance interfaces |
| `Part B5` Workflow architecture | Internal architectural dependency | Defines memory workflow trigger boundaries and step-level integration |
| `Part B4` Organizational knowledge architecture | Internal architectural dependency | Provides knowledge graph contracts and promotion targets for KnowledgeNodes |
| `Part B8` Knowledge and ingestion architecture | Internal architectural dependency | Source-to-graph ingestion and connector semantics feeding organizational knowledge |
| `Part C` Security and safety | Cross-cutting dependency | Enforces tenant/user isolation and memory access controls |
| `Part C` Compliance | Cross-cutting dependency | Defines retention, deletion, residency, and anonymization obligations |
| `Part C` Responsible AI and explainability | Cross-cutting dependency | Defines traceability and evidence requirements for retrieval decisions |
| Identity and tenant services | Platform service dependency | Resolves tenant/user/agent scope for every memory operation |
| Observability infrastructure | Platform service dependency | Correlates retrieval, workflow, and learning events |

## C) Core design

### C1. Memory spaces as explicit access compartments

#### Design choice
Represent memory in explicit spaces with identity tuple semantics: `space-name`, `tenant-id`, `user-id` (and `agent-id` for shared-agent boundaries).

#### Rationale
Compartmentalization prevents implicit memory bleed and gives policy engines deterministic scoping primitives.

### C2. Graph-first memory model over chronological-only storage

#### Design choice
Persist memory as nodes and links, with retrieval built on weighted graph activation rather than raw chronological replay.

#### Rationale
Conversational recall depends on relevance and contextual association, not strict timestamp order. Graph activation improves precision and reduces context-window waste.

### C3. Time-weighted retrievers to accommodate recency

#### Design choice
Use scoring functions that combine relevance, recency, reinforcement, and policy filters. Support retrieval strategies: keyed read, semantic query, graph-depth traversal.

#### Rationale
Recent context should influence retrieval without erasing durable long-term facts. Strategy configurability supports multiple task types and latency tiers.

### C4. MemNode vs KnowledgeNode specialization

#### Design choice
Treat `KnowledgeNode` as a specialized `MemNode` with stricter source provenance, ingestion lineage, and retrieval metadata contracts.

#### Rationale
Shared lineage model avoids duplicated infrastructure while preserving grounded-knowledge requirements.

### C5. Data transformers to build relational links and preserve privacy

#### Design choice
Memory post-processing pipelines enrich tags, infer links, and apply privacy/anonymization tags before collective learning eligibility.

#### Rationale
Transformation is required for high-quality retrieval and compliant aggregate learning. Raw memory should not directly drive collective outputs.

### C6. Memory workflows for distillation and promotion

#### Design choice
On memory add, trigger asynchronous workflows for summary distillation, preference extraction, outcome labeling, and optional knowledge promotion proposals.

#### Rationale
Separating write path from post-processing preserves low-latency writes while still enabling learning and quality improvements.

### C7. Collective learning under strict anonymization

#### Design choice
Maintain dual memory planes: user-isolated memory and anonymized collective learning artifacts, with explicit governance boundaries.

#### Rationale
Collective intelligence can improve outcomes, but only if identity leakage risk is structurally eliminated.

## D) Design specifications

### D1. Data structures

#### D1.1 MemorySpace

| Field | Type | Notes |
|-------|------|-------|
| `spaceId` | string | Canonical identifier |
| `spaceName` | string | Functional partition name |
| `tenantId` | string | Mandatory tenancy boundary |
| `userId` | string | User-scoped memory compartment |
| `agentId` | string (optional) | Shared-agent scope where needed |
| `policyProfileRef` | ref | Access and retention controls |
| `indexProfileRef` | ref | Index and retrieval tuning |

#### D1.2 MemNode

| Field | Type | Notes |
|-------|------|-------|
| `nodeId` | string | Stable node id |
| `spaceId` | string | Memory space association |
| `memoryClass` | enum | ShortTerm, LongTerm |
| `contentRef` | ref | Content payload reference |
| `contextTags` | map<string,string> | Conversational and situational tags |
| `timeTags` | object | Created/observed timestamps |
| `locationTags` | object | Location or channel metadata |
| `relevanceScore` | float | Retrieval ranking input |
| `recencyScore` | float | Time weighting input |
| `reinforcementCount` | integer | Access reinforcement marker |
| `suppressionState` | enum | Active, Repressed, Blocked |

#### D1.3 KnowledgeNode

| Field | Type | Notes |
|-------|------|-------|
| `nodeId` | string | Shared node identity model |
| `sourceRef` | ref | Grounding source pointer |
| `provenanceRef` | ref | Ingestion lineage |
| `knowledgeTags` | map<string,string> | Retrieval and taxonomy tags |
| `confidenceClass` | enum | Validation confidence bucket |
| `promotionOriginRef` | ref | Memory-promotion reference when applicable |

#### D1.4 MemoryLink

| Field | Type | Notes |
|-------|------|-------|
| `linkId` | string | Link identity |
| `fromNodeId` / `toNodeId` | string | Directed or undirected endpoints |
| `weight` | float | Traversal influence |
| `linkType` | enum | Temporal, topical, outcome, correction, inferred |
| `activationPolicyRef` | ref | Depth/breadth gating policy |

#### D1.5 MemoryQueryRequest

| Field | Type | Notes |
|-------|------|-------|
| `spaceId` | string | Target compartment |
| `agentId` | string | Caller identity |
| `userId` | string | User context |
| `query` | string | Natural language or keyed query |
| `retrievalMode` | enum | Keyed, Semantic, Graph |
| `depth` / `breadth` | integer/object | Graph traversal bounds |
| `strategy` | enum | Related, Recent, OutcomeBiased, Hybrid |
| `filters` | object | Tag and policy filters |

### D2. System design

### D2.1 Logical components

| Component | Responsibility | Boundary notes |
|-----------|----------------|----------------|
| Space Manager | Creates and validates memory spaces | Enforces identity tuple and assignment |
| Node Store | Persists MemNodes and KnowledgeNodes | Must support version-safe updates |
| Link Store | Persists graph links and weights | Supports traversal-optimized lookup |
| Index Service | Supports keyed and semantic retrieval | Isolation-aware indexing |
| Retrieval Engine | Executes strategy-scored retrieval and graph activation | Enforces policy filters before return |
| Memory Workflow Processor | Distills and enriches memory asynchronously | Handles summary/preference/outcome pipelines |
| Promotion Controller | Governs memory-to-knowledge promotion | Requires policy and provenance checks |
| Suppression Monitor | Represses or blocks nodes by policy/risk | Must be auditable and reversible |

### D2.2 Latency classes and SLO envelopes

| Operation class | Target envelope | Notes |
|-----------------|-----------------|-------|
| Keyed memory read (`mem.get`) | 5-10 ms class | Hot-path user preferences and compact facts |
| Semantic memory query (`mem.query`) | Sub-second class | User-level QnA and contextual recall |
| Graph retrieval query | 200-300 ms class | Depth-limited activation and ranked node return |
| Memory add + sync ack | Low-latency write path | Async enrichment and link updates follow |

### D2.3 Retrieval policies

- `DepthFirstLoudest`: starts with top weighted node and expands outwards.
- `HybridTopNGraph`: seeds from top-n index then activates graph neighborhoods.
- `FilteredRelated`: applies strict tag and policy filters before expansion.
- `OutcomeBiased`: weights nodes with stronger labeled outcomes for similar tasks.

Policy controls must define maximum depth, breadth range, suppression checks, and fallback behavior.

### D3. Component interactions

### D3.1 Realtime retrieval flow

1. Agent issues `mem.get` or `mem.query` with scoped identity.
2. Space Manager validates access permissions for space tuple.
3. Retrieval Engine resolves strategy and applies policy filters.
4. Index Service and Link Store provide candidate nodes.
5. Ranked result set is returned with relevance/recency ordering.
6. Reinforcement update event is emitted asynchronously.

### D3.2 Memory add and workflow trigger flow

1. Agent writes memory event to a target space.
2. Node Store persists MemNode and returns write acknowledgement.
3. Memory Workflow Processor consumes add event.
4. Processor derives summary/preference/outcome tags and updates node metadata.
5. Link Store receives inferred relation updates.
6. Promotion Controller evaluates candidate KnowledgeNode creation when criteria are met.

### D3.3 Collective learning flow

1. Eligible memory signals pass anonymization transformer.
2. Collective aggregator updates non-identifying outcome trends.
3. Retrieval Engine may include collective artifacts under policy.
4. Observability pipeline logs aggregate usage and policy decisions.

### D3.4 Caller-agent preference inference flow

1. Caller agent queries user preference memory space for call-window preference.
2. If unavailable, query falls back to approved anonymized collective patterns.
3. Agent selects action with policy-compliant inference.
4. Newly confirmed preference is written back to user preference space.
5. Trace and decision artifacts are emitted for audit.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | MemorySpace model, MemNode storage, `mem.get` and basic `mem.query`, tenant/user isolation checks, baseline indexing, memory add triggers | Hot-path reads and basic queries meet target envelopes; access controls block out-of-scope access |
| **Phase 2** | Graph link model, graph retrieval mode, reinforcement/suppression controls, workflow distillation pipelines, collective anonymized learning path | Graph queries meet envelope; suppression and anonymization are auditable; workflow enrichment stable |
| **Phase 3** | KnowledgeNode promotion governance, advanced hybrid retrieval strategies, multimodal node extensions, adaptive policy tuning and replay tooling | Promotion and multimodal retrieval are policy-safe; retrieval quality and explainability pass release gates |

---

## Design notes and deferred decisions

- Exact storage/index technologies remain intentionally open.
- Scoring function coefficients (relevance/recency/reinforcement balance) are deferred to evaluation design.
- Region-specific anonymization and retention profiles are controlled by compliance policy packs and finalized with legal/GRC review.
