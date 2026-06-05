# Askable Knowledge Graph — Design Specification

| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | May 12, 2026 |
| **Status** | Draft |
| **Audience** | Architects, principal engineers, retrieval and knowledge platform engineers, security and compliance reviewers |
| **Aligns to** | `Askable-Gentic-AI-Platform-Architecture-Spec.md` (Part **B3**, **B4**, **B8**); `Askable-Knowledge-Ingestion-Design-Specification.md`; `Askable-Agent-Mem-Design-Specification.md`; `Askable-Agent-Mem-Phase-3-Graph-Schema-Design.md`; `B4-Organizational-Knowledge-Architecture-Design.md` |

#### KG1. Knowledge Graph design doc

This subsection titles the canonical **organizational knowledge graph** specification for Askable by Gentic. Headings below are the normative design contract for implementation, testing, and operational review unless superseded by an explicit ADR. Runtime and service behavior for **organizational knowledge** must be traceable to sections here or to follow-on ADRs.

The knowledge graph is **schema-first**, analogous to Phase 3 **MemGraph** semantics: durable **KnowledgeNode** and **KnowledgeEdge** records hold facts and topology; **KnowledgeGraphSchema** (versioned, tenant-aware) owns derivation rules, NER and relationship-extraction configuration, activation profiles, trigger catalogs, and retrieval plans. Volatile query-time behavior is compiled into **`KnowledgeActivationPlan`** and recorded in **`KnowledgeQueryTrace`** artifacts for audit and replay.

---

### 1. Introduction and scope

#### 1.1 Purpose

This design specifies how **tenant-scoped organizational knowledge** is represented as a **typed, weighted, region-partitioned graph** optimized for **GraphRAG-style** retrieval: semantic seeds, bounded graph expansion, **knowledge regions** (topic-aligned subgraphs), **region-level aggregates** (**`community_summary`**, **`community_learnings`**, **`community_insights`**), and **hybrid** retrieval that merges index-ranked slices with activation-driven subgraph assembly.

#### 1.2 Terminology: regions versus communities

In GraphRAG and related literature, a **community** is a cluster of nodes that share topical or structural cohesion, often summarized for coarse retrieval. In this platform, that notion is named a **knowledge region** (or **region**): a first-class, stable-scoped grouping of knowledge nodes and edges with membership rules, optional **community detection** outputs, and a **region summary** surface for planners. **Throughout this document the term *region* is used**; readers may mentally substitute *community* when comparing to GraphRAG papers and tooling.

#### 1.3 Knowledge graph nodes at a glance

A **knowledge graph** is a directed graph:

- **Vertex** = `KnowledgeNode` (and specialized projections such as **Entity** nodes materialized from NER).
- **Edge** = `KnowledgeEdge` (typed, weighted, optionally time-bounded, with provenance).

Nodes are created by **ingestion** and **post-ingestion workflows** (summaries, facts, **learnings**, **insight** nodes, gap analysis, link inference). **Derivations** and **distillations** are **not** embedded as ad hoc blobs on each node; they are declared in **KnowledgeGraphSchema** and realized as typed nodes linked to sources, matching the separation principle in `Askable-Agent-Mem-Phase-3-Graph-Schema-Design.md`.

#### 1.4 In scope

- Knowledge node types, topical tagging, entity and relationship extraction driven by schema.
- Knowledge regions: detection, summaries, membership, cross-region **non-topical** bridges.
- Knowledge graph schema: NER/RE config, derivation rules, activation and trigger profiles.
- Workflows on add, update, delete, reindex, and schema migration.
- Retrieval semantics: hybrid top-n + graph activation; depth and breadth; node-type filters; neighborhood queries within a region and across **K** nearest regions (configurable **K**).
- **HNSW** (or equivalent ANN) indexes scoped per tenant (and per region where configured) for approximate nearest-neighbor retrieval over node embeddings.
- Explainability: query plans, activation traces, provenance to raw or source nodes.

#### 1.5 Out of scope

- Choice of specific graph database SKU or vector engine product.
- LLM prompt templates for extractors and summarizers.
- Legal classification of regulated content (policy packs express constraints; counsel interprets law).

---

### 2. Knowledge graph as a graph (topology and indexes)

#### 2.1 Partitioning and tenancy

Every node and edge resolves to a scope the policy layer can allow or deny **before** read or write. Minimum partition identity:

`{ tenantId, knowledgeCollectionId?, regionId? }`

Rules:

