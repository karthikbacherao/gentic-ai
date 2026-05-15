# B5 Workflow Architecture — Detailed Design

**Normative Workflow Manager service design (APIs, Supabase + Redis persistence, K8s execution, parallelMap, HITL, Phase 1 checklist):** [`Askable-Workflow-Manager-Design-Specification.md`](./Askable-Workflow-Manager-Design-Specification.md). This B5 document remains the **platform workflow contract** (definitions, classes, processor, interrupts, WaaS boundaries).

**D1.2 (agentic tenant workflows):** compiled steps and the Redis dispatch envelope may carry catalog **`agentId`** + **`task`** (plus optional **`stepConfig`** / **`knowledgeScope`**); workers resolve skills and model presets via **`tryHydrateWmDispatchEnvelopeWithPackagedRegistries`** in **`@repo/lib/gentic/wm`** (see WM spec **§7.2** update in the normative document).

## A) Introduction and scope

This design document translates **Part B5** of the platform architecture into implementation-level choices for durable workflow execution: managed definitions, compilation to control flow, system versus tenant workflow classes, workflow processor behavior, step lifecycle (observe, explain, recover, interrupt), and the **Workflow as a Service** API and storage boundaries.

### Scope

In scope:

- definition artifact format (including Markdown-oriented managed workflows) and versioning;
- compilation pipeline (workflow processor) and step binding to executors and scopes;
- instance and step persistence, retry, idempotency keys, and compensation hooks;
- interrupt and resume protocols between system agents and the engine;
- observability event schema and correlation with `B6` runtime traces;
- integration contracts with memory post-processing (`B3`), knowledge jobs (`B4`), and ingestion (`B8`).

Out of scope:

- specific cloud queue products or host OS process models;
- LLM prompt content for individual agent steps;
- full duplication of `apps/askable/WORKFLOW_ENGINE_ARCHITECTURE.md` — that document remains the deep engine reference; this file binds **platform** contracts to it.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B1` Agents | Internal | Agent identity, tool allow lists, workflow attachments |
| `Part B3` Agent memory | Internal | Memory workflows, post-processing triggers |
| `Part B4` Organizational knowledge | Internal | Knowledge maintenance and graph jobs as system workflows |
| `Part B6` Runtime | Internal | Step execution, policy gates, data plane vs control plane |
| `Part B8` Knowledge and ingestion | Internal | Ingestion and connector orchestration |
| `Part B2` Guardrails | Internal | Step-level policy enforcement and approval modes |
| `Part C` Cross-cutting | Security, compliance, observability | Audit, retention, tenant isolation on definitions and instances |
| `WORKFLOW_ENGINE_ARCHITECTURE.md` | Repository reference | Engine semantics, state machines, implementation detail |

## C) Core design

### C1. Managed definitions as versioned artifacts

#### Design choice

Store workflow source as **tenant- or platform-scoped artifacts** with immutable version ids; compilation produces a **canonical control-flow representation** cached per `(definitionVersion, policySnapshotHash)`.

#### Rationale

Separates “what business wrote” from “what engine runs,” enabling audit and safe rollback.

### C2. Workflow processor agent

#### Design choice

Implement compilation as a **privileged system path** (conceptually the **workflow processor agent**) that outputs a **step graph** with: `stepId`, `executorBinding`, `allowedKnowledgeRefs`, `allowedToolRefs`, `retryPolicyRef`, `timeoutBudget`, `idempotencyKeyTemplate`.

#### Rationale

Keeps scope projection explicit per step and reviewable.

### C3. Execution state envelope

#### Design choice

Mandatory envelope fields: `tenantId`, `workflowInstanceId`, `taskId`, `agentId` (or role id), `knowledgeSourceScope`, `correlationId`, `definitionVersion`, `policySnapshotRefs`.

#### Rationale

Matches architecture requirement for attribution and authZ projection at every step.

### C4. Interrupt and system supervision

#### Design choice

Model **interrupt** as a **durable control message** on the instance; engine transitions step to `interrupted` with reason code; resume requires explicit transition or timeout-driven branch per definition.

#### Rationale

Avoids racey in-memory cancellation only; preserves auditability.

## D) Design specifications

### D1. Workflow instance record (logical)

| Field | Notes |
|-------|-------|
| `instanceId` | Stable id |
| `definitionRef` + `definitionVersion` | Source binding |
| `status` | `pending`, `running`, `completed`, `failed`, `interrupted`, `compensating` |
| `currentStepId` / `stepHistory` | For replay and explainability |
| `inputPayloadRef` | Bounded input handle |
| `auditTrailRef` | Immutable append log or equivalent |

### D2. Component responsibilities

| Component | Responsibility |
|-----------|----------------|
| Definition registry | CRUD, versioning, diff, publish |
| Workflow processor | Compile MD/source → control flow |
| Workflow engine | Schedule steps, retries, timeouts |
| System agent adapters | Execute step classes (memory, knowledge, ingestion) |
| Workflow as a Service API | Start, status, interrupt, list, export audit views |

### D3. Interaction sketch

1. Admin publishes **agent workflow** definition; registry assigns version.
2. Processor compiles; failures are surfaced to author with line/step mapping.
3. Runtime (`B6`) starts instance with envelope; engine schedules step 1.
4. Step emits events; policy gate may block or branch.
5. System agent issues **interrupt**; engine records reason and awaits resume or compensation path.

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|-----------------|
| **Phase 1** | Instance + step model, basic sequential/branch steps, retries, traces | No silent state loss on worker crash |
| **Phase 2** | Interrupt/resume, processor compilation from managed MD, WaaS API | Business admin can edit definition and see versioned execution |
| **Phase 3** | Compensation library, shadow rollout for system workflows, chaos tests on step boundaries | Blast radius measurable; replay reproduces branch decisions |

---

## Design notes and deferred decisions

- Exact Markdown grammar for conditions and loops is a product/parser decision.
- Cross-tenant system workflow batching vs strict serial isolation per tenant remains an operations trade-off.
