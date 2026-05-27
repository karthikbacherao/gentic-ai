# Askable Knowledge Ingestion — Design Specification

| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | May 13, 2026 |
| **Status** | Draft |
| **Audience** | Architects, principal engineers, data platform engineers, ML/retrieval engineers, security and compliance reviewers |
| **Aligns to** | [`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md) (Part **B4**, **B8**); [`Askable-Knowledge-Graph-Design-Specification.md`](./Askable-Knowledge-Graph-Design-Specification.md); [`B8-Knowledge-and-Ingestion-Architecture-Design.md`](./B8-Knowledge-and-Ingestion-Architecture-Design.md) |

#### KI1. Knowledge Ingestion design doc

This subsection titles the canonical **knowledge ingestion and agentic AI-ready data pipeline** specification for Askable by Gentic. Headings below are the normative design contract for implementation, testing, and operational review unless superseded by an explicit ADR. Ingestion runtime behavior must be traceable to sections here or to follow-on ADRs.

The pipeline is **model- and vendor-neutral** at the architecture layer: interfaces refer to abstract **language models**, **embedding models**, **file understanding APIs**, and **vector indexes**. **Phase 1** pins default implementations to **Google Gemini** (including **Gemini Files API** for document understanding and **`gemini-embedding-2`** or successor for embeddings per platform policy). Swapping providers must not change tenancy, provenance, privacy staging, or graph handoff contracts.

---

### 1. Introduction and scope

#### 1.1 Purpose

This design specifies how **tenant-scoped organizational knowledge** enters the platform from **heterogeneous sources**, passes through an **Extract → Transform → Load (ETL)** pipeline that is **agentic AI-ready** (structured, auditable, replayable, graph- and vector-addressable), and is **published** as **Knowledge as a Service** for grounded retrieval. It complements **B4** (organizational knowledge and query-time behavior) and **B8** (platform ingestion posture) with **implementation-level contracts** for sources, loaders, chunking, node processing, and privacy transforms.

#### 1.2 Relationship to adjacent specifications

| Concern | Owned in |
|---------|----------|
| **Knowledge graph** topology, `KnowledgeNode` / `KnowledgeEdge`, regions, hybrid retrieval, query traces | [`Askable-Knowledge-Graph-Design-Specification.md`](./Askable-Knowledge-Graph-Design-Specification.md) |
| **Platform-level** B8 summary and cross-part dependencies | [`B8-Knowledge-and-Ingestion-Architecture-Design.md`](./B8-Knowledge-and-Ingestion-Architecture-Design.md) |
| **Ingestion** source contracts, ETL stages, loaders, chunking, privacy, publication | **This document** |

**Handoff contract:** Ingestion **produces** canonical **`IngestArtifact`** records (logical envelope), **`source_document`** / **`source_chunk`**-class projections compatible with the knowledge graph spec, **embedding** references, and **durable workflow signals** for post-load **node processors**. It **does not** redefine query-time **activation**, **authorization at query time**, or **hybrid graph retrieval** semantics (B4 / knowledge graph spec).

#### 1.3 Terminology

| Term | Meaning |
|------|---------|
| **Source** | A configured origin of data (upload, URL, connector, database, API). |
| **Sync mode** | How freshness is driven: **cadence**, **push/notify**, or **CDC diff stream**. |
| **Canonical extraction envelope** | Normalized output of **Extract**: typed body, optional structured slots, provenance, sensitivity hints. |
| **Quick-extract** | Phase 1 path: provider file API returns text/markdown-like content without running a local format-specific parser. |
| **DE-Id / Re-Id** | **De-identification** at ingest/transform time; **re-identification** only in authorized query or privileged workflow contexts. |
| **Node processor** | Async workflow-bound logic operating on graph-addressable units after **Load**. |

#### 1.4 In scope

- Source onboarding contracts, sync semantics, and **CDC-ready** event shapes (including Phase 1 reductions).
- **Extract**, **Transform**, **Load** stage boundaries, idempotency, and checkpointing.
- **Document classification** and **loader plugin** architecture; **multimodal** extensibility.
- **Chunking** as a configurable strategy layer (including **late chunking** and **LLM-based chunking** as options).
- **Node processors**: type-specific workflows, processors, **tag rules**.
- **Privacy-preserving** pipeline: **PII masking**, **DE-Id**, **Re-Id** at query resolution.
- **Knowledge as a Service** publication: corpora versioning, freshness signals, tenant-scoped access to published artifacts.

#### 1.5 Out of scope

- Concrete connector SKUs for third-party SaaS (names are illustrative).
- Exact prompt templates for LLM-based chunking or classifiers.
- Legal interpretation of regulated data classes (policy packs express constraints).

#### 1.6 Phase 1 normative subset

| Area | Phase 1 |
|------|---------|
| **Sources** | **File uploads** and **website / URL** fetch or crawl only. |
| **CDC** | **Not** wired to external DB CDC; internal **version** / **supersession** events on re-ingest **should** match future CDC semantics. |
| **Extract** | **Quick-extract** via **Gemini Files API** (or equivalent single-call file understanding) as default for supported uploads and fetched web documents. |
| **Loaders** | **No** requirement to ship full per-format native parsers; **loader interfaces** and registry **must** exist for extension. |
| **Embeddings** | Default **Gemini** embedding model per platform standard. |

---

### 2. Component overview (reference diagram)

The following figure summarizes the **logical components** that must appear in implementations: sources through preparation, **ETL**, privacy, indexing, graph projection, node workflows, and **Knowledge as a Service** publication. Physical mapping to pods (super / system / worker) follows **B7**.

![Agentic AI-ready data pipeline from sources through processing to knowledge-as-a-service](../assets/Askable-LLM-Ready-Data-Pipeline-5c781e3b-c734-4639-b1bf-7e2bd948505a.png)

*Figure: Agentic AI-ready pipeline — sources, preparation, extract/transform/load, privacy, indexes, knowledge graph projection, node workflows, and Knowledge as a Service.*

ASCII equivalent (logical data flow):

```text
                    ┌─────────────────────────────────────────────────────────────┐
                    │                    SOURCE PLANE                              │
  File uploads ────►│  Connectors (Drive, Box, …)   SQL / APIs   Webhooks / CDC    │
  Website URLs ────►│         (extensible; Phase 1: uploads + URLs only)            │
                    └───────────────────────────┬─────────────────────────────────┘
                                                │
                                                ▼
                    ┌─────────────────────────────────────────────────────────────┐
                    │              PREPARE + INGEST ORCHESTRATION                  │
                    │  validate envelope · tenant/collection · checkpoint · replay   │
                    └───────────────────────────┬─────────────────────────────────┘
                                                │
        ┌───────────────────────────────────────┼───────────────────────────────────────┐
        │                                       ▼                                       │
        │                    ┌─────────────────────────────────────┐                   │
        │                    │            EXTRACT                   │                   │
        │                    │  classify · route · loader /       │                   │
        │                    │  quick-extract (Phase 1 default)   │                   │
        │                    └──────────────────┬──────────────────┘                   │
        │                                       ▼                                       │
        │                    ┌─────────────────────────────────────┐                   │
        │                    │           TRANSFORM                 │                   │
        │                    │  PII mask · DE-Id rules · quarantine│                   │
        │                    └──────────────────┬──────────────────┘                   │
        │                                       ▼                                       │
        │                    ┌─────────────────────────────────────┐                   │
        │                    │             LOAD                    │                   │
        │                    │  chunk · embed · write chunks/docs  │                   │
        │                    │  emit graph deltas + workflow jobs  │                   │
        │                    └──────────────────┬──────────────────┘                   │
        │                                       │                                       │
        │         ┌───────────────────────────────┼───────────────────────────────┐     │
        │         ▼                               ▼                               ▼     │
        │   Vector index                    Graph store /                NODE PROCESSORS │
        │   (per tenant)                    KnowledgeNode/Edge            (async, typed) │
        └───────────────────────────────────────────────────────────────────────────────┘
                                                │
                                                ▼
                    ┌─────────────────────────────────────────────────────────────┐
                    │              KNOWLEDGE AS A SERVICE (KaaS)                   │
                    │  corpora versions · freshness · AuthZ on publish surface       │
                    └─────────────────────────────────────────────────────────────┘
```

---

### 3. Source plane

#### 3.1 Source classes and sync models

All sources normalize into a **`SourceBinding`** (logical): identity, credentials reference (vault), **sync mode**, **cursor/checkpoint** store, and **tenantId** / **`knowledgeCollectionId`**.

| Source class | Description | Sync models | Phase 1 |
|--------------|-------------|-------------|---------|
| **Managed file upload** | Binary or document uploaded into tenant storage. | On upload (event); optional re-upload replaces version. | **Required** |
| **Website / URL** | Configured HTTP(S) origins; robots-aware crawl or single-URL fetch per policy. | Cadence + manual refresh; future: ETag / Last-Modified. | **Required** |
| **File services** | OAuth connectors (e.g. Google Drive, Box, SharePoint). | Cadence + **push notify** from provider where available. | **Not required** (design **must** allow) |
| **Tabular / operational data** | SQL warehouses, application DBs, analytics exports. | Cadence + **CDC** diff streams. | **Not required** (design **must** allow) |
| **Application APIs** | REST/GraphQL/evented SaaS integrations. | Webhook + cadence fallback. | **Not required** (design **must** allow) |

#### 3.2 Change Data Capture (CDC) and diff streams

**Architectural requirement:** The ingestion control plane **must** support **CDC semantics** for sources that can emit ordered, replayable change logs:

- **Monotonic offsets** (or equivalent) per source partition.
- **Idempotent** application: the same event applied twice does not corrupt graph state.
- **Checkpointed** consumers; **replay** after failure without duplicating served facts (or with explicit supersession).
- **Diff payloads** that reference prior record identity (`recordId`, `contentHash`, `version`) so **Load** can issue **minimal** graph/vector updates.

**Phase 1:** External CDC connectors are **out of scope**. Implementations **should** still emit **internal** `ingest.version` / `supersedes` metadata on **re-ingest** of the same logical document so downstream **node processors** and the **knowledge graph** behave consistently when true CDC arrives in later phases.

```text
  Phase 2+ CDC path (normative shape, illustrative)

  Source DB ──► CDC log ──► Ingest connector ──► Normalized ChangeEvent ──► Queue
                                                      │
                                                      ├── checkpoint(offset)
                                                      │
                                                      ▼
                                            Extract → Transform → Load
                                                      │
                                                      ▼
                                            minimal vector + graph patch

  Phase 1 path

  Upload / URL ──► Ingest job ──► full or scoped re-process ──► versioned artifact
```

#### 3.3 Canonical ingest envelope (logical)

Every pipeline entry **must** carry at minimum:

`{ tenantId, knowledgeCollectionId?, sourceId, sourceType, recordId, eventTime, ingestTime, sensitivityClass?, contentRef, policySnapshotRef?, syncCursor? }`

Extensions for **multi-format extraction** (see §4.1) add optional `extractionVariants[]` with `{ formatId, mimeOrLogicalType, storageRef, isAuthoritativeForGraph }`.

---

### 4. Agentic AI-ready data pipeline (Extract, Transform, Load)

The pipeline **must** be **tenant-scoped**, **auditable**, and **replayable**. Stage boundaries are fixed; **implementations** may batch work internally but **must not** skip **Transform** ordering relative to **Load** when privacy rules apply.

```text
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ EXTRACT  │───►│TRANSFORM │───►│  LOAD    │
  └──────────┘    └──────────┘    └──────────┘
       │                 │               │
       │                 │               ├──► vector index writes
       │                 │               ├──► KnowledgeNode / Edge upserts
       │                 │               └──► enqueue node workflows
       │                 │
       │                 └──► quarantine lane if policy fails
       │
       └──► classification + extraction artifacts (versioned)
```

#### 4.1 Extract phase

**Goals:** Produce one or more **canonical extraction envelopes** with correct **logical type**, **provenance**, and **routing metadata** for downstream chunking.

**Document classification (low latency):**

- A **classifier** stage **must** run early (rules, MIME sniff, lightweight model, or hybrid).
- Output **must** include `documentClass` (e.g. `text`, `markdown`, `json`, `xml`, `html`, `pdf`, `tabular`) and **recommended extraction profile**.
- Classification **must** drive **which loader or quick-extract profile** executes, improving accuracy for structured vs narrative content.

**Loaders and multiple extraction formats:**

- **Per `documentClass`** (and per tenant **ExtractionProfile**), the platform **may** produce **multiple parallel representations** (e.g. Markdown for narrative + JSON for extracted fields).
- **Authoritative-for-graph** flag: exactly one variant **should** be default for **graph derivation** unless **`KnowledgeGraphSchema`** declares merge rules.

**Phase 1 implementation note:** Default path is **quick-extract** via **Gemini Files API** (upload file → model-mediated extraction) for supported binary and web-captured documents. Native parsers are **optional** in Phase 1 but **interfaces** **must** exist (§5).

#### 4.2 Transform phase (privacy and identifiers)

Runs **after** Extract artifacts are materialized and **before** chunking and embedding **unless** a **sealed quarantine** mode writes only to restricted stores.

1. **PII masking** — configurable **masking rules** (pattern packs, entity classes, allowlists). Evaluations **must** log **rule version id** and **span references** (opaque), not raw payloads in shared logs.
2. **DE-Id** — configured **sensitive identifiers** replaced per **IdSpecification**: **stored mapping** (access-controlled) **or** **heuristic / one-way** transform when mapping is disallowed.
3. **Policy gates** — failures **must** quarantine or block **Load** per tenant mode.

**Re-Id** is **not** part of the ingest Transform path; see §8.3.

#### 4.3 Load phase

1. **Chunk** per **ChunkingConfiguration** (§6).
2. **Embed** using tenant-configured **embedding model** (Phase 1 default: Gemini family).
3. **Persist** retrievable units and **graph primitives**: `source_document` / `source_chunk` (or equivalent), edges for parent/child and provenance, **embedding refs**.
4. **Emit** durable **workflow events** for **node processors** (NER, RE, summaries, tags, region materialization per **KnowledgeGraphSchema**).

---

### 5. Document loaders

#### 5.1 Loader architecture (extensible, multimodal-ready)

**Design requirement:** Each **document class** maps to a **`DocumentLoader`** implementation registered in a **loader registry**. Loaders **must**:

- Accept **`ExtractContext`** (tenant, policy snapshot, storage refs, hints from classifier).
- Return **`ExtractionResult`**: one or more **`ExtractionVariant`** records + **diagnostics** + **confidence** where applicable.
- Declare **capabilities**: `supportsQuickExtract`, `supportsNativeParse`, `supportsOcr`, `supportsAudio`, `supportsImage` (future multimodal).

```text
  Loader registry (conceptual)

  documentClass ──► LoaderPlugin
                      │
                      ├── quickExtractAdapter  ──► Files API (Phase 1)
                      ├── nativeParser         ──► Phase 2+ per format
                      └── multimodalDecoder    ──► future (images, audio, video)
```

#### 5.2 Supported logical types (non-exhaustive)

| Logical type | Notes |
|--------------|--------|
| **TEXT** | Plain text and text-like extractions. |
| **Markdown** | Preferred human-readable canonical for many agents. |
| **JSON** | Structured configs, exports; schema validation optional. |
| **XML** | Enterprise feeds, policies; XSD optional. |
| **HTML** | Web pages; sanitize per policy before Transform. |
| **PDF / Office / …** | Binary families; Phase 1 via quick-extract. |

#### 5.3 Phase 1 normative behavior: quick-extract vs native loaders

**Normative for Phase 1:** For each supported **document class** shipped in Phase 1, the **default extraction path** **must** implement **`quickExtract`**: upload (or stage) content to the **provider file understanding API** (**Gemini Files API**) and obtain **extracted text / structure** without invoking **native** `parse()` code paths.

**Normative for Phase 2+:** **`nativeParse`** (true document loaders: PDF text layers, DOCX XML, streaming parsers, OCR pipelines) **must** be implementable behind the same **`DocumentLoader`** interface without changing **Transform** or **Load** contracts.

**Rationale:** Phase 1 optimizes **time-to-value** and **consistency** across formats; later phases add **deterministic**, **offline**, and **compliance-isolated** parsing where required.

---

### 6. Chunking — layer, configuration, and strategy

Chunking is a **first-class configurable layer** between **Transform** output and **embedding / graph minting**.

#### 6.1 Configuration object (logical)

`ChunkingConfiguration` **must** be versioned per tenant (and optionally per `knowledgeCollectionId` or `documentClass`):

| Field group | Examples |
|-------------|----------|
| **Strategy** | `fixed_token`, `structure_aware`, `late`, `llm_assisted`, `hybrid` |
| **Parameters** | `maxTokens`, `overlapTokens`, `respectHeadings`, `respectPages`, `minChunkTokens` |
| **LLM-assisted** | `modelRef`, `maxChunks`, `outlineFirst` (two-pass), `repairPass` |
| **Linkage** | `preserveParagraphIds`, `parentChildEdgeType`, `chunkIdStrategy` (hash / stable ordinal) |
| **Rerank** | optional **cross-encoder** or **LLM rerank** profile id (query-time; §6.4) |

#### 6.2 Strategy catalog (architectural)

| Strategy | Description | When to use |
|----------|-------------|-------------|
| **Fixed window** | Token or character windows with overlap. | Baseline latency, uniform embeddings. |
| **Structure-aware** | Headings, HTML blocks, PDF pages, JSON paths. | Preserve semantics for manuals and web. |
| **Late chunking** | Embed larger units (sections), then derive **late** chunk vectors by pooling or attention over token embeddings (implementation-specific). | Improved coherence when model supports late-chunk embeddings. |
| **LLM-based chunking** | Model proposes segment boundaries using structure + semantics. | Hard layouts, **missing context** mitigation (§6.5). |
| **Hybrid** | Structure pass → optional LLM merge/split pass. | Balance cost and quality. |

**Model independence:** **Late** and **LLM-based** options **must** reference abstract **`embeddingModel`** / **`reasoningModel`** ids; Phase 1 defaults map to **Gemini**.

#### 6.3 ASCII: Ingestion-time chunk and index path

```text
  Canonical text (post-Transform)
           │
           ▼
  ┌─────────────────────┐
  │  CHUNKING ENGINE    │◄── ChunkingConfiguration (+ schema hints)
  └─────────┬───────────┘
            │
     ┌──────┴──────┐
     ▼             ▼
  Chunk A       Chunk B  ...     each with stable chunkId, offsets, parent doc ref
     │             │
     └──────┬──────┘
            ▼
  ┌─────────────────────┐
  │   EMBEDDING MODEL   │
  └─────────┬───────────┘
            ▼
  Vector index partition (tenant / collection)
            │
            └──► graph: source_chunk nodes + edges
```

#### 6.4 ASCII: Query-time retrieval, rerank, and result processing

```text
  User / agent query
        │
        ▼
  ┌──────────────┐      ┌─────────────────────┐
  │ Query encode │─────►│ ANN top-n retrieval │
  └──────┬───────┘      └──────────┬──────────┘
         │                         │
         │              ┌──────────▼──────────┐
         │              │ Optional graph       │
         │              │ activation (B4/KG)  │
         │              └──────────┬──────────┘
         │                         │
         └────────────┬────────────┘
                      ▼
            ┌──────────────────┐
            │ RERANK (optional) │  cross-encoder / LLM / score fusion
            └─────────┬────────┘
                      ▼
            ┌──────────────────┐
            │ Context assembly │  dedupe · max tokens · cite spans
            └─────────┬────────┘
                      ▼
            ┌──────────────────┐
            │ Re-Id / reveal   │  ONLY if policy + role allows (§8.3)
            │ (masked spans)   │
            └─────────┬────────┘
                      ▼
                 Downstream LLM / agent
```

#### 6.5 Missing context in chunks: diagnosis and mitigation

**Problem:** Fixed windows **split** entities or definitions from the clauses that disambiguate them, harming **grounding** and **citations**.

**Mitigations (configurable, combinable):**

1. **Structure-aware** chunking to keep headings with bodies.
2. **Overlap** tuned per collection (cost vs recall).
3. **Parent “summary” nodes** — graph spec derivations mint **document/section summaries** linked to chunks (`derived_from` edges) so retrieval can pull **coarse** context first.
4. **LLM-based chunking** — a **planning pass** proposes segment boundaries aligned to **semantic completeness**; optional **repair pass** merges over-split segments when a lightweight model scores **low self-containedness**.
5. **Two-stage retrieval** — fetch top-k chunks, then **expand** with sibling chunks or **same-section** neighbors within a **max expansion budget** (ties to knowledge graph **region** semantics).

**Observability:** Ingestion and query pipelines **should** emit **`chunkQualitySignals`** (e.g. orphan entity count, max intra-chunk coreference distance) for operator tuning—without logging sensitive text.

---

### 7. Node processor — workflows by type, processors, tag rules

After **Load**, **node processors** enrich the **knowledge graph** and indexes asynchronously.

#### 7.1 Responsibilities

| Concern | Description |
|---------|-------------|
| **Type-specific behavior** | Distinct handlers per **`nodeType`** (`source_chunk`, `summary`, `fact`, `entity`, …) aligned with [`Askable-Knowledge-Graph-Design-Specification.md`](./Askable-Knowledge-Graph-Design-Specification.md). |
| **Workflow processors** | Registered with **Workflow Manager** (B5/B6); **hot path** only enqueues **durable jobs** with **idempotency keys**. |
| **Tag rules** | Deterministic **tag** assignment from metadata and classifier outputs (`topic:*`, `sensitivity:*`, `source:*`). Tags **inform** retrieval and regions; they **do not** replace **authorization**. |

```text
  Load completes (chunk nodes + embeddings)
            │
            ▼
  ┌───────────────────────┐
  │  workflow: kg.ingest │
  └───────────┬───────────┘
              │
   ┌──────────┼──────────┬──────────────┐
   ▼          ▼          ▼              ▼
 NER/RE   summaries   tag rules    region detection
```

#### 7.2 Idempotency and ordering

- Processors **must** tolerate **at-least-once** delivery.
- **Version** or **content hash** on inputs **must** gate writes to avoid duplicate **`fact`** / **`summary`** nodes on replay.

---

### 8. Privacy-preserving pipeline

#### 8.1 Principles

- **Transform-before-index:** Default posture **must not** place raw PII into **widely replicated** vector or graph fields when masking rules apply.
- **Rule versioning:** **MaskingRulePack** and **IdSpecification** versions **must** be stamped on artifacts for audit.
- **Separation from ontology:** Rule packs **may** version independently of **`KnowledgeGraphSchema`** (see knowledge graph spec).

#### 8.2 PII masking (configurable)

- **Detector types:** regex, NER-based labels, dictionary, custom function hooks (implementation).
- **Actions:** redact, tokenize, hash-token surrogate, block ingest.
- **Logging:** record **rule id**, **action**, **span token id**; **not** raw matched values in multi-tenant logs.

#### 8.3 DE-Id and Re-Id

| Phase | Behavior |
|-------|----------|
| **DE-Id (ingest / Transform)** | Replace configured identifiers with **surrogate** values; optional **encrypted mapping store** per tenant. |
| **Re-Id (query / privileged workflow)** | **Reverse** surrogate → raw **only** when **policy + caller role + purpose** allow; **full audit** (who, when, which query id). |
| **Forbidden** | Silent **Re-Id** into **public** graph stores or **cross-tenant** mapping reads. |

```text
  INGEST                          QUERY
  ─────                           ─────
  raw text                        masked text in index
     │                                │
     ▼                                ▼
  DE-Id transform              Re-Id gate (AuthZ)
     │                                │
     ▼                                ▼
  chunks / embeddings            assembled context
```

---

### 9. Knowledge as a Service (KaaS)

**KaaS** is the **publication and governance surface** for ingested knowledge (aligns with architecture **B4.3** / **B8** publication narrative).

#### 9.1 Responsibilities

- **Register** sources, collections, and **sync bindings**.
- **Publish** **corpus versions** with **freshness** timestamps and **health** (lag vs ingestion SLO).
- **Expose** retrieval-facing **APIs** that enforce **tenant** and **collection** scope (delegating to B4 **AuthZ at query time** for agent calls).
- **Never** expose raw connector secrets to interactive agent paths.

#### 9.2 Publication artifact bundle (logical)

| Artifact | Purpose |
|----------|---------|
| **Corpus manifest** | Version, source list, policy snapshot refs. |
| **Chunk index slice** | Pointer to vector partition + schema version. |
| **Graph delta manifest** | Batches of node/edge writes for replay. |
| **Freshness token** | For routers to prefer latest consistent snapshot. |

---

### 10. Observability, checkpoints, and SLO hooks

- **Correlation ids** across upload → extract → transform → load → node workflows (B1.5 alignment).
- **Checkpoint store** per source binding for replay.
- **Lag metrics:** time from source event to **published** read; surface **degraded read** when index lags beyond tenant threshold (feeds knowledge graph **operability** sections).

---

### 11. Phase 1 implementation profile (Gemini)

| Layer | Phase 1 default |
|-------|-----------------|
| **File understanding** | **Gemini Files API** for **quick-extract** (via **Vertex AI** in VPC — see **Phase 1 — VPC** at end of doc) |
| **Embeddings** | **`gemini-embedding-2`** (or current platform standard successor) |
| **Optional LLM chunking / classification** | **Gemini** `modelRef` from tenant-allowed list |
| **Web** | Fetch/crawl → store → **Files API** or URL-capable extraction path per implementation |
| **Client SDK** | **`@google/genai`** with **`GOOGLE_GENAI_USE_VERTEXAI=true`** and **ADC** (no public API keys) |

ADR **must** record any deviation (e.g. regional data residency constraints forcing non-Gemini extractors while keeping the same **logical interfaces**). **VPC, PSC, DNS, and env vars** are normative in the closing **Phase 1 — VPC, Vertex AI, and Gemini client requirements** section.

---

### 12. Summary

This specification defines a **layered**, **model-independent** ingestion architecture with a **CDC-ready** source plane, strict **ETL** boundaries, **extensible loaders** (Phase 1 **quick-extract** default), **configurable chunking** (including **late** and **LLM-based** strategies), **node processors**, a **privacy-preserving** **mask / DE-Id / Re-Id** model, and **Knowledge as a Service** publication—with **Phase 1** scoped to **uploads** and **URLs** and **Gemini** as the concrete provider profile.

---

## Phase 1 — VPC, Vertex AI, and Gemini client requirements

**Tag:** `phase-1` · **Normative for:** all Phase 1 **Extract** (quick-extract, classifier), **Load** (embeddings), and optional **LLM-assisted** chunking/classification paths.

Phase 1 pins concrete Gemini usage to **Vertex AI** inside the tenant **VPC Service Controls (VPC-SC)** perimeter. Ingestion workers run on **system pods** (or equivalent) in the same isolated network as **Supabase Storage**, **Postgres/pgvector**, and **Private Service Connect (PSC)** to Google APIs. Traffic **must not** use the public **Google AI Studio** endpoint (`generativelanguage.googleapis.com`) or API-key–based consumer auth for tenant content.

### Why Vertex mode for `@google/genai`

The **`@google/genai`** library bridges Google AI Studio and Vertex AI. With **Vertex AI mode** enabled, the SDK uses the enterprise **Google Cloud** endpoint. When code runs inside the VPC, requests resolve to the **PSC** endpoint via private DNS instead of the open internet—required for VPC-SC compliance and data-residency ADRs (see platform build plan decision **#7**).

### Environment variables (execution environment)

Set on **system** ingestion workers (Cloud Run, GKE, VM, etc.)—**not** in client browsers:

```bash
# Route SDK traffic through Vertex AI enterprise infrastructure
export GOOGLE_GENAI_USE_VERTEXAI=true

# Project and region inside the VPC-SC perimeter
export GOOGLE_CLOUD_PROJECT="your-gcp-project-id"
export GOOGLE_CLOUD_LOCATION="us-central1"
```

**Authorization:** use **Application Default Credentials (ADC)** from the attached **service account** (GKE workload identity, Cloud Run SA, etc.). **Do not** pass a public **API key** for ingest-time file understanding or embeddings.

### TypeScript client initialization (normative pattern)

```typescript
import { GoogleGenAI } from '@google/genai';

// Auto-detects GOOGLE_GENAI_USE_VERTEXAI, GOOGLE_CLOUD_PROJECT, GOOGLE_CLOUD_LOCATION
const ai = new GoogleGenAI();

async function quickExtractFromArtifact(invoiceText: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-1.5-pro', // or platform-approved successor on Vertex
    contents: `Extract structured line items, dates, and totals:\n\n${invoiceText}`,
    config: {
      responseMimeType: 'application/json', // optional: structured pipeline output
    },
  });
  return response.text;
}
```

**Phase 1 models (illustrative; pin in ADR / model registry):**

| Use | Vertex model id (example) |
|-----|---------------------------|
| File understanding / quick-extract | `gemini-1.5-pro` or successor on Vertex Files API path |
| Embeddings | `gemini-embedding-2` (or platform standard successor) |
| Light classifier / optional LLM chunking | Tenant-allowed Gemini `modelRef` from model registry |

### DNS and Private Service Connect (required)

When `GOOGLE_GENAI_USE_VERTEXAI=true`, the SDK **does not** call `generativelanguage.googleapis.com`. It uses regional Vertex endpoints:

```text
https://${GOOGLE_CLOUD_LOCATION}-aiplatform.googleapis.com
```

**Operators must verify:**

1. A **Cloud DNS private zone** for `*.googleapis.com` (or the specific Vertex hostnames your deployment uses) resolves to the **PSC internal IP** for the perimeter.
2. **VPC-SC** ingress/egress policies allow the ingestion service account to reach **Vertex AI** and **Files API** surfaces in the approved region.
3. Misconfigured DNS or perimeter rules surface as **IAM/VPC-SC rejections** at call time—ingestion **must** fail closed (no silent fallback to AI Studio).

### Blob and embedding call boundaries

| Path | Phase 1 rule |
|------|----------------|
| **Upload / crawl blobs** | **Supabase Storage** (or equivalent) inside VPC; `contentRef` only on control plane |
| **Quick-extract** | Stage or reference blob → **Gemini Files API** via Vertex from **system** workers only |
| **Embeddings** | Same Vertex client / ADC; write vectors to **pgvector** in Supabase Postgres |
| **Forbidden** | Egressing tenant blobs or extracted text to public Gemini API keys or out-of-perimeter regions |

### Failure modes and observability

- Log **correlation ids** and **modelRef** on extract/embed failures; **redact** document bodies per §10 / S5.
- Distinguish **network/perimeter** errors (DNS, VPC-SC, 403 from Google frontends) from **model** errors (quota, safety) in metrics for operator runbooks.
- ADR **must** record region, PSC attachment, and service account roles before production ingest (**build plan task I0**).

### Build-plan cross-reference

Implementation sequencing and dependency waves: [Askable-Platform-Phase-1-Build-Plan.md](../Askable-Platform-Phase-1-Build-Plan.md) **§E.1.1–E.1.2** (task **I0**, ingestion start table).
