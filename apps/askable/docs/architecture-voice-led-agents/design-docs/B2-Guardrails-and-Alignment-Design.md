# B2 Guardrails and Alignment — Detailed Design

## A) Introduction and scope

This design document defines how guardrails and alignment are implemented as first-class platform capabilities in Askable by Gentic. It operationalizes principle alignment, value alignment, cultural alignment, unacceptable-behavior boundaries, and escalation logic for agentic workflows.

### Scope

In scope:

- alignment profile model and versioning;
- guardrail policy model, strictness tiers, and custom rules;
- runtime enforcement flow for pre-action, pre-response, and escalation;
- decision trace linkage to principles, values, and alignment parameters;
- organization-facing governance controls for alignment expectations.

Out of scope:

- model fine-tuning implementation details;
- prompt template internals;
- non-alignment subsystems except for interface contracts.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B1` Agents and governance | Internal architectural dependency | Provides agent definition and decision trace hooks |
| `Part B5` Workflow architecture | Internal architectural dependency | Supplies workflow-stage enforcement boundaries |
| `Part B5` Runtime architecture | Internal architectural dependency | Hosts guardrail and alignment evaluators on execution paths |
| `Part C` Security and safety | Cross-cutting dependency | Defines hard deny classes and escalation obligations |
| `Part C` Compliance | Cross-cutting dependency | Defines regional and sensitive-context constraints |
| `Part C` Responsible AI | Cross-cutting dependency | Defines explainability and oversight requirements |
| Identity and policy services | Platform service dependency | Resolves tenant, role, region, and policy contexts |
| Observability/audit services | Platform service dependency | Persists enforcement and decision artifacts |

## C) Core design

### C1. Alignment profile as a versioned control artifact

#### Design choice
Represent organizational alignment expectations as versioned alignment profiles with scoped applicability (tenant, geography, audience, workflow class).

#### Rationale
Alignment behavior must be inspectable, reproducible, and change-controlled across releases.

### C2. Guardrails as enforceable boundaries, not advisory hints

#### Design choice
Implement guardrails as executable policy contracts with deny, rewrite, and escalate outcomes.

#### Rationale
Safety and unacceptable behavior constraints require deterministic enforcement, not optional guidance.

### C3. Multi-axis alignment evaluation

#### Design choice
Evaluate principle alignment, value alignment, and cultural alignment as separate but composable axes in runtime decisioning.

#### Rationale
Complex scenarios require explicit trade-off handling; collapsing all alignment into one score obscures reasoning.

### C4. Strictness model with custom extension hooks

#### Design choice
Provide low/medium/high strictness tiers plus organization-defined guardrail extensions.

#### Rationale
Teams need fast baseline controls and domain-specific precision without changing runtime architecture.

### C5. Human override and escalation as mandatory safety rails

#### Design choice
Embed supervisor/human escalation gates when confidence, risk, or policy breach thresholds are crossed.

#### Rationale
Alignment is incomplete without controlled handoff and accountable override rights.

## D) Design specifications

### D1. Data structures

#### D1.1 AlignmentProfile

| Field | Type | Notes |
|-------|------|-------|
| `profileId` | string | Unique profile id |
| `tenantId` | string | Tenant boundary |
| `version` | semantic version | Immutable profile version |
| `scope` | object | Geography/audience/workflow applicability |
| `principleRefs` | array<ref> | Linked principle definitions |
| `valueSetRef` | ref | Priority/value envelope |
| `culturalPolicyRef` | ref | Cultural appropriateness rules |
| `strictnessTier` | enum | Low, Medium, High |
| `customRuleRefs` | array<ref> | Org-specific rules |
| `effectiveFrom` / `effectiveTo` | timestamp | Time-bounded control |

#### D1.2 GuardrailRule

| Field | Type | Notes |
|-------|------|-------|
| `ruleId` | string | Unique guardrail id |
| `tenantId` | string | Tenant scope |
| `ruleClass` | enum | UnacceptableBehavior, SensitiveContext, Escalation, Disclosure |
| `conditionExprRef` | ref | Evaluatable policy condition |
| `action` | enum | Deny, Rewrite, Escalate, AllowWithTrace |
| `severity` | enum | Low, Medium, High, Critical |
| `auditTag` | string | Reporting and trace class |

#### D1.3 AlignmentDecisionRecord

| Field | Type | Notes |
|-------|------|-------|
| `decisionId` | string | Unique decision id |
| `agentId` | string | Actor agent |
| `sessionId` / `workflowStepId` | string | Correlation context |
| `alignmentProfileRef` | ref | Active alignment profile |
| `principleEvaluationRefs` | array<ref> | Principle checks |
| `valueEvaluationRefs` | array<ref> | Value-resolution checks |
| `culturalEvaluationRefs` | array<ref> | Cultural fit checks |
| `guardrailOutcome` | enum | Allow, Deny, Rewrite, Escalate |
| `timestamp` | timestamp | Audit ordering |

### D2. System design

### D2.1 Logical components

| Component | Responsibility | Boundary notes |
|-----------|----------------|----------------|
| Alignment Profile Registry | Stores and versions alignment profiles | Governance-controlled updates |
| Guardrail Policy Engine | Evaluates rules and returns enforceable outcomes | Must run before side effects |
| Alignment Evaluator | Computes principle/value/cultural checks | Emits structured evaluation artifacts |
| Escalation Router | Triggers human/supervisor handoff | Tenant and risk-class aware |
| Decision Trace Emitter | Persists alignment/guardrail decision events | Correlation across runtime and workflow |

### D2.2 Enforcement checkpoints

1. **Pre-retrieval checkpoint** — evaluate access and sensitive-context constraints.
2. **Pre-tool checkpoint** — evaluate side-effect and capability boundaries.
3. **Pre-response checkpoint** — evaluate user-visible alignment and cultural appropriateness.
4. **Pre-commit checkpoint** — evaluate irreversible action constraints.

### D3. Component interactions

### D3.1 Runtime alignment and guardrail flow

1. Runtime resolves active `AlignmentProfile` for context.
2. Alignment Evaluator runs principle/value/cultural checks.
3. Guardrail Policy Engine evaluates unacceptable conditions.
4. Outcome selected: allow, rewrite, deny, or escalate.
5. `AlignmentDecisionRecord` emitted for audit and explainability.

### D3.2 Escalation and override flow

1. Guardrail outcome returns `Escalate` for high-risk or uncertain path.
2. Escalation Router assigns supervisor or human endpoint.
3. Override action is captured with actor attribution.
4. Final outcome and rationale are persisted in trace records.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Alignment profile registry, baseline strictness tiers, core guardrail deny/escalate rules, decision trace emission | High-risk out-of-policy actions are blocked or escalated with traceability |
| **Phase 2** | Multi-axis alignment evaluator (principle/value/cultural), custom guardrail rule authoring, workflow-stage checkpoints | Differential-context decisions show profile-based behavior and audit artifacts |
| **Phase 3** | Advanced conflict resolution policies, simulation/testing harness for alignment profiles, adaptive policy governance with approval workflows | Organizations can safely evolve alignment expectations without runtime regressions |

---

## Design notes and deferred decisions

- Final rule-expression DSL and compiler are deferred.
- Conflict-resolution ordering between principle and value rules requires governance sign-off.
- Region-specific cultural parameter libraries are deferred to compliance/legal review.
