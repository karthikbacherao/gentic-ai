# Askable Knowledge Graph — Implementation Status

| Field | Value |
|--------|--------|
| **Author** | Karthik Bacherao |
| **Date** | June 2, 2026 |
| **Status** | Living document |
| **Spec reference** | [`Askable-Knowledge-Graph-Design-Specification.md`](./Askable-Knowledge-Graph-Design-Specification.md) |
| **Audience** | Engineers implementing or reviewing KG platform work |

This document maps the design specification to the current codebase. Update it when implementation status changes.

### Status legend

| Status | Meaning |
|--------|---------|
| **Complete** | Implemented and wired end-to-end for Phase 1 scope |
| **Partial** | Schema, UI, or primitives exist; runtime incomplete, P1 shortcut, or heuristic/LLM fallback only |
| **Pending** | Not implemented |

### Overall summary

Phase 1 delivers a working path: **ingest handoff → WM processors (K0–K5) → Redis graph → hybrid KaaS query**. Largest remaining gaps: community detection, regional digests, knowledge triggers, HNSW/ANN indexes, full derivation ontology, dedicated neighbor/type query APIs, schema sweeps, and update/delete lifecycle workflows.

---

## §1 — Introduction and scope

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §1.1 | Typed `KnowledgeNode` / `KnowledgeEdge` graph store | **Complete** | Redis-backed repository (`packages/lib/src/gentic/kg/redis-repository.ts`) persists typed nodes and edges with tenant scoping. Mint/upsert helpers are used by all K0–K5 processors. |
| §1.1 | Schema-first derivations, NER, RE configuration | **Partial** | `KnowledgeGraphSchema` in `knowledge-graph-schema.ts` declares derivations, NER, RE, and node-type generation. Runtime executes a subset: only `onDocumentIngest` derivations and LLM/heuristic NER/RE. **Pending:** `onDocumentUpdate`, `onSchemaSweep`, connector-specific overrides, and full ontology enforcement. |
| §1.3 | Region-partitioned GraphRAG topology | **Partial** | Regions exist and nodes carry `regionId`, but assignment is **one region per source document** (P1 shortcut in `regions.ts`), not community-detected clusters. **Pending:** Leiden/Louvain detection, soft membership, and multi-document topic regions. |
| §1.3 | Region aggregates (`community_summary`, `regional_learnings`, `regional_insights`) | **Partial** | `community_summary` nodes are minted on ingest (graph-project derivation + regions processor). **Pending:** `regional_learnings` and `regional_insights` digest nodes sourced from `learnings` / `insight` nodes. |
| §1.4 | Hybrid top-n + graph activation retrieval | **Complete** | `runKaasQuery` → `runHybridKnowledgeRetrieval` combines pgvector chunk seeds with BFS graph expansion (`packages/lib/src/gentic/kg/retrieval/hybrid-retrieval.ts`). Exposed via `/api/kaas/query` and `/api/knowledge-graph/query`. |
| §1.4 | Explainability via query plan and trace artifacts | **Partial** | `KnowledgeQueryPlan` persisted with classification and profile merge chain. **Pending:** full seed/expanded id lists, trigger ids fired, dynamic query ids, and provenance chains in trace. |

---

## §2 — Topology and indexes

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §2.1 | `tenantId` mandatory on all knowledge artifacts | **Complete** | All nodes and edges require `tenantId`; Redis keys are tenant-scoped. Enforced in `schema.ts` and repository layer. |
| §2.1 | `knowledgeCollectionId`, `regionId` on nodes | **Complete** | Optional fields on `KnowledgeNode`; set during graph-project and regions processors. Used in retrieval filters and dashboard APIs. |
| §2.1 | Authorization at query time | **Partial** | `resolveKnowledgeQueryAuthz` + `filterChunksByAuthzScope` enforce collection and document-class scope before retrieval. **Pending:** per-region authorization, role-based region allowlists, and agent-specific data-class filtering at node level. |
| §2.2 | Data graph (Redis `KnowledgeNode` / `KnowledgeEdge`) | **Complete** | Durable data plane in Redis (`knowledge:v1` prefix). All WM post-processors read/write through `KnowledgeGraphRepository`. |
| §2.2 | Schema graph (`KnowledgeGraphSchema` owns NER/RE/derivations) | **Partial** | Schema config holds NER, RE, derivations, regions, PII masking. **Pending:** activation profiles and knowledge triggers are in separate modules (`activation-profile.ts`), not part of `KnowledgeGraphSchemaConfig` as spec requires. |
| §2.2 | `KnowledgeActivationPlan` compiled at query time | **Partial** | Profile caps (`triggerDepth`, `maxGraphNodes`, `nearestRegions`) resolved and applied inline in `graph-activation.ts`. **Pending:** explicit `KnowledgeActivationPlan` artifact type persisted per query for audit/replay. |
| §2.3 | Tenant-isolated HNSW / ANN over node embeddings | **Pending** | No HNSW implementation. Seeding uses pgvector rows on `askbSourceChunk` with brute-force cosine over up to `max(100, topK*20)` candidates. **Pending:** tenant-partitioned ANN index over graph node embeddings. |
| §2.3 | Region-scoped ANN indexes | **Pending** | Nearest-region expansion filters chunks by `regionId` but does not use ANN. **Pending:** optional per-region HNSW partitions for latency and precision. |
| §2.3 | Community detection artifacts (Leiden / Louvain / label propagation) | **Pending** | No detection algorithm or async workflow. Region assignment is deterministic per document. **Pending:** batch detection workflow, soft membership scores, and `membership_of` edges with confidence weights. |
| §2.3 | Embeddings on graph nodes used for seeding | **Partial** | Chunk embeddings stored as `content.attributes.memEmbedding` on `source_chunk` nodes in graph-project. Seeding still reads from Postgres `askbSourceChunk.embedding`, not graph index. **Pending:** unified embedding index used for both graph and retrieval seeding. |