- **`tenantId`** is mandatory on all knowledge artifacts.
- **`userId`** is used when knowledge is user-specific (rare for organizational corpora); otherwise a reserved value (for example `org` or `shared`) may apply per tenant policy.
- **Authorization at query time** filters nodes and regions per agent, role, and data-class rules (see architecture **B4**).

#### 2.2 Dual plane: data graph and schema graph

Mirroring Phase 3 memory direction:

| Plane | Holds | Does not hold |
|-------|--------|----------------|
| **Data graph** | `KnowledgeNode`, `KnowledgeEdge`, embeddings, region membership | Per-node copy of activation rules |
| **Schema graph** | `KnowledgeGraphSchema`: ontology, NER/RE, derivations, triggers, caps | Durable user-specific facts |

At query time the runtime compiles **`KnowledgeActivationPlan`** from schema + caller context + tenant defaults.

#### 2.3 HNSW and community-oriented indexes

The platform maintains **approximate nearest neighbor** structures (architecturally **HNSW** or equivalent) over **node embeddings** subject to:

- **Tenant isolation**: separate logical index partitions per tenant (physical co-location is an implementation detail).
- **Region-scoped indexes** (optional): when enabled, ANN queries default to “within this `regionId`” for latency and precision; cross-region fallbacks are explicit query modes.
- **Community detection artifacts**: algorithms (for example Leiden / Louvain / label propagation) may emit **`regionId` assignments** or **soft membership scores** stored as attributes or edges (`membership_of`, weight = confidence). Detection runs as **async workflows** after batch ingest or on schedule, not on the synchronous ingest hot path unless a tenant opts into stricter inline mode with SLO trade-offs.
- **Latency targets**: numeric p95 envelopes per operation class are defined in **§13** (for example **10 ms** / **≤ 50 ms** for unclassified top-n HNSW; **300–500 ms** for classified and depth-3 hybrid paths).

ASCII index view:

```text
Tenant T
  +-- Global knowledge HNSW (all permitted nodes)
  +-- Per-region HNSW (region R1, R2, ...)
  +-- Auxiliary: nodeType / region posting lists (for filtered ANN + graph merge)
```

---

### 3. Difference between KnowledgeNode and MemNode

Knowledge nodes extend the **same lineage** as memory nodes (architecture **B3.2**: KnowledgeNode as specialized Mem-like artifact) but differ in **origin**, **governance**, and **graph operations**.

| Aspect | **MemNode** | **KnowledgeNode** |
|--------|-------------|-------------------|
| **Primary origin** | Conversational and workflow distillation (`raw_turn` → facts, preferences, outcomes). | **Ingestion** of organizational documents and trusted sources; optional promotion from memory under governance. |
| **Provenance** | Session- and user-scoped; collective paths are anonymized aggregates. | **Source-grounded**: document version, URI, checksum, connector id, extraction span where applicable. |
| **Topology driver** | Interaction patterns, reinforcement, suppression. | **Document structure**, **schema-defined NER/RE**, **region membership**, **cross-region bridges**. |
| **Typical retrieval** | Hybrid semantic + graph activation in **user memory spaces**. | Hybrid **top-n** from knowledge index + **region-bounded** activation + **triggers** (including gap-driven dynamic queries). |
| **Reinforcement** | Access-count and outcome-linked strengthening per user/space policy. | Optional **quality** and **usage** signals; must respect **immutable evidence** constraints (no silent overwrite of source-aligned text without versioning). |

**Contract:** MemGraph and the organizational knowledge graph remain **logically distinct stores** with explicit **promotion** and **reference** edges (`knowledge_ref` in memory points into knowledge ids). Retrieval merges are policy-gated after each plane returns attributed candidates.

---

### 4. Knowledge graph schema

#### 4.1 KnowledgeGraphSchema responsibilities

`KnowledgeGraphSchema` is versioned per tenant (and optionally per `knowledgeCollectionId`). It defines:

1. **Node type ontology** — allowed `nodeType` values, validation rules, default embeddings strategy.
2. **Edge type ontology** — `edgeType` catalog, cardinality hints, traversal weights.
3. **NER configuration** — enabled languages, entity types, linking strategy (string match, fuzzy, KB id).
4. **Relationship extraction (RE)** — allowed predicates, confidence thresholds, human-in-the-loop flags.
5. **Derivation rules** — which workflows fire on ingest/update; output node types; link types to parent **raw** or **source** nodes.
6. **Topical tag policy** — namespaces (`topic:*`, `product:*`, …), required vs optional, alignment to **region** assignment.
7. **Region model** — detection method, minimum cluster size, **`community_summary`** refresh policy, materialization of **`regional_learnings`** / **`regional_insights`** from **`learnings`** and **`insight`** nodes for digest-style guidance, **cross-region bridge** edge types (`related_practice`, `see_also`, `dependency`, …).
8. **Activation profiles** — default and role overrides: depth, breadth, max nodes, trigger budgets, **K-nearest-regions** for cross-region expansion.
9. **Knowledge triggers** — contextual activation rules evaluated during query (section 10).
10. **Suppression and access** — bindings to policy packs (PII class, retention, geo).

