# B8 Knowledge and Ingestion Architecture — Detailed Design

**Normative design (sources, ETL, loaders, chunking, privacy, KaaS):** [`Askable-Knowledge-Ingestion-Design-Specification.md`](./Askable-Knowledge-Ingestion-Design-Specification.md). This B8 document remains the **architecture bridge** (dependencies, phase plan, cross-part alignment).

## A) Introduction and scope

This design document specifies implementation-level architecture for **Part B8**: preparing, ingesting, transforming, and serving enterprise data as AI-ready knowledge assets for agentic runtime consumption.

### Scope

In scope:

- source onboarding and preparation contracts;
- change data capture pathways and replay boundaries;
- extraction into canonical agentic data models;
- loading/chunking/indexing stages and graph-link derivation;
- privacy-preserving transformation controls;
- Knowledge as a Service serving contracts.

Out of scope:

- query-time activation semantics for knowledge retrieval (`B4`);
- runtime orchestration behavior (`B5`, `B6`, `B7`);
- multimodal interaction channel behavior (`B9`).

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B4` Organizational knowledge architecture | Internal | Region/link semantics and graph grounding contracts |
| `Part B6` Workflow orchestration runtime architecture | Internal | Scheduling and orchestration of ingestion/refresh workflows |
| `Part B7` Agent execution runtime architecture | Internal | Control/data-plane boundaries and runtime guardrails |
| `Part C` Security/Compliance/Responsible AI | Cross-cutting | Privacy, retention, evidence, and policy obligations |

## C) Core design

### C1. Source preparation as a contract boundary

All sources are normalized into a canonical envelope carrying tenant identity, provenance, temporal metadata, and sensitivity classification before extraction.

### C2. CDC + batch dual-path freshness model

The pipeline supports both CDC and batch ingestion with shared checkpointing and replay semantics, so freshness and backfill do not diverge semantically.

### C3. Canonical extraction and chunk graph readiness

Extraction creates uniform content units and metadata, then chunk/node processors produce indexable and linkable artifacts for both retrieval and graph construction.

### C4. Privacy-preserving transformation lanes

Masking and de-identification run as explicit pipeline stages with auditable policy references; non-compliant artifacts are quarantined before serving.

### C5. Knowledge as a Service publication boundary

Serving publishes versioned corpora with freshness signals, provenance guarantees, and tenant-scoped access control contracts.

## D) Design specifications

### D1. Canonical record envelope (logical)

| Field | Notes |
|-------|-------|
| `tenantId` | Isolation scope |
| `sourceId` / `sourceType` | Source lineage |
| `recordId` | Stable source record identifier |
| `eventTime` / `ingestTime` | Temporal semantics |
| `sensitivityClass` | Privacy policy input |
| `contentRef` | Payload or pointer |
| `policySnapshotRef` | Enforcement context |

### D2. Pipeline stages

1. Source preparation and contract validation  
2. CDC/batch ingestion and checkpointing  
3. Agentic extraction into canonical format  
4. Loading/chunking/indexing and graph link derivation  
5. Privacy-preserving transformation and policy checks  
6. Publish to Knowledge as a Service

### D3. Retrieval-oriented publication outputs

- chunk index artifacts;
- graph node/edge update artifacts;
- provenance manifests;
- freshness and version metadata.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Canonical ingest envelope, batch loaders, basic chunking/indexing, PII masking baseline | Tenant-safe ingestion with provenance completeness |
| **Phase 2** | CDC engine, reranking profiles, time-weighted retrieval metadata, graph-link transformers | Low-latency freshness with deterministic replay |
| **Phase 3** | Advanced self-querying retrieval prep, adaptive quality gates, stronger de-ID controls | Knowledge publication remains fresh, explainable, and policy-compliant at scale |

---

## Design notes and deferred decisions

- Source-specific CDC ordering guarantees vary and require connector-level capability mapping.
- Reranking profile governance per tenant/domain needs product policy alignment.
- Re-identification controls for masked data depend on compliance classifications by region.

### 7. Knowledge ingestion

This section defines how **source material** enters the **organizational knowledge graph** and how that contract aligns with platform architecture **B8** (knowledge and ingestion) and **B4.3** (Knowledge as a Service). Detailed connector mechanics and engine choices remain in `B8-Knowledge-and-Ingestion-Architecture-Design.md` where referenced from the platform spec; **this document** binds ingestion outputs to **KnowledgeNode** / **KnowledgeEdge** lifecycle, **provenance**, **privacy transforms**, and **downstream graph workflows**.

Normative boundary: ingestion **produces** evidence-grade **`source_document`** / **`source_chunk`** artifacts and enqueue signals for **§9 Knowledge workflows**; it does **not** redefine query-time activation (**§11**) or hybrid retrieval semantics (**§10**).

#### 7.1 Sources

The ingestion perimeter **must** be designed to support heterogeneous **knowledge sources** with explicit **`tenantId`** (and collection) propagation on every path:

| Source class | Description | Phase 1 |
|--------------|-------------|---------|
| **File uploads** | Direct binary or document upload into tenant-controlled storage. | **Supported** |
| **Website / URL** | Crawl or fetch configured URLs (robots-aware, incremental refresh per tenant policy). | **Supported** |
| **File services** | OAuth-backed connectors (for example Google Drive, Box, SharePoint) with sync jobs. | **Not required in Phase 1** (design must allow) |
| **Operational / analytical data** | SQL warehouses, application DBs, SaaS APIs, and other integration surfaces returning tabular or document-like payloads. | **Not required in Phase 1** (design must allow) |

**Sync and freshness models** (full design; Phase 1 uses a subset):

- **Scheduled cadence** — periodic full or incremental sync windows.
- **Push / notify** — source or middleware notifies the platform when data changes (webhook, event bus, queue).
- **Change Data Capture (CDC)** — ordered, replayable **diff streams** (offsets, checkpoints) so the graph can apply **minimal mutations** without full corpus reloads.

**Phase 1 scope (normative minimum):** only **file uploads** and **website / URL** ingestion are required to ship. Connectors, SQL, and CDC-driven diff ingestion **must** remain **extension points** in schema and workflow contracts so later phases plug in without rewriting the graph model.

#### 7.2 Agentic AI-ready data pipeline (Extract, Transform, Load)

The pipeline follows the **agentic AI-ready** pattern described in architecture **B8** (preparation → extraction → loading / chunking / indexing → privacy → publish). Stages **must** be **tenant-scoped**, **auditable**, and **replayable** where failures occur.

```text
Sources → Prepare (metadata, contracts) → Extract → Transform (privacy / DE-Id) → Load (chunk, embed, graph) → Knowledge workflows → Indexes + graph store
```

##### 7.2.1 Change Data Capture semantics

The platform **must** support **CDC semantics** for sources that emit changelogs: ordered events, idempotent application, checkpointed offsets, and deterministic replay for recovery.

**Phase 1:** CDC is **not** required to be wired to external databases; ingestion may use **simple upload** and **URL crawl refresh** semantics. Phase 1 implementations **should** still emit internal **version** / **supersession** events on re-ingest so downstream graph logic matches future CDC behavior.

##### 7.2.2 Extract phase

The extract phase **must** use **document classifiers** and **loaders** configured **per document type** (and per tenant policy) to produce a **canonical extraction envelope**: body text, structured slots where applicable, MIME or logical type, timestamps, and **provenance** pointers.

- **Low-latency classification** routes each object to the correct loader family to improve downstream accuracy.
- **Supported logical extraction targets** include at minimum **plain text**, **Markdown**, **JSON**, and **XML** representations; **multiple parallel extraction formats** **may** be retained (for example Markdown for humans + JSON for machine fields) when schema requires it, with explicit **which-format-is-authoritative-for-graph** rules.

##### 7.2.3 Transform phase (privacy and identifier handling)

Before chunking and embedding, the transform phase **must** apply **configurable** privacy and identifier policies:

1. **PII masking** — detect and mask or tokenize sensitive classes per tenant **masking rules** (pattern packs, allowlists, role-based reveal are policy concerns; the design requires **rules to be versioned** and **evaluation to be logged**).
2. **DE-Identify (DE-Id)** — configured **sensitive identifiers** (customer ids, account numbers, employee ids, etc.) are replaced with **stable or ephemeral transformed representations** per **ID specification**: either **stored mapping tables** (tightly access-controlled) or **heuristic / one-way transforms** where mapping is forbidden.
3. **Re-Identify (Re-Id)** — runs only at **authorized query resolution** time (or in privileged workflows), reversing DE-Id transforms **where policy allows**, with **full audit** of who/when/why. Re-Id **must not** write raw values back into **widely replicated** graph payloads unless explicitly permitted by tenant mode.

Masking and DE-Id rule packs **must** be independently versioned from **`KnowledgeGraphSchema`** so compliance updates can roll without rewriting ontology.

##### 7.2.4 Load phase

The load phase **must**:

1. **Chunk** normalized content per **§7.3** strategy and tenant configuration.
2. **Generate embeddings** (for example `gemini-embedding-2` per platform defaults) and attach **`embeddingRef`** (or equivalent) to index projections.
3. **Persist graph primitives** — mint or update **`source_document`** / **`source_chunk`** **KnowledgeNode** records, write **`KnowledgeEdge`** lineage, and **enqueue** **`knowledge.ingested`** (or equivalent) so **§9 Knowledge workflows** run NER, RE, derivations, region detection, and index refresh.

#### 7.3 Chunking — layer, configuration, and strategy

Chunking is a **first-class configurable layer**, not a fixed splitter:

- **Strategy** — by token count, by structure (headings, HTML blocks, PDF pages), or hybrid; overlap and max-chunk size **must** be tenant-tunable within platform ceilings.
- **Linkage** — parent document → child chunk edges (or equivalent) **must** be preserved for citation and re-embed on partial updates.
- **Idempotency** — re-chunking the same source version **must** produce addressable chunk identities or explicit supersession so retrieval traces remain explainable.

#### 7.4 Node processor

**Node processors** are workflow-bound components that operate on typed artifacts after load:

- **By `nodeType`** — different processors for `source_chunk`, `fact`, `learnings`, etc., declared in **`KnowledgeGraphSchema`** derivation rules.
- **Workflow processors** — system-tier workers registered with the **Workflow Manager** (aligned with **§9**); hot path only enqueues.
- **Tag rules** — deterministic tag assignment (for example `topic:*`, `sensitivity:*`) from extraction metadata and classifiers; tags feed regions and retrieval filters but **must not** replace AuthZ.

#### 7.5 Privacy-preserving pipeline (cross-cutting)

Privacy stages are **mandatory** in the transform lane and **must** mirror architecture **B8.7**:

- **Default posture** — mask or tokenize PII before content hits retrieval indexes unless a **policy gate** explicitly allows raw projection for a narrow role or workflow.
- **DE-Id / Re-Id** — as in **§7.2.3**; Re-Id is **query-time or privileged-workflow-time** only, never silent mutation of public graph stores.
- **Evidence** — every masked or transformed span **must** retain enough **opaque reference** (for example token id + rule version) for audit replay without exposing raw data to unauthorized readers.

#### 7.6 Retrieval (ingestion alignment)

Ingestion and load **feed** retrieval defined in **§10**: hybrid **top-n** from the configured index plus graph activation. Ingestion **must** guarantee:

- every retrievable unit can trace to **`source`** provenance;
- embedding and chunk records remain **consistent** with graph nodes after re-ingest or CDC replay;
- **degraded-read** signaling when indexes lag ingestion beyond tenant SLO (**§14**).

#### 7.7 Knowledge as a Service (ingestion surface)

**Knowledge as a Service** (architecture **B4.3** / **B8.8**) is the **control-plane and publish boundary** for:

- registering **sources** and **collections**;
- attaching **sync cadence**, **webhook endpoints**, or **CDC subscriptions** (future);
- versioning **corpora** and surfacing **freshness** indicators to agents;
- governing **approval modes** (auto vs human approval) for connector-proposed graph mutations.

Ingestion pipelines **must** publish through this boundary so agents never read raw connector credentials or unscoped blobs from interactive paths.

---