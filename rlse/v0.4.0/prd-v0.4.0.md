# Askable PRD – Version 0.4.0

**Product:** Askable  
**Version:** 0.4.0  
**Last Updated:** April 2, 2026  
**Owner:** Product / Rlse-mgmt  
**Release doc:** [`rlse-doc.md`](./rlse-doc.md)  

---

## 1. Product Goals and Scope (v0.4.0)

### Goals

- Ship the **shared foundation** for industry-specific voice agents delivered in **v0.5.0** (wealth + real estate) and **v0.6.0** (e-commerce): **context builders**, **agent memory**, **persona / prompt scaffolding**, **secure structured capture**, **integration contracts** (CRM, calendar, documents), and **document ingestion** for retrieve-then-answer flows.
- Pair those primitives with **platform reliability**: upstream **connection pooling**, **enhanced error handling**, **rate limiting**, and **phased DB latency improvements** on telephony call setup—so vertical features run safely under load.
- Preserve **multi-tenant isolation**, **auditability** for sensitive capture, and **debuggability** (context versioning/hashing) across sessions.

### In-Scope for v0.4.0

- **Context pipeline** composable from session, user, tenant, tool outputs, and retrieved knowledge (**AS-WS-3-7** foundation).
- **Memory layer**: session + configurable persistence, retrieval APIs for follow-up turns, PII redaction hooks (**AS-FOUND-4-1**).
- **Persona / prompt layers**: brand, compliance, industry “pack” slots; tone presets including “high professional” baseline (**AS-WS-3-6** foundation—no full compliance-builder UI required).
- **Secure structured capture**: voice + optional form alignment; validation, explicit consent cues, storage via existing DB patterns (**AS-FOUND-4-2**).
- **Integration contracts**: OAuth/token patterns, idempotent tool APIs, webhook placeholders for CRM and calendar (**AS-FOUND-4-3**).
- **Document ingestion foundation**: upload, parse, chunk, index for **grounded** answers (brochures, policy PDFs) (**AS-FOUND-4-4**).
- **Platform**: **AS-WS-2-1** / **AS-PERF-2-3** pooling, **AS-WS-2-3** errors, **AS-WS-3-4** rate limits, **AS-PERF-3-6** (phased).
- **Stretch**: **AS-WS-3-8** VAD/turn-end refinements if scoped by code freeze.

### Out of Scope / Future (beyond v0.4.0)

- End-to-end **wealth**, **real estate**, or **e-commerce** vertical products (v0.5.0 / v0.6.0).
- Full **horizontal scaling**, multi-region **active-active**, **read replicas**, **edge compute** (post–v0.6.0 unless reprioritized).
- **Perf baseline** as a release gate (optional `perf:regression*` runs remain available).

### Dependencies

- **v0.3.0** shipped: performance work, WS/widget improvements, perf regression framework (**AS-PERF-3-8** / **AS-PERF-3-9**) as applicable for optional validation.

---

## 2. User Journeys (Reference)

| Journey ID | Personas Involved | Use Case | Description | Detailed Steps |
|------------|-------------------|----------|-------------|----------------|
| **UJ-F4-01** | Platform engineer (Dev), Tenant admin | Configure context + memory defaults | Tenant configures what enters long-lived memory, retention, and redaction rules for a site/agent. | 1. Admin opens agent/site configuration (dashboard or CMS). <br> 2. Admin sets memory retention and allowed fields (e.g. preferences vs identifiers). <br> 3. Admin selects persona pack slot (brand, compliance stub). <br> 4. System persists tenant-scoped config. <br> 5. Test conversation shows memory applied on follow-up turn. |
| **UJ-F4-02** | Website visitor | Multi-turn voice with memory | A user returns to a topic; the agent recalls prior constraints without repeating full intake. | 1. User starts voice widget. <br> 2. User states a goal and constraints. <br> 3. User starts a new sub-question in the same session. <br> 4. Agent retrieves memory + context builder output. <br> 5. Agent responds coherently without asking for already-stated constraints. |
| **UJ-F4-03** | Client (voice) | Secure structured capture | Sensitive fields are captured with confirmation and audit metadata. | 1. Agent prompts for a structured field (e.g. phone, last 4 digits). <br> 2. User speaks value; STT resolves to structured field. <br> 3. Agent reads back for confirmation. <br> 4. On confirm, value stored with tenantId/userId; audit event recorded. <br> 5. On deny, field cleared and re-prompted. |
| **UJ-F4-04** | Tenant admin, CRM sandbox | Integration contract dry run | Tenant connects CRM/calendar credentials (or mock) and executes idempotent tool calls in staging. | 1. Admin completes OAuth or API key flow per contract. <br> 2. Admin runs “test write” to CRM (note or task) with idempotency key. <br> 3. Repeat request does not duplicate record. <br> 4. Disconnect revokes tokens. |
| **UJ-F4-05** | Relationship manager (pilot), Visitor | Document-grounded answer (foundation) | Uploaded brochure text is used for retrieval; model does not invent facts outside chunks. | 1. Admin uploads PDF/brochure to tenant document store. <br> 2. Indexing completes. <br> 3. User asks question answerable from document. <br> 4. Agent cites retrieval bundle in internal trace; spoken answer matches grounded content. <br> 5. User asks out-of-scope question; agent declines or escalates without hallucination. |
| **UJ-F4-06** | End user (phone), Ops | Reliable call / WS connect | Connection establishes faster and fails gracefully under load. | 1. User initiates telephony or WS session. <br> 2. Upstream connection uses pool where implemented. <br> 3. On transient error, client receives categorized message and retry guidance. <br> 4. Rate limit triggers when abuse thresholds exceeded; legitimate user can retry after backoff. |

