# Askable AgentMem - Phase 3 Graph Schema Design

| Field | Value |
|---|---|
| Status | Draft |
| Phase Tag | **Phase 3 Task** |
| Scope | Future-state memory graph schema and retrieval architecture |
| Depends on | Phase 1 AgentMem baseline (`Askable-Agent-Mem-Design-Specification.md`) |

## 1. Intent

This document captures the Phase 3 design direction to decouple memory facts from retrieval strategy by moving derived/activation behavior out of `MemNode` and into a versioned graph schema layer.

This is a forward design task and does not alter the Phase 1 memory design.

## 2. Why this change (Phase 3 rationale)

Embedding `derivedNodes` and activation configuration on each `MemNode` can create:

- duplicated/stale strategy state on nodes,
- larger node payloads and update churn,
- harder schema evolution when retrieval logic changes by role or region.

Phase 3 introduces a schema-first model where:

- `MemNode` stores durable factual state,
- `MemEdge` stores explicit relationships,
- `GraphSchema` drives derivation, activation, and suppression behavior.

## 3. Proposed Phase 3 architecture

### 3.1 Data graph (facts)

- `MemNode`: minimal canonical node record (identity, scope, content, policy, timestamps).
- `MemEdge`: first-class typed relationships between nodes (`derived_from`, `topic_related`, `outcome_link`, etc.).

No per-node embedded activation profiles in this model.

### 3.2 Schema graph (behavior)

`GraphSchema` (versioned, tenant-aware, role-aware) defines:

- node and edge type ontology,
- derivation rules,
- activation profiles (default + role-specific),
- contextual triggers,
- suppression policy bindings.

### 3.3 Runtime plan objects

At query time, retrieval compiles:

- `ActivationPlan` (effective strategy for this request),
- `ActivationTrace` (auditable explanation of seeds, expansions, suppressions).

This avoids persisting volatile activation behavior in each node.

## 4. Suggested structures (conceptual)

### 4.1 MemNode (lean)

```ts
type MemNode = {
  id: string;
  tenantId: string;
  userId: string; // reserved values allowed for collective/system
  spaceName: string;
  agentId?: string | null;
  nodeType: string;
  content: { text?: string; summary?: string; attributes?: Record<string, unknown> };
  tags: string[];
  source: { type: string; refId?: string; provenance?: string[] };
  policy: { piiClass: string; retentionClass: string; accessTier: string; suppressUntil?: string };
  stats?: { accessCount?: number; reinforcementScore?: number; qualityScore?: number };
  schemaVersion: string; // node schema version only
  createdAt: string;
  updatedAt: string;
  eventTime?: string;
};
```

### 4.2 MemEdge

```ts
type MemEdge = {
  id: string;
  tenantId: string;
  fromNodeId: string;
  toNodeId: string;
  edgeType: string;
  weight?: number;
  confidence?: number;
  createdBy: "workflow" | "ingestion" | "system";
  ruleId?: string;
  createdAt: string;
  validFrom?: string;
  validTo?: string;
};
```

### 4.3 GraphSchema (excerpt)

```ts
type GraphSchema = {
  id: string;
  tenantId: string;
  version: string;
  status: "draft" | "active" | "deprecated";
  activationProfiles: Array<{
    role: string;
    enabledTypes: Array<"topical" | "collective" | "outcome_focused" | "dynamic" | "contextual">;
    caps: { maxNodes?: number; depth?: number; fanout?: number };
  }>;
  contextTriggers: Array<{
    contextKey: string;
    match: string;
    activateRegions?: string[];
    contextualQueries?: string[];
  }>;
};
```

## 5. Retrieval complexity and cost notes

### 5.1 Key point

Parallel keyed reads reduce latency, but retrieving `N` facts is still `O(N)` in total work and payload.

### 5.2 Redis cost posture

- Single keyed read by id: near `O(1)` lookup.
- Last `N` facts using index + batched reads: `O(log M + N)` for index lookup + fetch path (`M` = total facts for user).
- All facts for a user: `O(M)` and payload-heavy.

### 5.3 Practical guidance

- default retrieval should be **last N facts** with hard limits,
- use pipelined `MGET`/`HMGET` style batching,
- reserve “all user facts” for export/debug workflows, not hot path.

## 6. Phase 3 task list

- [ ] Define and review `MemNode` lean schema (remove node-embedded activation/derived lists).
- [ ] Define `MemEdge` model and edge-type ontology.
- [ ] Build `GraphSchema` registry with versioning and activation profiles.
- [ ] Implement runtime `ActivationPlan` compiler.
- [ ] Implement `ActivationTrace` for audit/debug.
- [ ] Add schema rollout and rollback controls.
- [ ] Add schema sweep tooling for reprojection/reindex.
- [ ] Benchmark retrieval modes with schema-first design.
- [ ] Update operator dashboard to visualize schema version + activation traces.

## 7. Acceptance criteria (Phase 3)

- Schema change does not require rewriting every MemNode payload.
- Role/context activation changes roll out by schema version.
- Retrieval explainability references schema version + trace.
- Latency remains within target classes with explicit caps and degraded-read signaling.

## 8. Relationship to Phase 1

Phase 1 design remains authoritative for current implementation. This document is a Phase 3 evolution track and should be treated as additive future work.