---

## §3 — KnowledgeNode vs MemNode

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §3 | Logically distinct KG store from MemGraph | **Complete** | Knowledge graph uses separate Redis namespace and lib module from agent-mem. No shared mutation paths. |
| §3 | Source-grounded provenance on knowledge nodes | **Partial** | Nodes carry `source` object with `type`, `refId`, `provenance` steps, plus `sourceDocumentId` / `sourceChunkId`. **Pending:** `spanRefs`, document `version`, checksum, connector id, and extraction span anchors on node payload. |
| §3 | Mem → Knowledge promotion and `knowledge_ref` edges | **Pending** | No promotion workflow, approval mode, or cross-plane `knowledge_ref` edges from MemGraph into organizational knowledge. Spec §3 and §12 require explicit governance path. |

---

## §4 — KnowledgeGraphSchema

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §4.1 | Versioned tenant schema config | **Complete** | `knowledgeGraphSchemaConfigSchema` with `version`, tenant overrides via `KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON` (`resolve-schema.ts`). Default schema `kg-p1-2026.05`. |
| §4.1 | Node type ontology catalog with validation | **Partial** | Node types implied by `derivations[].outputNodeType` and `nodeTypeGeneration[]`. **Pending:** validated ontology catalog with per-type content schema, cardinality rules, and rejection of unknown types at mint time. |
| §4.1 | Edge type ontology catalog | **Partial** | Edge types used in practice: `derived_from`, `membership_of`, `mentions`, `next_chunk`, RE predicates. **Pending:** formal edge ontology in schema with cardinality hints and traversal weight defaults. |
| §4.1 | NER configuration (`llm` / `heuristic` / `hybrid`) | **Partial** | `kgNerConfigSchema` declares extractor mode and Gemini model defaults. `ner-re.ts` calls LLM with heuristic fallback. **Pending:** hybrid mode selection logic, per-language config, KB linking strategy, and connector-specific overrides. |
| §4.1 | RE configuration (predicates, confidence, HITL threshold) | **Partial** | Schema defines `allowedPredicates`, `minConfidence`, `humanReviewBelow`. Runtime mints edges with confidence as `weight`. **Pending:** HITL review queue when confidence < `humanReviewBelow`; `extractorModelId` and `ruleId` on edges. |
| §4.1 | Derivation rules with executor/model config | **Partial** | `kgDerivationStepSchema` supports `llm`/`heuristic`/`template`/`workflow` executors with model config. Only `onDocumentIngest` trigger executed in `graph-project.ts`. **Pending:** `onDocumentUpdate`, `onSchemaSweep`, derivation gates, and all spec output node types. |
| §4.1 | Topical tag policy by document class | **Complete** | `tagRules` by `documentClass` applied in `tag.ts` via `resolveTagRulesForDocumentClass`. Document and chunk tags written to graph nodes. |
| §4.1 | Region model (detection, digests, bridge edge types) | **Partial** | `kgRegionPolicySchema` defines per-document region, `community_summary` LLM config, membership edge type. **Pending:** Leiden detection, `regional_learnings`/`regional_insights` materialization, `bridgeEdgeTypes` (`see_also`, `cross_region_dependency`). |
| §4.1 | Activation profiles in schema | **Pending** | Profiles live in `activation-profile.ts` / `DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES`, resolved via `query-profile-resolution.ts`. **Pending:** move into `KnowledgeGraphSchema.activationProfiles` with role overrides as spec §4.1 illustrates. |
| §4.1 | Knowledge triggers in schema | **Pending** | No trigger schema, rule groups, or budget fields (`maxRounds`, `maxDynamicQueries`, `maxExtraNodes`). Spec §10 requires query-time contextual activation rules. |
| §4.1 | Suppression and access policy bindings | **Pending** | Nodes have default `policy` fields (`policy.ts`) but no bindings to policy packs for PII class, retention, geo, or access tier from schema. |
| §4.1 | Tenant schema overrides | **Complete** | `KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON` env merges per-tenant schema fragments at resolve time. |
| §4.1 | PII masking config in schema | **Partial** | `kgPiiMaskingSchema` defines UUID deid/reid strategy and mapping table ref. Ingest transform pipeline implements UUID tokens. **Pending:** KG processors reading and enforcing `piiMasking` config during graph projection. |
| §4.2 | `mintEntityNodes` and entity deduplication | **Partial** | Entities minted in `ner-re.ts` with `stableKnowledgeId(tenant, entity, type:surface)`. **Pending:** explicit `mintEntityNodes` flag, canonical key dedup across chunks, and `linkEntitiesToKnowledgeNodes` as separate schema-controlled step. |