---

## 3. Feature Catalogue (v0.4.0)

**Columns:** Section Name, **Feature ID** (prefix **F4** = foundation v0.4.0), Priority, Feature, Description, Tags, User Journey IDs, **Rlse mapping**.

### 3.1 Functional Requirements — Context Builder

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Context | F4-FUNC-01 | Must Have | Composable context pipeline | Assemble session, user, tenant, tool results, and retrieved knowledge into model context with deterministic ordering. | context, ws | UJ-F4-02 | AS-WS-3-7 |
| Context | F4-FUNC-01.1 | Must Have | Context versioning / debug hash | Snapshot or hash of context inputs for debugging (no PII in logs by default). | observability | UJ-F4-02 | AS-WS-3-7 |
| Context | F4-FUNC-01.2 | Must Have | Token budget awareness | Truncate/summarize per layer to respect model limits; configurable per tenant. | llm | UJ-F4-02 | AS-WS-3-7 |

### 3.2 Functional Requirements — Agent Memory

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Memory | F4-FUNC-02 | Must Have | Session memory | Short-term memory for current session with explicit keys and eviction. | memory | UJ-F4-02 | AS-FOUND-4-1 |
| Memory | F4-FUNC-02.1 | Must Have | Persistent memory (tenant-scoped) | Optional persistence across sessions per policy; tenantId + userId isolation. | memory, multi-tenancy | UJ-F4-01 | AS-FOUND-4-1 |
| Memory | F4-FUNC-02.2 | Must Have | PII redaction hooks | Redact or mask sensitive memory fields for logs and optional retrieval. | privacy | UJ-F4-02 | AS-FOUND-4-1 |

### 3.3 Functional Requirements — Persona & Prompts

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Persona | F4-FUNC-03 | Must Have | Layered system prompts | Brand, compliance, industry pack layers merged deterministically. | prompts | UJ-F4-01 | AS-WS-3-6 |
| Persona | F4-FUNC-03.1 | Must Have | Tone presets | Include “high professional” / soft-spoken narrative presets for CMS selection. | tone | UJ-F4-01 | AS-WS-3-6 |
| Persona | F4-FUNC-03.2 | Nice to Have | Prompt A/B metadata | Version tag for which pack was active in a session (for analytics). | analytics | UJ-F4-01 | AS-WS-3-6 |

### 3.4 Functional Requirements — Secure Structured Capture

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Capture | F4-FUNC-04 | Must Have | Field schema binding | Map voice/text to typed fields with validation rules. | forms, voice | UJ-F4-03 | AS-FOUND-4-2 |
| Capture | F4-FUNC-04.1 | Must Have | Confirm-before-commit | Spoken read-back for sensitive fields. | compliance | UJ-F4-03 | AS-FOUND-4-2 |
| Capture | F4-FUNC-04.2 | Must Have | Audit trail | Store consent timestamp and field-level metadata where required. | audit | UJ-F4-03 | AS-FOUND-4-2 |