Illustrative excerpt:

```text
knowledgeGraphSchema:
  version: "kg-2026.05"
  tenantId: "acme"

  ner:
    enabled: true
    languages: ["en"]
    entityTypes: ["ORG", "PRODUCT", "POLICY", "LOCATION", "PERSON"]
    mintEntityNodes: true
    linkEntitiesToKnowledgeNodes: true

  relationshipExtraction:
    enabled: true
    allowedPredicates:
      - applies_to
      - supersedes
      - contradicts
      - depends_on
    minConfidence: 0.62
    humanReviewBelow: 0.72

  derivations:
    onDocumentIngest:
      - id: "derive-summary"
        outputNodeType: "summary"
        links: [{ type: "derived_from", to: "source_chunk" }]
      - id: "derive-facts"
        outputNodeType: "fact"
      - id: "derive-learnings"
        outputNodeType: "learnings"
      - id: "derive-insight"
        outputNodeType: "insight"
        gate: "requires_expert_attribution"
      - id: "derive-applications"
        outputNodeType: "application"
      - id: "derive-questions-answered"
        outputNodeType: "questions_answered"
      - id: "derive-gaps"
        outputNodeType: "knowledge_gap"

  regions:
    detection: "leiden"
    minCommunitySize: 4
    refreshSummaries: "on_ingest_or_daily"
    materializeRegionalDigests: ["regional_learnings", "regional_insights"]
    digestSourceNodeTypes: ["learnings", "insight"]
    allowNonTopicalBridges: true
    bridgeEdgeTypes: ["see_also", "cross_region_dependency"]

  activationProfiles:
    default:
      hybridTopN: 24
      maxGraphNodes: 120
      triggerDepth: 3
      minHopDistance: 0
      maxHopDistance: 5
      nearestRegions: 2
    sales:
      hybridTopN: 32
      triggerDepth: 4
      nearestRegions: 3
```

#### 4.2 Entity nodes and relationship edges

When **`mintEntityNodes`** is true, NER outputs create **`entity`** nodes (deduplicated per tenant by canonical key). RE outputs create **`KnowledgeEdge`** records:

- `fromNodeId` / `toNodeId` may bind **entity–entity**, **entity–knowledge**, or **knowledge–knowledge** depending on predicate semantics defined in schema.
- Each edge carries **`confidence`**, **`extractorModelId`**, **`ruleId`**, and **`sourceSpanRef`** for defensibility.

---

### 5. KnowledgeNode structure

#### 5.1 Canonical record

Derivation and activation behavior are **intentionally excluded** from the core payload and live in **KnowledgeGraphSchema**, matching Mem design philosophy.

```text
KnowledgeNode {
  id: string
  tenantId: string
  knowledgeCollectionId: string
  regionId: string | null          // null until community detection assigns
  nodeType: string                 // from ontology (section 6)
  content: {
    text: string
    summary?: string
    structured?: object            // typed slots per nodeType (e.g., gap list, Q/A pairs)
    attributes?: object
  }
  topicalTags: string[]            // e.g. topic:billing, product:crm-x — community association
  embeddingRef?: string            // pointer/version into vector index
  createdAt: timestamp
  updatedAt: timestamp
  source: {
    type: string                   // document, web, ticket_system, ...
    refId: string
    version?: string
    provenance: ProvenanceStep[]
    spanRefs?: string[]            // chunk / page anchors
  }
  scores: {
    quality: number
    freshness: number
    usage: number                  // optional reinforcement analog
  }
  policy: {
    piiClass: string
    retentionClass: string
    accessTier: string
  }
  schemaVersion: string            // node payload schema only
}
```

#### 5.2 Topical tags and regions

**Topical tags** associate a node with one or more **topic areas** and inform **region** assignment and retrieval filters. Tags are **query filters and ranking features**, not authorization controls (same rule as Mem tags).

Recommended families:

- `topic:*` — stable business topics.
- `product:*`, `policy:*`, `playbook:*` — organizational taxonomies.
- `region_hint:*` — optional operator overrides when automatic detection misclassifies.

**Region assignment** may combine: (a) detection graph outputs, (b) tag intersection with region definitions, (c) explicit curator rules in schema.

#### 5.3 KnowledgeEdge (inter-node links)

```text
KnowledgeEdge {
  id: string
  tenantId: string
  fromNodeId: string
  toNodeId: string
  edgeType: string
  weight?: number
  confidence?: number
  createdBy: "ingestion" | "workflow" | "system" | "human"
  ruleId?: string
  createdAt: timestamp
  validFrom?: timestamp
  validTo?: timestamp
}
```

**Non-topical links** connect nodes in different regions for **navigation** and **cross-domain grounding** (for example compliance topic linked to product FAQ). They are first-class edges with types declared in schema; traversal policies may treat them differently from intra-region topical edges (lower default weight, higher breadth cost).

---

### 6. Node types (ontology)

Node types are **extensible per tenant schema**; the platform maintains a **recommended baseline** aligned to architecture **B3** / **B4** and GraphRAG practice.

| Category | `nodeType` | Role |
|----------|------------|------|
| **Source / evidence** | `source_document`, `source_chunk` | Immutable-ish grounding units tied to ingestion version. |
| **Structured extraction** | `entity` | NER-minted real-world object references. |
| **Synthesis** | `summary` | Chunk- or document-level abstractive summary node. |
| **Factual** | `fact` | Atomic or near-atomic statements with confidence. |
| **Derived understanding** | `learnings` | Distillation of what the system (or agent) understood from source material; grounded in evidence; input to **regional digests** and agent guidance. |
| **Expert interpretive** | `insight` | Attributed expert interpretive guidance (author, role, review state); stronger provenance than `learnings`; input to **regional digests** and agent guidance. |
| **Operational** | `application` | How knowledge applies (playbooks, procedures, “when to use”). |
| **Epistemic meta** | `questions_answered` | Explicit Q→A coverage over parent scope. |
| **Gap / risk** | `knowledge_gap`, `unanswered_question` | Materialized gap analysis; feeds triggers. |
| **Abstraction** | `concept` | Ontological or glossary nodes linking terminology. |
| **Region aggregate** | `community_summary` | Summary of a **knowledge region** (parallel to GraphRAG community reports). |
| **Region aggregate** | `regional_learnings` | Region-scoped digest of **`learnings`** nodes in the region; condensed **guidance** for planners and agents (see note below). |
| **Region aggregate** | `regional_insights` | Region-scoped digest of **`insight`** nodes in the region; condensed **guidance** for planners and agents (see note below). |

**Region aggregate nodes** (`community_summary`, `regional_learnings`, `regional_insights`) are attached to a **`regionId`**, updated when membership or high-salience derived content changes, and used for **fast region routing** and **lightweight context** before deep retrieval.

**Note — digests and agent guidance:** **`learnings`** and **`insight`** (chunk- or document-scoped) are the **canonical sources** for materializing **`regional_learnings`** and **`regional_insights`**. Those regional nodes are **digests**: bounded, policy-filtered condensations intended to be **returned to agents as guidance** (for example in reasoning or decision chains), always with **provenance links** back to contributing `learnings` / `insight` nodes and ultimately to **source** evidence. They are not a substitute for full grounding when the query requires citations from raw sources.

---

### 7. Knowledge regions

#### 7.1 Region record

Regions are first-class (see also `B4-Organizational-Knowledge-Architecture-Design.md`):

```text
KnowledgeRegion {
  regionId: string
  tenantId: string
  knowledgeCollectionId: string
  label?: string                   // human-readable
  summaryNodeId?: string           // points to community_summary
  regionalLearningsNodeId?: string // points to regional_learnings digest (optional)
  regionalInsightsNodeId?: string  // points to regional_insights digest (optional)
  version: string                  // definition / detection run id
  memberRuleRef?: string           // declarative rule ptr (optional)
  stats: { nodeCount: number, lastDetectionAt: timestamp }
}
```

#### 7.2 Cross-region connectivity

A region may expose **non-topical** outbound edges to other regions’ nodes for **prerequisite**, **dependency**, or **see-also** navigation. Query planners apply **breadth** and **cross-region budgets** so these edges do not flatten the entire tenant graph into one query.

---

### 8. Knowledge workflows

Workflows own all **heavy** enrichment: NER, RE, derivations, region detection, summary refresh, gap mining, index updates, and suppression propagation. They **must** register with the **Workflow Manager** and execute on **system-tier** runtimes, consistent with Mem §4 norms.

