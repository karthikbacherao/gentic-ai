# B6 Workflow Orchestration Runtime Architecture — Detailed Design

## A) Introduction and scope

This design document specifies implementation-level architecture for **Part B6** workflow orchestration runtime: multi-actor coordination, low-latency communication contracts, durable transition semantics, and scheduling boundaries.

### Scope

In scope:

- agent orchestrator role and phase-gated autonomy capabilities;
- inter-agent messaging and pub/sub contracts for low-latency orchestration;
- durable execution state transitions and replay/idempotency behavior;
- scheduler semantics for deferred and recurring tasks;
- orchestration-facing observability and control contracts.

Out of scope:

- agent definition authoring schema (`B1`);
- workflow authoring grammar and business playbook semantics (`B5`);
- deep ingestion connector design (`B8`);
- legal interpretation of compliance controls (captured in Part C).

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B1` Agents | Internal | Identity, role, tool-allowlist boundaries |
| `Part B2` Guardrails | Internal | Runtime policy enforcement and escalation controls |
| `Part B3` Agent memory | Internal | Memory updates and retrieval context propagation |
| `Part B4` Organizational knowledge | Internal | Knowledge access scopes and graph retrieval boundaries |
| `Part B5` Workflow architecture | Internal | Workflow instance lifecycle and orchestration contracts |
| `Part B7` Agent execution runtime architecture | Internal | Runtime substrate, control/data-plane boundaries, and execution isolation |
| `Part B8` Knowledge and ingestion | Internal | Artifact and connector data-plane producers |
| `Part C` Security/Compliance/Observability | Cross-cutting | Tenant isolation, audit evidence, trace obligations |
| `apps/askable/WORKFLOW_ENGINE_ARCHITECTURE.md` | Repository reference | Engine-level execution model details |

## C) Core design

### C1. Orchestrator as a phase-gated control authority

#### Design choice

Implement orchestrator behavior with policy-gated capability tiers aligned to product phases (trigger/monitor -> advisory actions -> adaptive delegation and dynamic spawning).

#### Rationale

Provides controlled autonomy growth while preserving blast-radius containment.

### C2. Dual communication model (command + event)

#### Design choice

Use deterministic command channels for execution directives and pub/sub event channels for state fan-out, telemetry, and coordination notifications.

#### Rationale

Separates critical path control from high-volume observer traffic.

### C3. Strict control/data plane split

#### Design choice

Control plane carries bounded metadata and references only; data plane stores and serves large artifacts through high-throughput storage boundaries with explicit reference resolution.

#### Rationale

Prevents payload bloat from degrading orchestration latency.

### C4. Durable state and replay

#### Design choice

Persist every transition as an append event with idempotency keys and checkpoint refs; rehydration reconstructs instance state without in-memory assumptions.

#### Rationale

Ensures restart safety and reproducible audits.

### C5. File-system abstraction for memory/knowledge mutation

#### Design choice

Enforce all memory and knowledge writes through an agent file-system contract with CRUD semantics, version lineage, and append-compatible phase evolution.

#### Rationale

Creates a single policy/audit chokepoint for mutable artifacts.

## D) Design specifications

### D1. Control message contract (logical)

| Field | Notes |
|-------|-------|
| `tenantId` | Mandatory identity scope |
| `workflowInstanceId` | Durable execution correlation |
| `taskId` | Scheduler and business-task binding |
| `stepId` | Step-level state control |
| `action` | start/pause/resume/cancel/retry/escalate |
| `dataRefs` | References only, no large payloads |
| `policySnapshotRef` | Enforcement determinism |

### D2. Runtime guardrail levels

| Level | External access posture |
|-------|------------------------|
| 1 | Read only |
| 2 | Read + append |
| 3 | Read + modify (bounded) |
| 4 | Broad operational scope with destructive restrictions by policy |

### D3. Pod role responsibilities

| Pod role | Responsibility | External reachability |
|----------|----------------|-----------------------|
| Super pods | Orchestrator, monitor, schedulers, ingress control | Yes (controlled ingress only) |
| System pods | Platform/system workflow agents | No direct public ingress |
| Worker pods | Tenant/application workflow execution | No direct public ingress |

### D4. Scheduler semantics

- tenant-local timezone handling;
- dedupe keys for recurring schedules;
- retry windows and max deferral;
- cancellation and override with audit reasons.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Trigger/monitor orchestration, bounded command/event model, Level-1/2 guardrails, basic scheduler | Stable low-latency control path with durable transitions |
| **Phase 2** | Advisory orchestrator actions, append-oriented FS backing, richer pub/sub telemetry, recurring scheduling hardening | Suggested-action loops auditable and policy-bounded |
| **Phase 3** | Adaptive orchestration, autonomous scoped spawning/delegation, distributed unified namespace FS, advanced interrupt recovery | Dynamic execution remains tenant-safe and replayable |

---

## Design notes and deferred decisions

- Final numeric control-plane payload limits and latency SLOs are pending workload profiling.
- Transport selection (Kafka-compatible log vs alternative low-latency broker) is implementation-dependent.
- Namespace and consistency model for distributed agent FS in Phase 3 requires dedicated ADRs.