### §4 — Derivation output node types

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §4 / §6 | `summary` derivation | **Partial** | `derive-summary` in default schema; `graph-project.ts` calls Gemini with JSON `{"summary":"..."}` and falls back to truncated chunk text. **Pending:** structured summary slots, confidence, and re-derive on document update. |
| §4 / §6 | `fact` derivation | **Partial** | `derive-fact` configured and executed on ingest. LLM prompt asks for concise fact summary; fallback is raw text prefix. **Pending:** atomic fact list in `structured` content, per-fact confidence, and citation spans. |
| §4 / §6 | `insight` derivation | **Partial** | `derive-insight` configured; same LLM+fallback path. **Pending:** expert attribution gate (`requires_expert_attribution`), review state, and provenance to author/role. |
| §4 / §6 | `community_summary` derivation | **Partial** | Created by graph-project derivation and regions processor. Regional summary uses LLM when provider is `google`, else heuristic truncation. **Pending:** refresh on membership change and scheduled daily sweep. |
| §4 / §6 | `learnings` derivation | **Pending** | Spec §6 requires distillation of what the system understood from source material. Not in default derivations or processors. Needed as input to `regional_learnings` digests. |
| §4 / §6 | `application` derivation | **Pending** | Playbook/procedure nodes ("how to apply" knowledge). Not configured or implemented. |
| §4 / §6 | `questions_answered` derivation | **Pending** | Explicit Q→A coverage nodes. Not configured or implemented. |
| §4 / §6 | `knowledge_gap` derivation | **Pending** | Gap analysis nodes feeding triggers (§10.4). Not configured or implemented. Prerequisite for gap-driven activation. |

---

## §5 — KnowledgeNode / KnowledgeEdge structure

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §5.1 | Canonical `KnowledgeNode` record shape | **Partial** | `schema.ts` implements core fields but uses `tags` instead of spec `topicalTags`; scores are `relevanceBase`/`recency`/`reinforcement`/`suppression`/`quality` instead of `quality`/`freshness`/`usage`. **Pending:** align field names and add missing spec fields. |
| §5.1 | `structured` content slot per node type | **Pending** | `content.structured` not populated. Derived nodes store only `summary` text. **Pending:** typed slots per node type (gap list, Q/A pairs, fact arrays). |
| §5.1 | `embeddingRef` on nodes | **Pending** | Embeddings stored inline in `content.attributes.memEmbedding` on chunks. **Pending:** `embeddingRef` pointer/version into vector index per spec §5.1. |
| §5.2 | Topical tags and region assignment | **Partial** | Document-class tag rules applied at K1. Region assigned per document at K3. **Pending:** `region_hint:*` operator overrides, tag-driven region intersection, and curator rules in schema. |
| §5.3 | `KnowledgeEdge` with full metadata | **Partial** | Edges have `relationType`, `weight`, tenant, endpoints. **Pending:** `edgeType` naming alignment, `confidence`, `createdBy`, `ruleId`, `validFrom`/`validTo`, and `sourceSpanRef` for RE defensibility. |
| §5.3 | Non-topical cross-region bridge edges | **Pending** | Only intra-document edges (`next_chunk`, `derived_from`, `membership_of`, `mentions`). **Pending:** `see_also`, `cross_region_dependency`, `related_practice` bridge types for cross-region navigation. |

---