#### 8.1 On knowledge add (document or chunk)

**Hot path (ingestion ack):**

1. Persist **`source_document`** / **`source_chunk`** nodes with provenance.
2. Enqueue **`knowledge.ingested`** (or equivalent) workflow event.
3. Return control without blocking on full graph enrichment.

**Async path:**

1. Run schema-bound **NER** and **RE**; mint **`entity`** nodes and typed edges.
2. Run **derivations** (summary, fact, learnings, insight, applications, questions answered, gaps / unanswered questions) per schema.
3. Write **`KnowledgeEdge`** (`derived_from`, `supports`, `contradicts`, …).
4. Update **embeddings** and **HNSW** partitions.
5. Run or schedule **community detection**; assign / update **`regionId`**; refresh **`community_summary`** and materialize or refresh **`regional_learnings`** and **`regional_insights`** from member **`learnings`** and **`insight`** nodes per schema.
6. Emit audit and lineage records for each new node and edge batch.

#### 8.2 On update or supersession

When a source document version changes:

- Mark outdated nodes **`superseded_by`** edges or policy flags per tenant mode.
- Re-run affected derivations **incrementally** where possible (dependency graph keyed by `source.refId` + version).
- Bump **embedding** and **region aggregate** projections (`community_summary`, **`regional_learnings`**, **`regional_insights`**) if material content drift exceeds thresholds.

#### 8.3 On delete or legal hold

- Apply **tombstone** or **hard delete** per retention class.
- Remove or refresh index entries; **cascade** rules defined in schema (for example delete derived nodes unless pinned by **expert or curator** review).

#### 8.4 Schema sweeps

On **`KnowledgeGraphSchema`** version change:

- Enqueue **resumable sweep** jobs (checkpointed) to re-derive, re-tag, re-embed, or re-detect regions.
- Support **dry-run** with counts per impact class.
- Avoid silent semantic drift: old projections remain addressable until migration completes or explicit cutover flag is set.

---

### 9. Retrieval semantics

Retrieval is **hybrid** by architectural requirement (platform architecture **B3.4** / **B4.2**): **bounded top-n** from the configured **knowledge index** plus **graph activation** constrained by **depth** (trigger and traversal propagation) and **breadth** (hop distance / fan-out between included nodes).

#### 9.1 Classification → profile resolution

Before seeding and graph activation, the retrieval runtime **must** resolve an **effective activation profile** (caps, depth/breadth, enabled trigger families, optional region and `nodeType` allowlists) from the **incoming query** plus caller context. This stage is **dynamic contextual activation** at the **planner** layer: different query **classifications** activate different **sections** of the knowledge surface—collections, regions, node-type slices, and trigger packs—according to **`KnowledgeGraphSchema`** and tenant policy.

**Inputs** (non-exhaustive):

- Natural-language **`q`** (and optional embedding computed for classification only).
- Structured **`context`** map (for example `issue_type`, `product_family`, `customer_tier`, `geo_market`, `channel`, `risk_class`, `language`).
- **`agentId`**, **`role`**, and resolved **authorization** scope (permitted collections and regions).

**Classification** produces a bounded label set, for example:

- **Intent / task** — `how_to`, `troubleshoot`, `compare`, `policy_check`, `escalation`, …
- **Domain / product** — tenant-defined taxonomy ids.
- **Risk or sensitivity tier** — drives stricter caps or different allowed `nodeType`s.

Implementations may use **rules**, **classifier models**, or **hybrid** stacks; the design contract is **behavioral**: classification output is **schema-consumed**, not opaque prompt text.

**Profile resolution** merges layers in **fixed precedence** (later layers override earlier where keys conflict; exact merge rules are versioned in schema):

1. **Tenant default** activation profile (`KnowledgeGraphSchema.activationProfiles.default`).
2. **Role override** — profile keyed by `role` (for example `sales`, `support`).
3. **Classification override** — profile or **delta** keyed by classification labels (for example `intent:troubleshoot` + `domain:billing` → deeper `triggerDepth`, narrower `nodeTypes`, expanded `nearestRegions`).
4. **Explicit caller hints** — request-level knobs (where policy allows), for example `hybridTopN`, `activation.depth`, or `filters.regionIds`, capped by platform ceilings.

**Effective profile** materializes concrete planner controls, including:

