# B1 Agent Definitions and Governance — Detailed Design

## A) Introduction and scope

This design document defines how the `Part B1` architecture section is implemented for Askable by Gentic. It translates architectural requirements for agent definitions, value-set governance, judgment traceability, and Agents as a Service control surfaces into concrete design specifications.

### Scope

In scope:

- design of agent definition model and versioning;
- lifecycle and governance workflows for agent registration, update, activation, suspension, and retirement;
- design for thought/action/reasoning/judgment trace capture;
- design for explainability and execution-log correlation in Agents as a Service;
- design for policy and capability binding validation paths.

Out of scope:

- workflow engine internals;
- memory retrieval algorithm implementation;
- model provider-specific runtime behavior optimization;
- non-agent subsystems except where interface contracts are required.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B2` Agent memory architecture | Internal architectural dependency | Supplies memory identity and retrieval boundaries used by agent definitions |
| `Part B5` Workflow architecture | Internal architectural dependency | Provides workflow binding contract for agent task execution |
| `Part B4` Runtime execution architecture | Internal architectural dependency | Enforces policy, capability levels, and execution isolation |
| `Part C` Security and safety | Cross-cutting dependency | Defines identity, access, and safety controls for agent lifecycle operations |
| `Part C` Compliance | Cross-cutting dependency | Defines retention, audit, and evidentiary obligations |
| `Part C` Responsible AI and explainability | Cross-cutting dependency | Defines explainability artifact and escalation obligations |
| Identity and tenant services | Platform service dependency | Resolves actor identity and tenant scope for change and execution control |
| Eventing and observability infrastructure | Platform service dependency | Carries auditable state-change and execution events |

## C) Core design

### C1. Versioned definition registry as the source of truth

#### Design choice
Use a versioned definition registry as the authoritative source for all agent configuration artifacts.

#### Rationale
This provides deterministic resolution of behavior, repeatability across environments, and auditable change lineage. It also prevents hidden runtime overrides from becoming a governance blind spot.

### C2. Value-set policy binding before capability activation

#### Design choice
Agent activation must run through a policy-then-capability compilation pass before the definition is marked executable.

#### Rationale
Capabilities cannot be trusted without validated policy envelope. This enforces architectural invariants and limits unsafe tool invocation paths.

### C3. Thought and judgment traces as first-class design outputs

#### Design choice
Design event contracts where thought intent, reasoning evidence references, actions, and judgment outcomes are emitted as typed artifacts.

#### Rationale
Governance, compliance, and production debugging require durable attribution. Treating traces as optional logs creates audit gaps and weakens explainability guarantees.

### C3.1 Agent thoughts (thought guidance) with configurable reasoning budgets

#### Design choice
Enable thought generation by default for eligible execution modes, controlled by a budgetable configuration profile (for example token/time/step envelope). Introduce a versioned `ThoughtGuidance` artifact that can be authored by administrators and bound to agent definitions, sessions, or workflow steps.

#### Rationale
Default thought traces support explainability and incident replay, while budget controls prevent unbounded cost or latency impact. Versioned guidance ensures changes to reasoning behavior are attributable and reviewable.

### C3.2 Agent decisions with configurable policy dimensions

#### Design choice
Persist material decisions as structured `AgentDecisionRecord` artifacts with policy snapshot references and evidence links. Support configurable decision policies as external bindings, so business-controlled dimensions can be changed without bypassing governance workflows.

#### Rationale
Differential user outcomes require deterministic auditability and policy attribution. Externalized decision policies allow safe configurability while preserving change control and rollback paths.

### C3.3 Self-learning controls and `.learnings` namespace

#### Design choice
Store self-learning outputs in a dedicated `.learnings` namespace, visible to authorized Askable/Gentic administrators and scoped by tenant policy. Gate auto-learning and promotion paths behind policy checks and regional constraints, with approval workflows for restricted categories.

#### Rationale
Learning that is not externally inspectable weakens governance and compliance posture. A dedicated namespace keeps learned state explicit, attributable, and reversible.

### C4. Agents as a Service control-plane separation

#### Design choice
Expose agent lifecycle and governance APIs in a dedicated service boundary, separated from runtime data-plane execution paths.

#### Rationale
Control-plane stability and authorization must not be coupled to runtime throughput spikes. This separation also simplifies privilege boundaries and incident isolation.

### C5. Time-weighted retrievers to accommodate recency (interface constraint)

#### Design choice
Definitions carry retrieval preference metadata (for example recency sensitivity and evidence strictness), while retrieval implementation remains in memory/knowledge subsystems.

#### Rationale
Agent behavior must remain configurable without embedding retrieval algorithms in the definition subsystem. This keeps architecture decoupled and future-proof.

### C6. Data transformers to build relational links and preserve privacy (governance hook)

#### Design choice
Agent definition and governance events include metadata contracts required by downstream transformers to enforce privacy tags and relational lineage.

#### Rationale
Linking governance metadata with transformation pipelines ensures explainability and compliance proofs remain reconstructable across subsystem boundaries.

## D) Design specifications

### D1. Data structures

#### D1.1 AgentDefinition

| Field | Type | Notes |
|-------|------|-------|
| `agentId` | string | Stable unique identifier |
| `tenantId` | string | Mandatory tenancy boundary |
| `agentType` | enum | Application, System, Supervisor, Knowledge, Operations |
| `version` | semantic version | Immutable per stored revision |
| `status` | enum | Draft, Active, Suspended, Retired |
| `roleBinding` | object ref | Links role template and overrides |
| `policyBinding` | object ref | Links policy sets and constraints |
| `traitProfile` | object ref | Behavioral profile attachment |
| `capabilitySet` | object ref | Tools and workflow permissions envelope |
| `explainabilityProfile` | object ref | Required trace depth and evidence policy |
| `createdBy` / `updatedBy` | actor ref | Human/system attribution |
| `createdAt` / `updatedAt` | timestamp | Lifecycle audit fields |

#### D1.2 GovernancePolicyBinding

| Field | Type | Notes |
|-------|------|-------|
| `bindingId` | string | Unique binding id |
| `tenantId` | string | Enforced tenancy |
| `policyVersion` | string | Immutable policy snapshot |
| `capabilityLevel` | enum | Capability envelope (L1-L4 reference) |
| `riskClass` | enum | Low, medium, high, restricted |
| `escalationPolicyRef` | ref | Human/supervisor escalation path |
| `effectiveFrom` / `effectiveTo` | timestamp | Time-bounded control support |

#### D1.3 AgentDecisionRecord

| Field | Type | Notes |
|-------|------|-------|
| `decisionId` | string | Unique decision artifact id |
| `agentId` | string | Source agent |
| `tenantId` | string | Tenant context |
| `sessionId` / `workflowId` | string | Correlation fields |
| `decisionType` | enum | Branch, escalation, action-selection, suppression |
| `reasoningRefs` | array<ref> | Evidence pointers only; no raw sensitive payload required |
| `policyEvaluationRefs` | array<ref> | Applied policy snapshots |
| `outcome` | object | Decision result |
| `timestamp` | timestamp | Ordering and audit |

#### D1.4 ThoughtGuidance

| Field | Type | Notes |
|-------|------|-------|
| `guidanceId` | string | Unique guidance artifact id |
| `tenantId` | string | Tenant boundary |
| `version` | semantic version | Immutable guidance revision |
| `scope` | enum | Agent-level, session-level, workflow-step-level |
| `contentRef` | ref | Pointer to guidance content payload |
| `policyRefs` | array<ref> | Policies governing applicability |
| `createdBy` / `updatedBy` | actor ref | Author attribution |
| `effectiveFrom` / `effectiveTo` | timestamp | Time-bounded behavior control |

#### D1.5 ThoughtTraceRecord

| Field | Type | Notes |
|-------|------|-------|
| `traceId` | string | Unique trace id |
| `agentId` | string | Source agent |
| `tenantId` | string | Tenant context |
| `sessionId` / `workflowStepId` | string | Correlation context |
| `guidanceVersionRef` | ref | Guidance active at trace time |
| `budgetProfileRef` | ref | Applied thought budget profile |
| `reasoningRefs` | array<ref> | Evidence pointers for trace replay |
| `timestamp` | timestamp | Ordering and retention lifecycle |

#### D1.6 LearningEntry (`.learnings`)

| Field | Type | Notes |
|-------|------|-------|
| `learningId` | string | Unique learning entry id |
| `tenantId` | string | Tenant scope |
| `agentId` | string | Agent that produced learning |
| `learningType` | enum | Preference, correction, pattern, policy-suggested update |
| `sourceRefs` | array<ref> | Conversation/doc/aggregate pointers |
| `reasoningRefs` | array<ref> | Why this learning was formed |
| `approvalState` | enum | Auto-accepted, pending-review, approved, rejected |
| `regionalConstraintTag` | array<string> | Compliance constraint labels |
| `createdAt` | timestamp | Audit and retention anchor |

### D2. System design

### D2.1 Logical components

| Component | Responsibility | Boundary notes |
|-----------|----------------|----------------|
| Definition Registry | Stores immutable versions of agent definitions | Source of truth for active definitions |
| Definition Compiler | Validates and compiles policy+capability envelope | Rejects invalid/incompatible definitions |
| Governance Controller | Manages lifecycle transitions and approvals | Tenant-scoped and role-gated |
| Explainability Emitter | Produces structured decision/trace artifacts | Emits to observability + audit sinks |
| Execution Log Correlator | Correlates runtime logs with definition versions | Enables root-cause and governance replay |

### D2.2 Lifecycle state transitions

`Draft -> Validated -> Approved -> Active -> Suspended -> Retired`

Transition rules:

- Must enforce actor authorization on each transition.
- Must produce immutable transition events.
- Must preserve backward traceability to prior version.
- Must block activation when policy-capability validation fails.

### D3. Component interactions

### D3.1 Registration and activation flow

1. Operator submits new `AgentDefinition` draft.
2. Definition Compiler validates schema, policy bindings, and capability envelope.
3. Governance Controller applies approval policy.
4. On approval, registry stores immutable version and marks as `Active`.
5. Runtime consumes active version pointer.
6. Explainability Emitter and Correlator record activation event for audit.

### D3.2 Runtime decision trace flow

1. Runtime executes action under resolved active definition version.
2. Policy gate evaluates action request.
3. Decision artifact is generated with evidence and policy references.
4. Execution log event is emitted with correlation ids.
5. Observability and audit sinks receive normalized events.

### D3.2a Thought guidance and thought trace flow

1. Runtime resolves active `ThoughtGuidance` artifact for current scope.
2. Budget profile is evaluated (token/time/step envelope).
3. Thought trace is generated and linked to session/workflow context.
4. Trace stores `guidanceVersionRef` and evidence references.
5. Correlated events are emitted to explainability and audit sinks.

### D3.2b Learning capture and governance flow

1. Post-execution processor evaluates candidate learning signals.
2. Candidate learning entry is written to `.learnings` namespace with source and reasoning refs.
3. Policy engine determines auto-accept vs approval-required path.
4. On approval/rejection, state transitions are logged immutably.
5. Approved learning becomes eligible for future agent behavior conditioning under scope rules.

### D3.3 Suspension and rollback flow

1. Governance trigger marks an active definition as `Suspended`.
2. Runtime blocks further new executions for that version.
3. If rollback is approved, previous valid version is promoted as active.
4. Rollback events are linked to incident/case reference for compliance.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Definition Registry v1, schema validation, basic lifecycle (`Draft/Active/Suspended`), tenant-scoped agent taxonomy support, baseline execution logs and decision trace artifacts | Active definitions are versioned and auditable; invalid policy-capability combinations are rejected |
| **Phase 2** | Governance approvals, full lifecycle states, explainability profile controls, correlation across workflow/session/runtime, supervisor escalation pathways | Governance decisions are traceable end-to-end; decision artifacts reconstruct major branches reliably |
| **Phase 3** | Advanced policy simulation, compatibility checks across version upgrades, rollback automation, richer audit replay and compliance export bundles | Safe evolution and rollback are deterministic; audit exports satisfy compliance evidence requirements |

---

## Design notes and deferred decisions

- Final serialization formats and storage-engine choices are intentionally deferred.
- Exact API contracts are deferred until the platform-wide design doc structure is finalized.
- Cross-subsystem schema versioning policy (global vs per-subsystem cadence) remains open and must be finalized with architecture governance.