## §6 — Node types (ontology)

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §6 | `source_document`, `source_chunk` | **Complete** | Minted in `graph-project.ts` (K0) with provenance, content hash, and chunk index attributes. Linked via `derived_from` edges. |
| §6 | `entity` | **Complete** | Minted in `ner-re.ts` (K2) from LLM or heuristic extraction. Linked to chunks via `mentions` edges. |
| §6 | `summary`, `fact`, `insight` | **Partial** | Minted as derivation output nodes in graph-project. Content is LLM summary or heuristic fallback text. **Pending:** rich structured content and quality metadata. |
| §6 | `community_summary` | **Partial** | Minted by derivation and regions processor. **Pending:** tie to detection-run version and refresh policy. |
| §6 | `knowledge_region` | **Complete** | One per document in P1 (`regions.ts`). Carries `regionalSummary` in attributes and links chunks via `membership_of`. |
| §6 | `relationship` (metadata node) | **Partial** | Non-spec node type minted in `ner-re.ts` as metadata container for RE batch. **Pending:** align with spec (edges only, or formal `relationship` ontology entry). |
| §6 | `learnings`, `application`, `questions_answered` | **Pending** | Listed in spec §6 baseline ontology. No processor creates these node types today. |
| §6 | `knowledge_gap`, `unanswered_question`, `concept` | **Pending** | Epistemic meta and glossary node types not implemented. Required for gap-driven triggers and terminology linking. |
| §6 | `regional_learnings`, `regional_insights` | **Pending** | Region-scoped digest nodes for agent guidance. Spec §6 requires materialization from member `learnings` / `insight` nodes. Not implemented. |

---

## §7 — Knowledge regions

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §7.1 | First-class `KnowledgeRegion` record | **Partial** | Region represented as `knowledge_region` graph node, not separate `KnowledgeRegion` table/record. **Pending:** `label`, `version`, `stats.nodeCount`, `lastDetectionAt`, and `memberRuleRef` per spec §7.1. |
| §7.1 | `summaryNodeId`, `regionalLearningsNodeId`, `regionalInsightsNodeId` | **Partial** | Region node stores `regionalSummaryNodeId` and `regionalSummary` text in attributes. **Pending:** `regionalLearningsNodeId`, `regionalInsightsNodeId`, and pointers on region record. |
| §7.1 | Community detection (Leiden, min cluster size) | **Pending** | Explicit P1 shortcut: `perDocumentRegion: true`. **Pending:** async batch workflow running Leiden/Louvain, `minCommunitySize` enforcement, and multi-document region assignment. |
| §7.1 | `community_summary` refresh on ingest / schedule | **Partial** | Summary generated on each document ingest via LLM/heuristic in regions processor. **Pending:** `on_ingest_or_daily` scheduler, refresh when membership changes, and threshold-based drift detection. |
| §7.1 | `regional_learnings` / `regional_insights` digests | **Pending** | Spec §6–§7 require condensing member `learnings` and `insight` nodes into region-scoped guidance digests. Neither node type nor digest materialization exists. |
| §7.2 | Cross-region non-topical bridge edges | **Pending** | `link-inference.ts` only creates sequential `next_chunk` edges within a document. **Pending:** `see_also`, `dependency`, `related_practice` edges across regions with traversal budget. |
| §7 | Region dashboard and API (`/region/[id]`) | **Partial** | Region page shows `regionalSummary`, top topics, top nodes with snippets (`region/[id]/page.tsx`). API at `/api/knowledge-graph/region/[id]`. **Pending:** fix `nearbyRegions` filter (`nodeType === 'region'` vs runtime `knowledge_region`); paginated member listing with `nodeType` filter. |
| §7 | Node dashboard and API (`/node/[id]`) | **Partial** | Node page shows node id, metadata chips, summary card, derived nodes grid, related nodes (`node/[id]/page.tsx`). **Pending:** re-identified display for PII tokens; full provenance chain UI. |

---

## §8 — Knowledge workflows

### §8.1 — On knowledge add

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8.1 | Hot path: persist source nodes + enqueue workflow | **Complete** | Ingest handoff persists corpus rows; `enqueuePostHandoffWorkflows` starts WM instances. Agent-runtime executes steps via `wm-knowledge-ingest-runner.ts` → `ingest-wm-step-service.ts`. |
| §8.1 | `knowledge.graph.project` (K0) | **Complete** | Projects `source_document`, `source_chunk`, and schema derivations. Registered in WM; processor key `graph_project`. |
| §8.1 | `knowledge.post.tag` (K1) | **Complete** | Applies document-class tag rules to document and chunk nodes. |
| §8.1 | `knowledge.post.ner_re` (K2) | **Partial** | LLM entity/relationship extraction with heuristic fallback; mints `entity` nodes, `mentions` edges, and relationship metadata nodes. **Pending:** HITL queue, KB linking, span refs, and full RE predicate catalog usage. |
| §8.1 | `knowledge.post.regions` (K3) | **Partial** | Assigns one `knowledge_region` per document; sets `regionId` on chunks; mints `community_summary`. **Pending:** community detection, regional digests, and membership confidence edges. |
| §8.1 | `knowledge.post.link_inference` (K4) | **Partial** | Creates sequential `next_chunk` edges between adjacent chunks. **Pending:** semantic link inference, cross-region bridges, and schema-declared bridge edge types. |
| §8.1 | `knowledge.post.quality_gate` (K5) | **Complete** | Evaluates required processors, min chunks, collection non-empty. Blocks KaaS publication when gates fail (`kaas-publication-service.ts`). |
| §8.1 | Schema-bound derivations on ingest | **Partial** | `graph-project.ts` iterates `schema.derivations` where `trigger === onDocumentIngest`. **Pending:** remaining output types, gates, and `onDocumentUpdate` / `onSchemaSweep` triggers. |
| §8.1 | Derivation gates (e.g. `requires_expert_attribution`) | **Pending** | `gate` field exists on `kgDerivationStepSchema` but is not evaluated at runtime. Insight derivations should require expert attribution per spec. |
| §8.1 | Embedding and graph index update | **Partial** | Embeddings created at ingest load (`ingest-load-service.ts`) and copied to chunk node attributes. **Pending:** post-ingest step updating tenant/region HNSW partitions from graph embeddings. |
| §8.1 | Region assignment and aggregate refresh | **Partial** | Per-document region and summary on ingest. **Pending:** post-detection reassignment, aggregate refresh on membership drift, and scheduled summary updates. |
| §8.1 | Audit and lineage per node/edge batch | **Partial** | `askbIngestProcessorRun` records per-processor execution. **Pending:** per-edge batch lineage, extractor model id audit, and immutable provenance chain records per spec §8.1 step 6. |