- **`hybridTopN`**, **`maxGraphNodes`**, **`triggerDepth`**, **`minHopDistance`**, **`maxHopDistance`**, **`nearestRegions`**.
- **Optional allowlists** — `regionIds`, `nodeTypes`, `edgeTypes` eligible for this query class (empty = no extra restriction beyond authZ).
- **Trigger pack binding** — which **`KnowledgeTrigger`** rule groups are enabled for this classification.

**Determinism and audit**: the same **`q`**, **`context`**, role, schema version, and policy snapshot **must** yield the same **effective profile** and the same **activation plan shape** modulo intentional randomness (for example A/B tests must be recorded as experiment ids). **`KnowledgeQueryTrace`** **must** record at minimum:

- **`queryClassification`** — labels + confidences (or rule ids fired).
- **`resolvedProfileId`** — id of the merged effective profile artifact.
- **`profileMergeChain`** — ordered list of contributing profile layers and schema version.

This stage runs **after** authorization (so classification never widens scope) and **before** index seeding (so seeds and subsequent traversals use the resolved caps and filters).

#### 9.2 Planner phases

1. **Authorize** — resolve permitted `knowledgeCollectionId`s and region ids for caller.
2. **Classify and resolve profile** — produce **`queryClassification`** and **effective activation profile** per §9.1.
3. **Seed** — ANN / lexical / structured filters → ordered **candidate node ids** (top-n), respecting profile allowlists and caps.
4. **Region context** — optionally load **`community_summary`** and, when schema enables it, **`regional_learnings`** / **`regional_insights`** digest nodes for seeds’ regions to bias expansion and inject bounded **guidance** (always subject to caps and provenance policy).
5. **Activate** — compile and apply **KnowledgeActivationPlan** from the effective profile: traverse `KnowledgeEdge`s, fire **triggers**, include **gap-driven** dynamic sub-queries until caps.
6. **Merge and rank** — fuse index scores with graph features (centrality in region, edge weights, freshness, type priors).
7. **Project for grounding** — assemble attributed snippets; for each derived hit, include **pointers to raw/source** nodes as required by explainability policy.
8. **Trace** — persist **`KnowledgeQueryPlan`** + **`KnowledgeQueryTrace`** (classification, profile resolution, seeds, expanded ids, triggers fired, suppressed counts).

```text
Query Q + context
  |
  +--> Authorize --> Classify --> Resolve profile
  |
  +--> Index: top-n seeds (global and/or region-scoped HNSW; profile-filtered)
  |
  +--> Graph: DFS/BFS within region (configurable) + cross-region via nearest-K + bridges
  |
  +--> Triggers: gap / context / dynamic queries (budgeted)
  |
  +--> Policy filter --> Ranked grounding bundle (nodes + source spans)
```

#### 9.3 Required query capabilities

The retrieval API (logical contract) **must** support:

| Capability | Specification |
|------------|----------------|
| **Nearest in region** | Given `nodeId` and `regionId`, return top **M** nearest neighbors **by embedding** within the **same** region, excluding suppressed nodes. |
| **List region members** | Enumerate nodes in `regionId` with pagination and optional `nodeType` filter. |
| **Nearest across K regions** | Given `nodeId`, find the **K** **nearest other regions** (by region embedding, summary embedding, or inter-region edge graph distance—**tenant-configured**), then return nearest neighbors to the anchor within each such region, subject to per-region caps. **K** defaults to **2** but is schema-overridable (see user requirement “next 2 configured nearest communities”). |
| **Type-filtered search** | Query “all **summary** nodes” or “all **fact** nodes” (and other types) across allowed scope; results return **matching nodes** plus **linked raw/source** nodes for citation. |
| **Hybrid retrieval** | Always combine **top-n** index slice with **graph activation** where mode = `hybrid` or `graph_enhanced`; caps from **effective** activation profile (§9.1). |

#### 9.4 Depth and breadth parameters

- **Depth** — maximum **trigger propagation** steps (including dynamic query result injection rounds) and/or maximum **traversal** edge hops from any seed, per profile.
- **Breadth** — min/max **graph distance** between nodes that may appear together in a bundle, and/or max fan-out per hop, to prevent context flooding.

Defaults are tenant-tuned; **hard ceilings** exist at platform level to protect SLOs.

#### 9.5 Example logical queries (illustrative)

```text
knowledge.query({
  tenantId, agentId, role: "support",
  mode: "hybrid",
  q: "How do I reset MFA for enterprise SSO?",
  hybridTopN: 20,
  activation: { depth: 3, minHop: 0, maxHop: 4, nearestRegions: 2 },
  filters: { topicalTags: ["topic:security"], nodeTypes: ["fact", "summary"] }
})
```