### 3.5 Functional Requirements — Integration Contracts

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Integrations | F4-FUNC-05 | Must Have | CRM tool surface | Create note/task/contact with idempotency keys and error taxonomy. | crm, tools | UJ-F4-04 | AS-FOUND-4-3 |
| Integrations | F4-FUNC-05.1 | Must Have | Calendar tool surface | Create/update events; send invites per provider capabilities. | calendar | UJ-F4-04 | AS-FOUND-4-3 |
| Integrations | F4-FUNC-05.2 | Must Have | Webhook ingress | Verify signatures; tenant routing; dead-letter logging. | webhooks | UJ-F4-04 | AS-FOUND-4-3 |
| Integrations | F4-FUNC-05.3 | Nice to Have | Provider mocks | Contract tests against mock CRM/calendar for CI. | testing | UJ-F4-04 | AS-FOUND-4-3 |

### 3.6 Functional Requirements — Document Ingestion (Foundation)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Documents | F4-FUNC-06 | Must Have | Upload & index pipeline | Tenant-scoped upload, parse, chunk, embed, index for retrieval. | rag, ks | UJ-F4-05 | AS-FOUND-4-4 |
| Documents | F4-FUNC-06.1 | Must Have | Retrieve-then-answer guardrails | Model prompts require grounded chunks; abstain when no support. | grounding | UJ-F4-05 | AS-FOUND-4-4 |
| Documents | F4-FUNC-06.2 | Nice to Have | Access control per collection | Per-site or per-agent document visibility. | acl | UJ-F4-05 | AS-FOUND-4-4 |

### 3.7 Functional Requirements — Platform Reliability

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Platform | F4-PLAT-01 | Must Have | Upstream connection pooling | Reuse upstream Gemini (or equivalent) WS connections; pool sizing and health. | ws, perf | UJ-F4-06 | AS-WS-2-1, AS-PERF-2-3 |
| Platform | F4-PLAT-02 | Must Have | Enhanced error handling | Categorized errors, bounded retries, circuit-breaker-style backoff. | reliability | UJ-F4-06 | AS-WS-2-3 |
| Platform | F4-PLAT-03 | Must Have | Rate limiting | Per-connection and per-IP limits on WS and critical HTTP routes. | security | UJ-F4-06 | AS-WS-3-4 |
| Platform | F4-PLAT-04 | Must Have | DB latency — call setup (phased) | Measure and improve hot-path DB reads; document remaining gap vs target. | db, telephony | UJ-F4-06 | AS-PERF-3-6 |
| Platform | F4-PLAT-05 | Nice to Have / Stretch | VAD / turn-end refinements | Improve barge-in and turn closure when scoped (**AS-WS-3-8**). | audio | UJ-F4-02 | AS-WS-3-8 |

---

### 3.8 Agentic AI Agents (Foundation)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Agentic AI Agents | F4-AGENT-01 | Must Have | Context assembly agent | Orchestrates pulls from memory, tools, and retrieval into unified context. | agent | UJ-F4-02 |
| Agentic AI Agents | F4-AGENT-02 | Must Have | Capture agent | Drives structured field collection and validation loop. | agent | UJ-F4-03 |
| Agentic AI Agents | F4-AGENT-03 | Must Have | Integration broker | Routes tool calls to CRM/calendar providers with policy checks. | agent | UJ-F4-04 |

---

### 3.9 Agentic AI Workflows

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Workflows | F4-WF-01 | Must Have | Session lifecycle | Start session → build context → persist memory → end session with retention rules. | workflow | UJ-F4-02 |
| Workflows | F4-WF-02 | Must Have | Secure capture workflow | Prompt → STT → validate → confirm → commit → audit. | workflow | UJ-F4-03 |
| Workflows | F4-WF-03 | Must Have | Grounded Q&A workflow | Retrieve chunks → verify minimum score → generate → optional citation in logs. | workflow | UJ-F4-05 |

---

### 3.10 Non-Functional Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| NFR | F4-NFR-01 | Must Have | Latency | No regression vs v0.3.0 on agreed P95 paths for WS and telephony smoke. | perf | UJ-F4-06 |
| NFR | F4-NFR-02 | Must Have | Scalability | Pooling and rate limits validated under load test profile. | scale | UJ-F4-06 |
| NFR | F4-NFR-03 | Must Have | Availability | Graceful degradation messages when upstream or DB degraded. | reliability | UJ-F4-06 |

---