### §8.2–§8.4 — Lifecycle and sweeps

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8.2 | On update / supersession (`superseded_by`, incremental re-derive) | **Pending** | No workflow for document version changes. **Pending:** `superseded_by` edges, incremental re-derivation keyed by `source.refId` + version, and aggregate projection bump on content drift. |
| §8.3 | On delete / legal hold / tombstone cascade | **Pending** | No delete or legal-hold workflow. **Pending:** tombstone/hard-delete per retention class, index removal, and schema-defined cascade (delete derived unless curator-pinned). |
| §8.4 | Schema sweeps (`onSchemaSweep`, dry-run, checkpointed) | **Pending** | `onSchemaSweep` trigger defined in schema but no sweep job exists. **Pending:** resumable checkpointed sweep on schema version change with dry-run counts per impact class. |
| §8 | `knowledge.graph.reconstruct` (clear + replay + verify) | **Complete** | `clearTenantGraph` + `reconstructTenantGraph` replay all documents through K0–K5. Verification in `graph-reconstruct-verify.ts`. API at `POST /api/ingest/graph/reconstruct` and WM 3-step workflow. |

### §8 — Ingest orchestration (site crawl)

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §8 | `knowledge.ingest.site.crawl` v2 sequential fan-out | **Complete** | Pinned sequential graph (`KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH`); `fan_out_pages` is coordinator step, not `parallelMap`. WM parent completes after fan-out. |
| §8 | Site crawl WM reconciliation after fan-out | **Complete** | `reconcileSiteCrawlWmAfterFanOut` posts `STEP_COMPLETED` when KS auto-advance reaches `fan_out_complete` but WM is still on `fan_out_pages`. |
| §8 | `knowledge.ingest.page` child workflows | **Complete** | One page ingest WM instance per discovered URL; runs full ingest + post-handoff pipeline per page. |

---

## §9 — Retrieval semantics

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §9.1 | Rules-based query classification | **Complete** | `classifyKnowledgeQuery` (`query-classification.ts`) produces intent/domain labels from rules. Consumed by profile resolution. |
| §9.1 | Profile resolution (default → role → classification → hints) | **Complete** | `resolveQueryActivationProfile` merges layers in fixed precedence. Wired in `buildKnowledgeQueryPlan` before seeding. |
| §9.1 | Classification and profile in `KnowledgeQueryTrace` | **Complete** | `queryClassification`, `resolvedProfileId`, `profileMergeChain` persisted in trace via `persistKnowledgeQueryTrace`. |
| §9.1 | LLM / hybrid classifier | **Pending** | Only `classifier: 'rules'` implemented. **Pending:** classifier model or hybrid rules+embedding stack per spec §9.1. |
| §9.1 | Runs after authZ, before seeding | **Complete** | `runKaasQuery` order: authZ → classify → resolve profile → hybrid retrieval. |
| §9.2 | Authorize permitted collections/regions | **Complete** | `resolveKnowledgeQueryAuthz` resolves scope; chunks filtered before and after retrieval. |
| §9.2 | Seed via ANN / HNSW | **Pending** | Seeds from pgvector cosine scan over chunks, not graph ANN. **Pending:** tenant-isolated HNSW over node embeddings with profile-filtered ANN queries. |
| §9.2 | Load region summaries/digests before expansion | **Pending** | Planner does not load `community_summary` or regional digests to bias expansion. **Pending:** step 4 in spec §9.2 planner phases. |
| §9.2 | Graph activation (BFS / DFS within caps) | **Partial** | BFS in `graph-activation.ts` respects `triggerDepth` and `maxFanoutPerHop`. **Pending:** region-bounded expansion, `minHopDistance`/`maxHopDistance` enforcement, and DFS strategy option. |
| §9.2 | Knowledge triggers and gap-driven expansion in planner | **Pending** | No trigger evaluation or gap-node-driven secondary retrieval in planner. Spec §9.2 step 5 and §10. |
| §9.2 | Merge and rank (centrality, freshness, type priors) | **Partial** | Vector score ordering + union with graph-expanded chunks. **Pending:** centrality in region, edge weights, freshness, and node-type priors in fusion ranker. |
| §9.2 | Provenance projection (derived → source pointers) | **Pending** | Results return chunk text and `sourceDocumentId`. **Pending:** for each derived hit, include pointers to `source_chunk` / `source_document` in grounding bundle per explainability policy. |
| §9.2 | Trace persistence (`KnowledgeQueryPlan` + trace) | **Partial** | Plan and hybrid counts persisted. **Pending:** full `expanded ids`, `trigger ids fired`, `dynamic query ids`, and suppression counts in trace. |
| §9.2 | Stable graph node mapping in query results | **Complete** | Query API uses `stableKnowledgeId` + `repo.getNode` instead of limited `listNodesInSpace` scan. Fixes "No graph node mapping" for large graphs. |

