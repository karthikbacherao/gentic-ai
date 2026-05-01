# B9 Multimodal Orchestration and Interaction Model — Detailed Design

## A) Introduction and scope

This design document specifies implementation-level architecture for **Part B9**: multimodal session orchestration across voice, chat, and API channels with channel-specific latency behavior, interruptibility, fallback pathways, and correlated evidence artifacts.

### Scope

In scope:

- channel adapters and normalized interaction contracts;
- multimodal turn lifecycle and decision-loop stages;
- streaming response and interruption semantics;
- channel-specific latency classes and degradation posture;
- multimodal observability and evidence correlation requirements.

Out of scope:

- workflow orchestration internals (`B5`, `B6`);
- runtime substrate and storage internals (`B7`);
- ingestion and knowledge graph construction (`B8`).

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| `Part B1` Agents | Internal | Agent behavior boundaries across modalities |
| `Part B2` Guardrails and alignment | Internal | Policy checks for modality-dependent risk decisions |
| `Part B4` Organizational knowledge | Internal | Grounding and provenance during multimodal turns |
| `Part B6` Workflow orchestration runtime architecture | Internal | Turn orchestration and interruption control paths |
| `Part B7` Agent execution runtime architecture | Internal | Execution transport, guardrails, and isolation substrate |
| `Part C` Security/Compliance/Responsible AI | Cross-cutting | Retention, privacy, safety, and evidence obligations |

## C) Core design

### C1. Normalized turn contract across modalities

All inbound channel events are transformed into a normalized turn envelope carrying identity, intent, timing, policy context, and confidence markers.

### C2. Interrupt-first streaming model for voice

Voice execution paths support partial output, barge-in interruption, and resume without losing trace continuity or policy context.

### C3. Deterministic degradation ladders

Each modality defines explicit fallback ladders (reduced response mode, tool-off mode, handoff mode) to avoid undefined behavior under partial failures.

### C4. Session-level evidence correlation

Every turn, branch, tool call, and channel-specific event is emitted with shared correlation IDs so incident and compliance reviewers can reconstruct full sessions.

## D) Design specifications

### D1. Normalized turn envelope (logical)

| Field | Notes |
|-------|-------|
| `tenantId` / `userId` / `sessionId` | Identity and tenancy scope |
| `channelType` | voice/chat/api |
| `turnId` | Stable per-turn identifier |
| `inputPayloadRef` | Channel payload pointer |
| `timingMetadata` | Arrival and processing timing markers |
| `policySnapshotRef` | Guardrail context |
| `traceCorrelationId` | End-to-end reconstruction key |

### D2. Channel latency classes (architecture-level)

| Channel class | Primary concern | Architectural posture |
|---------------|-----------------|------------------------|
| Voice interactive | First-response and interruption latency | Stream partials, keep interrupt path hot |
| Chat interactive | Consistency and clarity | Prioritize grounded complete turn with bounded delay |
| API/webhook | Deterministic contract behavior | Strong request/response contract and retry semantics |

### D3. Degradation and fallback states

1. Full capability mode  
2. Reduced enrichment mode  
3. Tool-restricted safe mode  
4. Human handoff / escalation mode

## E) Phase-wise deliverables plan

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **Phase 1** | Normalized turn contract, basic voice/chat lifecycle, correlated traces | Session replay across channels is reliable |
| **Phase 2** | Interrupt-first voice handling, channel latency tuning, deterministic fallbacks | Interruptions and fallback transitions are auditable |
| **Phase 3** | Advanced multimodal adaptation and policy-driven handoff automation | Cross-modal behavior remains predictable under load/failure |

---

## Design notes and deferred decisions

- Final numeric latency targets by channel/region remain tied to SLO definition work.
- Voice transcript revision retention windows depend on compliance classification.
- Human handoff policy thresholds require product and operations governance alignment.