```text
knowledge.neighborsInRegion({ nodeId, regionId, metric: "cosine", limit: 12 })
```

```text
knowledge.neighborsInNearestRegions({
  nodeId,
  regionCount: 2,
  perRegionLimit: 8,
  crossRegionEdgeTypes: ["see_also", "cross_region_dependency"]
})
```

```text
knowledge.nodesByType({
  nodeTypes: ["summary"],
  includeSources: true,
  collectionId: "playbooks-2025"
})
```

---

### 10. Knowledge activations — regional and cross-region

#### 10.1 Knowledge triggers (contextual activation)

**Knowledge triggers** are **query-time** rules declared in schema. For an incoming query (and optional structured **context** map: product, geography, customer tier, ticket category, …), triggers may:

- **Activate** additional **regions** not present in the initial seed set.
- **Run dynamic queries** (for example “find **`knowledge_gap`** nodes adjacent to high-scoring facts”).
- **Boost** edge types or node types within a window of hops.

Triggers are **budgeted**: maximum **rounds**, maximum **dynamic queries**, and maximum **extra nodes** per round.

#### 10.2 Regional activations

**Regional activation** confines expansion to nodes sharing a **`regionId`** with at least one seed, using intra-region edges first. DFS is a supported strategy when the tenant wants **deep coherent context** within one topic area (for example deep technical troubleshooting within one product region).

#### 10.3 Cross-region activations

**Cross-region activation** opens additional regions via:

1. **`nearestRegions`** — similarity of region summaries or centroid embeddings.
2. **Non-topical bridges** — explicit `see_also` / dependency edges.
3. **Triggers** — context keys that map to region ids (for example `context.issue_type = "billing"` activates `region:finance`).

Cross-region steps consume a separate **budget** from intra-region hops to protect latency.

#### 10.4 Gap-driven activation

When high-confidence **answer** nodes co-occur with **`knowledge_gap`** or **`unanswered_question`** neighbors (within `depth` of seeds), schema may require the planner to **fetch bridging facts** from designated “reference” regions or run a **targeted secondary retrieval** (still attributed). This realizes **“addressing gaps in knowledge in the current node”** without uncontrolled prompt expansion.

---

### 11. Explainability and artifacts

Every knowledge query returns (or logs, depending on sensitivity mode):

- **`planId`**, schema version, **`resolvedProfileId`** (effective activation profile after §9.1 merge).
- **`queryClassification`** and **`profileMergeChain`** (§9.1).
- **Seed ids**, **expanded ids**, **trigger ids fired**, **dynamic query ids**.
- **Suppression** counts and reasons (no unsafe leakage in default mode).
- **Provenance chain** from any derived node to **source_chunk** / **source_document**.

Artifacts align with `KnowledgeQueryPlan` in `B4-Organizational-Knowledge-Architecture-Design.md`.

---

### 12. Tenant management and governance

Tenant configuration controls:

- Enabled **node types** and **derivation** packs.
- **NER/RE** models and thresholds; human review queues.
- **Region detection** frequency and minimum size.
- **Hybrid** caps, **HNSW** parameters (ef, M), and degraded-read behavior when indexes lag ingestion.
- **Promotion** from Mem to Knowledge (approval modes, audit).

**Knowledge agents** propose mutations; production writes follow **auto vs approval** tenant mode with immutable audit, per architecture **B4.3**.

---

### 13. Performance and SLO classes

Targets are **architecture-level** (validate per deployment with load tests and production SLO dashboards). Unless noted, envelopes are **p95 end-to-end** latency for the retrieval plane (embedding provider time for query vectors is measured separately and **must** be budgeted in hybrid and classified paths).