### §9.3 — Required query capabilities

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §9.3 | Hybrid retrieval (`mode: hybrid`) | **Complete** | `POST /api/kaas/query` and `POST /api/knowledge-graph/query` with `retrievalMode: hybrid`. |
| §9.3 | Nearest in region (`knowledge.neighborsInRegion`) | **Pending** | No dedicated API. Spec requires: given `nodeId` + `regionId`, return top M nearest by embedding within same region. Repository has primitives; no route. |
| §9.3 | List region members with pagination and `nodeType` filter | **Partial** | Region GET API lists members by `regionId` (cap ~1200). **Pending:** dedicated paginated endpoint with `nodeType` filter per spec `knowledge.nodesByType` pattern. |
| §9.3 | Nearest across K regions (`knowledge.neighborsInNearestRegions`) | **Partial** | `expandNearestKnowledgeRegions` used inside hybrid path only. **Pending:** standalone API; region ranking needs region centroid/summary embeddings (regions typically lack `memEmbedding`). |
| §9.3 | Type-filtered search with sources (`knowledge.nodesByType`) | **Pending** | `listNodesInSpace` supports `nodeTypes` in repo but no public query API returns matching nodes plus linked source nodes for citation. |

---

## §10 — Knowledge activations

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §10.1 | Knowledge triggers (budgeted, schema-declared) | **Pending** | No trigger schema, runtime evaluator, or budget enforcement (`maxRounds`, `maxDynamicQueries`, `maxExtraNodes`). Required for contextual activation beyond static profile caps. |
| §10.2 | Regional activation confined to same `regionId` | **Pending** | Graph BFS expands along any connected edge regardless of `regionId`. **Pending:** intra-region-first expansion strategy per spec §10.2. |
| §10.3 | Cross-region via `nearestRegions` | **Partial** | `nearest-regions.ts` expands into K additional regions during hybrid retrieval. **Pending:** standalone API and bridge-edge-based cross-region path. |
| §10.3 | Cross-region via bridge edges (`see_also`, `dependency`) | **Pending** | Bridge edge types not minted. Cross-region expansion cannot traverse non-topical links. |
| §10.4 | Gap-driven activation from `knowledge_gap` neighbors | **Pending** | No `knowledge_gap` nodes and no planner logic to fetch bridging facts when gaps neighbor high-confidence answers. |

---

## §11 — Explainability and artifacts

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §11 | `KnowledgeQueryPlan` persisted | **Partial** | `knowledgeQueryPlanSchema` defined and persisted. **Pending:** full plan artifact matching spec §11 field set. |
| §11 | `queryClassification`, `resolvedProfileId`, `profileMergeChain` in trace | **Complete** | Recorded in plan and returned in KaaS API response per spec §9.1 determinism requirements. |
| §11 | Seed ids, expanded ids, trigger ids fired | **Partial** | Trace includes `hybrid.vectorSeedCount` and `activatedChunkNodeIds`. **Pending:** explicit seed id list, full expanded id list, and trigger/dynamic-query ids. |
| §11 | Provenance chain from derived node to source | **Pending** | No traversal from derived node → `source_chunk` / `source_document` in query response or trace. Required for defensible grounding. |
| §11 | `planId` in query response | **Partial** | `traceId` returned instead of `planId`. **Pending:** align naming and expose plan artifact id for audit replay. |

---