### 3.11 Other AI Requirements (Voice)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Voice | F4-AI-01 | Must Have | Voice + capture compatibility | Structured capture works with existing STT/TTS pipeline. | voice | UJ-F4-03 |

---

### 3.12 Security Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Security | F4-SEC-01 | Must Have | Tenant isolation | Memory, documents, and tokens isolated per tenant. | multi-tenancy | UJ-F4-01–05 |
| Security | F4-SEC-02 | Must Have | Secret storage | OAuth tokens encrypted at rest; rotation path documented. | secrets | UJ-F4-04 |
| Security | F4-SEC-03 | Must Have | Rate limit abuse | Abuse paths blocked without breaking legitimate burst traffic. | abuse | UJ-F4-06 |

---

### 3.13 Observability Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Observability | F4-OBS-01 | Must Have | Tool call tracing | Correlation IDs for CRM/calendar calls. | o11y | UJ-F4-04 |
| Observability | F4-OBS-02 | Must Have | Pool metrics | Pool size, wait time, reuse ratio (non-PII). | metrics | UJ-F4-06 |

---

### 3.14 Future Items / Roadmap (Beyond v0.4.0)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Future | F4-FUT-01 | Future | Full compliance builder UI | Interactive rule builder for regulated industries. | compliance |  |
| Future | F4-FUT-02 | Future | Cross-region active-active | Multi-region WS + DB. | infra |  |

---

## 4. Functional Area Mapping (v0.4.0)

### 4.1 WS Service & Voice Proxy

- Primary features: `F4-FUNC-01`, `F4-FUNC-02`, `F4-PLAT-01`–`F4-PLAT-05`, `F4-AI-01`
- Related: `apps/askable` voice-proxy, `perf-instrumentation`, tool routing

### 4.2 Knowledge Service & Documents

- Primary features: `F4-FUNC-06`, `F4-WF-03`
- Indexing and retrieval for grounded answers

### 4.3 Widget

- Primary features: `F4-FUNC-04`, `F4-AI-01` (capture flows)
- CMS-driven persona slots: `F4-FUNC-03`

### 4.4 Dashboard / CMS

- Primary features: `F4-FUNC-01`–`F4-FUNC-03` configuration surfaces, `F4-FUNC-01`–`F4-FUNC-02` tenant settings

### 4.5 Database & Multi-Tenancy

- Primary features: `F4-FUNC-02.1`, `F4-SEC-01`, `F4-FUNC-04.2`, `F4-PLAT-04`

### 4.6 Security, Observability, NFR

- Security: `F4-SEC-01`–`F4-SEC-03`
- Observability: `F4-OBS-01`–`F4-OBS-02`
- NFR: `F4-NFR-01`–`F4-NFR-03`

---

## 5. Acceptance Criteria (High-Level)

- **Context & memory:** Multi-turn test scripts show correct recall without leaking other tenants’ data.
- **Persona:** At least two tone presets selectable in CMS; responses differ measurably in style tests (non-PII evals).
- **Secure capture:** 100% of sensitive fields in test flows require explicit confirmation; audit records exist.
- **Integrations:** Idempotent CRM/calendar writes verified in staging; OAuth disconnect invalidates access.
- **Documents:** Grounded Q&A tests pass abstention when no chunk matches.
- **Platform:** Pooling + rate limits + error taxonomy covered by automated or scripted tests; no P0/P1 open at release.

---

## 6. Traceability

| Rlse feature ID | PRD sections |
|-----------------|--------------|
| **AS-WS-3-7** | F4-FUNC-01.x, F4-AGENT-01, F4-WF-01 |
| **AS-FOUND-4-1** | F4-FUNC-02.x, F4-WF-01 |
| **AS-WS-3-6** | F4-FUNC-03.x |
| **AS-FOUND-4-2** | F4-FUNC-04.x, F4-AGENT-02, F4-WF-02 |
| **AS-FOUND-4-3** | F4-FUNC-05.x, F4-AGENT-03 |
| **AS-FOUND-4-4** | F4-FUNC-06.x, F4-WF-03 |
| **AS-WS-2-1** / **AS-PERF-2-3** | F4-PLAT-01 |
| **AS-WS-2-3** | F4-PLAT-02 |
| **AS-WS-3-4** | F4-PLAT-03 |
| **AS-PERF-3-6** | F4-PLAT-04 |
| **AS-WS-3-8** | F4-PLAT-05 |

---

*End of PRD v0.4.0*
