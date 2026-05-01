# B8 Knowledge and Ingestion Architecture — Detailed Design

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