## §12 — Tenant management and governance

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §12 | KG dashboard (overview, query, region, node) | **Partial** | Dashboard at `/knowledge-graph` with overview, query, region detail, node detail pages. **Pending:** curator tools, HITL review queue, and schema editor UI. |
| §12 | Publication gating via quality gates | **Complete** | Quality gate processor + `kaas-publication-service` block publication when required processors incomplete or collection empty. |
| §12 | HITL for low-confidence RE (`humanReviewBelow`) | **Pending** | Threshold in schema only. **Pending:** review queue, approval workflow, and blocking publication for unreviewed low-confidence edges. |
| §12 | Mem → Knowledge promotion (approval, audit) | **Pending** | No promotion path from conversational memory into organizational knowledge with tenant approval modes. |
| §12 | Tenant-configurable derivation packs and detection frequency | **Partial** | Schema overrides via env JSON. **Pending:** tenant admin UI for enabled node types, derivation packs, NER models, and region detection schedule. |

---

## §13 — Performance and SLO classes

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §13 | Top-n index query without classification (**10 ms** / **≤ 50 ms** large corpora) | **Pending** | Spec §13: HNSW ANN over full authorized corpus. **Current:** `findMany` + in-memory cosine with `take: max(100, topK*20)` — misses chunks and cannot meet 10–50 ms targets. **Pending:** pgvector HNSW index, tenant partitions, bounded `ef`/`M`. |
| §13 | Top-n with classification (**300–500 ms**) | **Partial** | G5 profile resolution runs before seeding. **Pending:** isolated SLO path measurement; classifier latency budget; index-only vs classified dashboards. |
| §13 | Region aggregate consult (**≤ 50 ms**) | **Pending** | No cache layer for `community_summary` / regional digests. Spec §13: Redis fetch + optional digest cache for routing guidance. |
| §13 | Hybrid retrieval at depth 3 (**300–500 ms**); larger bounds sub-second–low second | **Partial** | Hard caps on `triggerDepth`, `maxGraphNodes`, `nearestRegions` enforced. **Pending:** SLO monitoring per path, trigger-round ceilings, load testing at scale against §13 envelopes. |
| §13 | Full community detection / schema sweep (async minutes–hours) | **Pending** | Unchanged async batch expectation. Community detection and schema sweeps not implemented. |
| §13 | Degraded-read semantics surfaced to caller | **Partial** | `degradedRead` and `publicationBlocked` flags in KaaS response when gates fail or graph is stale. **Pending:** explicit "partial graph freshness" messaging with provenance policy enforcement. |

---

## §14 — Security, privacy, and compliance

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §14 | AuthZ at query on every node | **Complete** | KaaS authz service resolves and enforces scope before retrieval; post-filter on results. |
| §14 | PII / retention classes on nodes | **Partial** | `policy.piiClass` defaults to `none` on minted nodes. **Pending:** propagate from ingest classification, retention class, and access tier per source document policy. |
| §14 | DeId / ReId with UUID mapping table (ingest transform) | **Complete** | `deid-transform.ts` and `deid-llm-assist.ts` generate UUID-based tokens; mappings persisted in `AskbIngestDeidMapping`; re-id via `ingest-transform-service.ts` and `POST /api/ingest/reidentify`. |
| §14 | KG processors consuming `piiMasking` schema | **Pending** | `kgPiiMaskingSchema` defined but graph processors do not read or enforce it during projection. De-id happens in transform pipeline only. |
| §14 | Re-identification in dashboard display | **Partial** | Node/region pages may show `<PII_LLM_*>` tokens in summaries. **Pending:** re-id pass before display or explicit "masked" indicator with curator-only reveal. |
| §14 | Suppression workflow compatibility | **Pending** | `suppressUntil` exists on policy schema. **Pending:** suppression workflow, query-time suppression counts in trace, and safe default (no leakage). |
| §14 | Export / delete by tenant (beyond graph clear) | **Pending** | `clearTenantGraph` supports reconstruct-only clear. **Pending:** GDPR-style export/delete by tenant and data subject with audit trail. |

---

## §16 — Acceptance criteria (design-level)

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| §16 | Schema version changes without rewriting every node payload | **Partial** | Nodes carry `schemaVersion` for payload schema. **Pending:** sweep jobs to reproject derivations and indexes on schema bump without rewriting source nodes. |
| §16 | NER/RE fully declared in schema, not hard-coded per connector | **Partial** | Schema-driven with env defaults. **Pending:** per-connector schema overrides and no hard-coded extractor paths in processors. |
| §16 | Hybrid = top-n + activation with depth/breadth limits and trace | **Partial** | Hybrid and trace work. **Pending:** `minHop`/`maxHop` breadth enforcement in graph activation and full trace field set. |
| §16 | Classification → profile after authZ, before seeding, in trace | **Complete** | Deterministic ordering in `runKaasQuery`; trace records classification and profile merge chain. |
| §16 | Neighbors in region, region listing, K-nearest regions, type-filtered search | **Partial** | Hybrid embeds K-region expansion; region API lists members. **Pending:** three of four dedicated APIs from spec §9.3. |
| §16 | Regions as GraphRAG communities with summaries, digests, bridges | **Partial** | Per-doc regions + `community_summary` on ingest. **Pending:** community detection, `regional_learnings`/`regional_insights`, and cross-region bridges. |
| §16 | Knowledge triggers and gap-driven expansion within budgets | **Pending** | Neither triggers nor gap nodes exist. Full spec §10 and §16 criterion unmet. |

