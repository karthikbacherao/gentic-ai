# B7 Agent Execution Runtime Architecture — Detailed Design

## A) Introduction and scope

This design document specifies implementation-level architecture for **Part B7** agent execution runtime: control-plane/data-plane boundaries, agent file-system semantics, execution-environment guardrails, and pod-topology isolation for super/system/worker roles.

### Scope

In scope:

- control-plane payload contracts and delivery guarantees;
- data-plane storage and reference semantics for large artifacts;
- agent file-system abstraction for memory/knowledge mutation paths;
- capability-level guardrails for tool/API execution boundaries;
- pod-class isolation and ingress constraints for runtime roles.

Out of scope:

- workflow authoring and orchestration intent semantics (`B5`, `B6`);
- ingestion connector internals (`B8`);
- multimodal channel orchestration (`B9`).

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B5` Workflow architecture | Internal | Defines workflow semantics consumed by execution runtime |
| `Part B6` Workflow orchestration runtime architecture | Internal | Provides control directives, scheduling, and transition authority |
| `Part B3` Agent memory architecture | Internal | Memory update/read boundaries over runtime storage abstractions |
| `Part B4` Organizational knowledge architecture | Internal | Knowledge retrieval artifact constraints and authorization scope |
| `Part B8` Knowledge and ingestion architecture | Internal | Producers of data-plane artifacts and indexing payloads |
| `Part C` Security/Compliance/Observability | Cross-cutting | Isolation, audit, and evidence requirements |

## C) Core design

### C1. Control-plane/data-plane separation as a hard boundary

#### Design choice

Control plane carries small metadata and references only; data plane handles bulk artifacts and high-throughput payload flows.

#### Rationale

Prevents orchestration degradation under large payload load.

### C2. Agent file system as mutation chokepoint

#### Design choice

All memory/knowledge mutations traverse a file-system abstraction with CRUD/append semantics, lineage capture, and policy enforcement.

#### Rationale

Centralizes auditability and prevents uncontrolled write paths.

### C3. Runtime guardrail levels

#### Design choice

Enforce four progressive capability levels (read; read+append; read+modify; broad operations with destructive restrictions) at runtime checks.

#### Rationale

Supports least privilege with controlled escalation.

### C4. Pod topology isolation

#### Design choice

Use super/system/worker pod classes with explicit ingress and identity boundaries.

#### Rationale

Reduces blast radius and prevents privilege bleed across runtime roles.

## D) Design specifications

### D1. Control message contract

| Field | Notes |
|-------|-------|
| `tenantId` | Mandatory tenancy scope |
| `workflowInstanceId` | Execution correlation |
| `stepId` | Step-level state control |
| `actionType` | start/pause/resume/cancel/retry |
| `artifactRefs` | Data-plane references only |
| `policySnapshotRef` | Deterministic authorization context |

### D2. Guardrail levels

| Level | Allowed external operations |
|-------|-----------------------------|
| 1 | Read only |
| 2 | Read + append |
| 3 | Read + modify (bounded policy) |
| 4 | Broad operational scope; destructive operations restricted by policy |

### D3. Pod role matrix

| Pod role | Core responsibilities | External ingress |
|----------|------------------------|------------------|
| Super pods | Entry, orchestration interfaces, monitors/schedulers | Allowed (controlled) |
| System pods | Platform/system workflows and privileged jobs | Disallowed |
| Worker pods | Tenant/application workflow workers | Disallowed |

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Basic control/data split, Level 1/2 guardrails, lightweight FS semantics | Control traffic stable under workload and auditable |
| **Phase 2** | Append-oriented FS backing, Level 3 controls, hardened pod isolation policies | Mutation lineage and privilege boundaries consistently enforced |
| **Phase 3** | Distributed unified namespace FS, advanced Level 4 governance controls | High-throughput runtime remains isolated, replayable, and policy-bounded |

---

## Design notes and deferred decisions

- Final control-plane payload size limits require production profiling.
- Distributed FS consistency model (strong vs session/causal) requires dedicated ADR.
- Cross-region data-plane replication and residency policies depend on compliance posture by tenant.
