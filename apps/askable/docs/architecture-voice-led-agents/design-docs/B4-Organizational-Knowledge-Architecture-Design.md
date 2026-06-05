# B4 Organizational Knowledge Architecture — Detailed Design

## A) Introduction and scope

This design document specifies how organizational knowledge is ingested, structured as tenant-scoped knowledge graphs, activated by queries through **knowledge regions** and **triggers**, and delivered as **Knowledge as a Service** to agents with provenance and authorization enforcement.

### Scope

In scope:

- knowledge region and regional summary representation;
- knowledge links and trigger evaluation;
- hybrid retrieval (top-n + graph activation with depth and breadth);
- schema evolution and graph-wide reprojection workflows;
- knowledge agent roles for trusted-source updates;
- post-processing pipelines (enrichment, tagging, de-identification hooks);
- integration contracts with agent runtime and memory (`B3`).

Out of scope:

- specific vector database or graph engine products;
- LLM prompt templates;
- legal classification of content (policy packs supply constraints).

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B3` Agent memory architecture | Internal | Distinguishes MemGraph from organizational knowledge graph; promotion boundaries |
| `Part B5` Workflow architecture | Internal | Memory/knowledge post-processing and approval workflows |
| `Part B6` Runtime execution architecture | Internal | Retrieval invocation, policy gates, correlation |
| `Part B8` Knowledge and ingestion architecture | Internal | Source-to-graph ETL and connector semantics |
| `Part B2` Guardrails and alignment | Internal | Content and retrieval policy enforcement |
| `Part C` Security, compliance, responsible AI | Cross-cutting | AuthZ at query, retention, audit, explainability |

## C) Core design

### C1. Knowledge regions with bounded regional summaries

#### Design choice
Model regions as first-class objects with stable identifiers, membership rules, and a **regional summary** artifact updated on ingestion or schedule.

#### Rationale
Summaries allow fast region-level relevance without loading entire subgraphs.

### C2. Static links versus query-time triggers

#### Design choice
Persist **knowledge links** as durable graph edges; evaluate **triggers** only during retrieval to compute **activated** subgraphs.

#### Rationale
Separates durable topology from ephemeral query activation, simplifying audit and replay.

### C3. Hybrid retrieval planner

#### Design choice
Planner phase: (1) ranked top-n from index; (2) seed activation; (3) depth-limited expansion; (4) breadth-constrained fan-out; (5) policy filter; (6) merge and rank for grounding context.

#### Rationale
Balances latency with recall; bounds worst-case traversal cost. Numeric retrieval SLO envelopes (top-n HNSW, classified top-n, region consult, hybrid at depth 3, async community sweeps) are normative in **`Askable-Knowledge-Graph-Design-Specification.md` §13**.

### C4. Schema evolution via resumable graph jobs

#### Design choice
On schema version bump, enqueue a **full traversal** job that rewrites retrieval-oriented fields per node with checkpointing.

#### Rationale
Correctness over partial updates; operability via resumability.

### C5. Knowledge agents and governed self-update

#### Design choice
Knowledge agents emit **proposed** graph mutations; production writes require policy mode (auto vs approval) and emit audit events.

#### Rationale
Prevents silent graph drift and preserves provenance.

## D) Design specifications

### D1. Data structures

#### D1.1 KnowledgeRegion

| Field | Type | Notes |
|-------|------|-------|
| `regionId` | string | Stable id |
| `tenantId` | string | Tenancy |
| `summaryRef` | ref | Regional summary blob |
| `memberRuleRef` | ref | Inclusion rules for nodes |
| `version` | string | Region definition version |

#### D1.2 KnowledgeLink

| Field | Type | Notes |
|-------|------|-------|
| `linkId` | string | Unique link |
| `fromNodeId` / `toNodeId` | string | Endpoints |
| `linkType` | enum | Semantic edge type |
| `weight` | float | Default traversal weight |

#### D1.3 KnowledgeTriggerRule

| Field | Type | Notes |
|-------|------|-------|
| `ruleId` | string | Unique rule |
| `matchPatternRef` | ref | Query/node match definition |
| `targetLinkTypes` | array | Which links may fire |
| `maxDepth` | integer | Depth cap |
| `maxBreadth` | integer | Fan-out cap |

#### D1.4 KnowledgeQueryPlan (artifact)

| Field | Type | Notes |
|-------|------|-------|
| `planId` | string | Correlation id |
| `seedNodeIds` | array | From top-n |
| `activatedRegionIds` | array | Permitted regions |
| `activatedNodeIds` | array | Final grounding set |
| `policySnapshotRefs` | array | AuthZ and guardrail snapshots |

### D2. System design

| Component | Responsibility |
|-----------|------------------|
| Region Registry | CRUD for regions and summaries |
| Graph Store | Nodes and links persistence |
| Trigger Engine | Evaluates triggers per query plan |
| Hybrid Retrieval Planner | Builds activation and merge strategy |
| Schema Migration Worker | Full-graph reprojection jobs |
| Knowledge Agent Runtime | Proposes updates from trusted sources |
| Grounding Context Assembler | Packages activated subgraph for agent |

### D3. Component interactions

1. Ingestion pipeline (`B8`) writes nodes, links, and region membership.
2. Regional summary job updates `summaryRef`.
3. Agent issues knowledge query with tenant and agent scope.
4. AuthZ layer filters permitted regions and nodes.
5. Planner runs top-n + trigger expansion under depth/breadth.
6. `KnowledgeQueryPlan` persisted for explainability.
7. Grounding assembler returns attributed snippets to runtime.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Regions + links model, top-n retrieval, basic triggers, authZ at query, query plan artifacts | Grounding only from authorized activated sets; provenance on every chunk |
| **Phase 2** | Full hybrid planner (depth/breadth), regional summaries, post-processing workflows, knowledge agent propose path | Latency within agreed envelopes; migrations resumable |
| **Phase 3** | Advanced trigger libraries, simulation/eval harness for retrieval quality, automated schema-diff tooling, optional autonomous update modes with dual-control | Organizations can evolve graphs safely; regressions detectable pre-release |

---

## Design notes and deferred decisions

- Optimal default depth/breadth per vertical remains an evaluation exercise.
- Conflict resolution when triggers overlap multiple regions requires product policy.
- Cross-region reference integrity rules TBD with data governance.