---

## Tests and verification

| Section | Scope | Status | Description |
|---------|-------|--------|-------------|
| Tests | Schema, authz, classification, profile unit tests | **Complete** | `packages/lib/src/gentic/kg/*.test.ts` — 9+ unit tests covering schema, authz, classification, profile resolution. |
| Tests | Hybrid retrieval and graph activation unit tests | **Complete** | `retrieval/hybrid-retrieval.test.ts`, `graph-activation` coverage. |
| Tests | Processor unit tests | **Partial** | `graph-project.test.ts`, `ner-re-sanitize.test.ts`. **Pending:** unit tests for regions, link-inference, quality-gate, and LLM derivation paths with mocks. |
| Tests | Integration: schema-driven runtime, pipeline, reconstruct | **Complete** | `knowledge-graph-schema-runtime.integration.test.ts`, `knowledge-graph-pipeline.integration.test.ts`, reconstruct tests. |
| Tests | KaaS smoke and authz tests | **Complete** | `kaas-pipeline-smoke.test.ts`, `kaas-query-authz-service.test.ts`. |
| Tests | WM catalog includes KG workflow keys | **Complete** | `system-workflow-catalog.test.ts` verifies K0–K5 and reconstruct keys registered. |
| Tests | Triggers, neighbor APIs, Leiden, schema sweeps, HNSW | **Pending** | No tests for spec-advanced features because features are not implemented. Add when features land. |

---

## Priority backlog (recommended order)

| Priority | Scope | Status | Description |
|----------|-------|--------|-------------|
| P0 | Deploy and validate LLM processors (`graph-project`, `regions`, `ner-re`) in production `knowledge-source` | **Partial** | LLM calls wired locally with Gemini JSON prompts and heuristic fallback. **Pending:** deploy to prod `knowledge-source`, verify on fresh crawl, and confirm `llmApplied` metadata on nodes. |
| P0 | Fix region API `nodeType` mismatch (`region` vs `knowledge_region`) | **Pending** | `region/[id]/route.ts` and `overview/route.ts` filter `nodeType === 'region'` but processors mint `knowledge_region`. Nearby regions list is empty/incorrect until fixed. |
| P1 | Complete derivation ontology (`learnings`, `application`, `questions_answered`, `knowledge_gap`) | **Pending** | Add schema defaults, LLM prompts, and graph-project execution for remaining spec node types. Prerequisite for regional digests and gap triggers. |
| P1 | Regional digests (`regional_learnings`, `regional_insights`) | **Pending** | Materialize region-scoped digest nodes from member `learnings` / `insight` nodes. Wire to region dashboard right column and planner step 4. |
| P1 | Community detection workflow (replace per-document region shortcut) | **Pending** | Async batch workflow (Leiden/Louvain) assigning `regionId` across documents; refresh aggregates on detection run completion. |
| P2 | Dedicated query APIs (§9.3: neighbors in region, K-nearest regions, type-filtered search) | **Pending** | Expose `knowledge.neighborsInRegion`, `knowledge.neighborsInNearestRegions`, `knowledge.nodesByType` as HTTP routes with authZ and trace. |
| P2 | Knowledge triggers and gap-driven activation | **Pending** | Add trigger schema, planner evaluator with budgets, and gap-node-driven secondary retrieval per §10. |
| P2 | HNSW / ANN index over graph node embeddings | **Pending** | Build tenant-partitioned ANN index; optional per-region partitions; wire seeding to graph embeddings instead of pgvector-only path. |
| P3 | Schema sweeps for `onSchemaSweep` / migration replay | **Pending** | Checkpointed resumable sweep on schema version change with dry-run impact counts. Uses `onSchemaSweep` trigger already in schema. |
| P3 | Update / delete / supersession lifecycle workflows | **Pending** | Workflows for document version change (`superseded_by`), tombstone/delete cascade, and legal hold per §8.2–§8.3. |

---

## Related documents

| Document | Relationship |
|----------|----------------|
| [`Askable-Knowledge-Graph-Design-Specification.md`](./Askable-Knowledge-Graph-Design-Specification.md) | Normative design contract |
| [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) | Phase 1 delivery plan |
| [`README-INGESTION-KG-RUNBOOK.md`](../../../../knowledge-source/README-INGESTION-KG-RUNBOOK.md) | Operational runbook for ingest and KG |