| Operation class | Target envelope (p95) | Index / runtime requirements | Notes |
|-----------------|----------------------|------------------------------|-------|
| **Top-n knowledge index query** (no query classification) | **10 ms** typical; **≤ 50 ms** for large tenant corpora | **HNSW** (or equivalent ANN) over chunk/node embeddings; **tenant-isolated** partitions; bounded `ef` / `M` per schema | Pure ANN + authZ filter + result hydration. Does **not** include §9.1 classification, trigger evaluation, or graph activation. |
| **Top-n with classification** (§9.1 profile resolution) | **300–500 ms** | Same HNSW index as above plus lightweight classifier (rules and/or low-latency LLM) | Classification runs **after** authZ and **before** seeding; traces record `queryClassification` and `resolvedProfileId`. Budget includes query embedding when required by the classifier path. |
| **Region aggregate consult** (`community_summary`, **`regional_learnings`**, **`regional_insights`**) | **≤ 50 ms** | Redis (or equivalent) node fetch with optional in-process / edge cache of digest payloads | Enables cheap routing and bounded digest-style guidance before deep retrieval. Cold reads **may** exceed 50 ms; product surfaces **degraded-read** when aggregates are stale. |
| **Hybrid retrieval** (top-n + bounded activation + classification profiles) | **300–500 ms** at default **depth 3** (`triggerDepth` ≤ 3, typical `hybridTopN` ≤ 24, `nearestRegions` ≤ 3) | HNSW seeds + bounded BFS on Redis graph + optional nearest-region expansion per §9.3 | **Sub-second to low multi-second** when activation bounds are raised (for example `triggerDepth` 4–6, `maxGraphNodes` > 100, multiple trigger rounds, or large `nearestRegions`). Platform **hard ceilings** on depth, fan-out, and trigger rounds **must** protect worst-case latency. |
| **Full community detection / schema sweep** | Async **minutes–hours** | Batch workflow; checkpointed | Unchanged from prior spec: not on synchronous ingest or query hot paths unless tenant opts into inline mode with explicit SLO trade-offs (§2.3). |

**Measurement and enforcement:**

- SLO dashboards **must** break out: index-only, classified top-n, region consult, and full hybrid paths.
- Implementations **must not** substitute unbounded `findMany` + in-memory cosine over a capped row window for the **top-n index** path once HNSW is enabled; ANN **must** query the full authorized corpus partition.
- When async enrichment or index build lags ingestion, responses **must** surface **degraded-read** semantics (for example “partial graph freshness”) rather than silently omitting mandatory provenance.

---

### 14. Security, privacy, and compliance hooks

Mandatory hooks mirror Mem §6 at knowledge boundaries:

- **AuthZ at query** on every node and region.
- **PII / retention classes** on nodes; suppression workflow compatibility.
- **Regional residency** flags where applicable (distinct from “knowledge region” — use `geo_policy` naming in implementation to avoid confusion).
- **Export / delete** by tenant and, where required, by data subject, with audit.

---

### 15. Open questions and extensions

- Optimal defaults for **K nearest regions** metric (summary embedding vs centroid vs graph distance).
- Standard **predicate** catalog for RE across verticals (health, finance, developer tools).
- **Human-in-the-loop** UX for low-confidence extractions at scale.
- **Multimodal** knowledge nodes (diagrams, call recordings) — v2 alignment with memory multimodal direction.

---

### 16. Acceptance criteria (design-level)

- Schema version changes **do not** require rewriting every `KnowledgeNode` payload; sweeps reproject derivations and indexes.
- **NER/RE** behavior is fully declared in **KnowledgeGraphSchema**, not hard-coded per connector.
- Hybrid retrieval always supports **top-n + activation** with explicit **depth** and **breadth** limits and persisted **trace** artifacts.
- **Classification → profile resolution** (§9.1) runs after authorization and before seeding; traces record **`queryClassification`**, **`resolvedProfileId`**, and **`profileMergeChain`**.
- Queries support: **neighbors in region**, **region membership listing**, **neighbors across K nearest regions**, **type-filtered search with sources**.
- **Regions** are operable as GraphRAG-style **communities** with **`community_summary`**, **`regional_learnings`**, and **`regional_insights`** nodes (digests for guidance, sourced from **`learnings`** and **`insight`**) and optional **non-topical** cross-region links.
- **Knowledge triggers** can activate additional regions and **gap-driven** expansions within configured budgets.

---

### 17. Related documents

| Document | Relationship |
|----------|----------------|
| `Askable-Knowledge-Graph-Implementation-Status.md` | Living implementation status matrix (section, scope, status) against this spec. |
| `Askable-Gentic-AI-Platform-Architecture-Spec.md` | Platform normative: **B3**, **B4**, hybrid retrieval requirement. |
| `Askable-Agent-Mem-Design-Specification.md` | Parallel graph + schema + activation patterns for **MemGraph**. |
| `Askable-Agent-Mem-Phase-3-Graph-Schema-Design.md` | Schema-first precedent for memory; knowledge follows same separation. |
| `B4-Organizational-Knowledge-Architecture-Design.md` | High-level B4 design; this spec deepens node types, regions, triggers, and queries. |
| `B3-Agent-Memory-Architecture-Design.md` | KnowledgeNode lineage and promotion interfaces. |
