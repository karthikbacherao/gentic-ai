# Askable PRD – Version 0.5.0

**Product:** Askable  
**Version:** 0.5.0  
**Last Updated:** April 2, 2026  
**Owner:** Product / Rlse-mgmt  
**Release doc:** [`rlse-doc.md`](./rlse-doc.md)  

---

## 1. Product Goals and Scope (v0.5.0)

### Goals

- Deliver **production voice agent packages** for **BFSI / wealth management** and **Indian residential real estate** on top of **v0.4.0** foundations (context builders, memory, secure capture, integration contracts, document ingestion).
- **Wealth:** Enable **advisor augmentation** (CRM logging, meeting booking, policy/KB retrieval with escalation), **on-demand portfolio briefs** (market + holdings synthesis in short voice form), **secure onboarding** for loan/mandate-style flows, and **premium personas** (“high professional”, soft-spoken narrative). Optional **proactive advisory** pilot (feature-flagged).
- **Real estate:** Enable **24/7 lead qualification and scoring** with **regional persona packs**, **site-visit scheduling** with CRM/calendar **read/write**, and **grounded** property/legal answers from **ingested** brochures and compliance text (carpet vs super built-up, Vastu, RERA)—no hallucinated facts.

### In-Scope for v0.5.0

- Voice and text via Askable **widget + WebSocket** and **telephony** where applicable; **CMS/agent** configuration per tenant/site.
- **CRM** and **calendar** tools wired to real or sandbox providers using v0.4.0 contracts; **idempotent** writes and tenant isolation.
- **Market data** and **holdings** interfaces only through **approved** connectors or tenant-uploaded data; disclaimers for non-advice where required.
- **Document-grounded** real estate Q&A using v0.4.0 ingestion; glossary for jargon.
- **Operational logging** for compliance-sensitive actions (capture, CRM updates).

### Out of Scope / Future (beyond v0.5.0 unless explicitly added)

- Full **e-commerce** vertical (**v0.6.0**): discovery, WISMO, Shopify, size & fit at scale.
- **SEBI/RIA** full regulatory automation, suitability engines, or order execution—**advisory** positioning must follow tenant legal review; product provides **tools and prompts**, not legal advice.
- **Multi-region** scale-out and **full APM** suites (post-roadmap unless pulled in).

### Dependencies

- **v0.4.0** released: context pipeline, memory, secure capture, CRM/calendar contracts, document ingestion foundation, platform reliability baseline.

---

## 2. User Journeys (Reference)

| Journey ID | Personas Involved | Use Case | Description | Detailed Steps |
|------------|-------------------|----------|-------------|----------------|
| **UJ-WM-01** | Relationship manager (RM), Client | Advisor augmentation — CRM + meeting | RM uses voice agent to log call notes and book a follow-up advisor meeting. | 1. RM starts voice session on secure page or device. <br> 2. RM asks agent to log “discussed risk profile update and education goals.” <br> 3. Agent creates **CRM note/task** linked to client record via tools. <br> 4. RM asks to book meeting next Tuesday 3pm. <br> 5. Agent checks calendar availability and creates **invite** with attendees. <br> 6. RM confirms; client receives invite per policy. |
| **UJ-WM-02** | HNI client (voice) | On-demand portfolio brief | Client asks how a macro event affects their exposure; agent gives short verbal brief. | 1. Client authenticates per tenant policy. <br> 2. Client asks: “How did the RBI repo hike affect my mid-cap exposure?” <br> 3. Agent retrieves **approved** market summary and **client holdings** slice. <br> 4. Agent responds in **≤~30s** spoken format with disclaimers. <br> 5. Client asks follow-up; agent uses memory + context. |
| **UJ-WM-03** | Prospective client | Secure onboarding — loan / mandate | Client completes sensitive onboarding steps via guided conversation. | 1. Agent explains steps and data use. <br> 2. Client provides fields via **secure capture** (v0.4.0). <br> 3. Confirmations and audit trail stored. <br> 4. Agent hands off to human or next workflow state when required. |
| **UJ-WM-04** | HNI client | Premium persona experience | Client hears consistent high-trust, professional tone. | 1. Tenant selects **high professional** persona pack. <br> 2. All responses follow tone and brand constraints. <br> 3. Lead qualification questions feel consultative, not salesy. |
| **UJ-WM-05** | Client (pilot) | Proactive advisory nudge | **Stretch:** outbound or scheduled nudge about allocation drift. | 1. System triggers session per rules (flagged). <br> 2. Agent references memory + simple rule (e.g. below target). <br> 3. Client opts in or out; no automated trades. |
| **UJ-RE-01** | Prospect (voice), 2am | Lead qualification — regional persona | Prospect answers budget, location, loan readiness; persona matches region. | 1. Prospect opens widget on developer site. <br> 2. Agent uses **regional persona** (e.g. Mumbaikar) per config. <br> 3. Agent scores lead: budget band, intent, timeline. <br> 4. CRM updated with stage and score. |
| **UJ-RE-02** | Prospect | Site visit scheduling | Agent books site visit and updates CRM. | 1. Prospect agrees to visit. <br> 2. Agent proposes slots from calendar integration. <br> 3. Prospect selects slot; **calendar event** created and invites sent. <br> 4. CRM stage moves to “Visit scheduled.” |
| **UJ-RE-03** | Prospect | Grounded property & legal Q&A | Prospect asks carpet vs super built-up; **answer from brochure** only. | 1. Prospect asks question. <br> 2. Agent retrieves chunks from **ingested** brochures. <br> 3. Agent explains terms; if not in docs, says so. <br> 4. RERA status only if present in **grounded** data. |

---

## 3. Feature Catalogue (v0.5.0)

**Columns:** Section Name, **Feature ID** (prefix **WM** = wealth, **RE** = real estate), Priority, Feature, Description, Tags, User Journey IDs, **Rlse mapping**.

### 3.1 Functional Requirements — Wealth Management (BFSI)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Wealth | WM-FUNC-01 | Must Have | CRM note & task logging | Create notes/tasks on client/lead records with idempotency. | crm, tools | UJ-WM-01 | AS-WM-5-1 |
| Wealth | WM-FUNC-01.1 | Must Have | Meeting booking | Create calendar events, send invites, handle conflicts per provider. | calendar | UJ-WM-01 | AS-WM-5-1 |
| Wealth | WM-FUNC-01.2 | Must Have | Policy / KB retrieval | Answer routine policy questions from **grounded** KB; escalate to human on edge cases. | rag | UJ-WM-01 | AS-WM-5-1 |
| Wealth | WM-FUNC-02 | Must Have | Portfolio brief — market + holdings | Combine **approved** market summary and **tenant-approved** holdings snapshot into short voice answer. | portfolio | UJ-WM-02 | AS-WM-5-2 |
| Wealth | WM-FUNC-02.1 | Must Have | Disclaimers | Non-advice, illustrative, not personalized investment recommendation where legally required. | compliance | UJ-WM-02 | AS-WM-5-2 |
| Wealth | WM-FUNC-03 | Must Have | Secure onboarding flows | Loan/mandate style flows using v0.4.0 capture; audit trail. | onboarding | UJ-WM-03 | AS-WM-5-3 |
| Wealth | WM-FUNC-04 | Must Have | Premium personas | High professional / soft-spoken narrative packs; brand-locked. | persona | UJ-WM-04 | AS-WM-5-4 |
| Wealth | WM-FUNC-05 | Nice to Have / Stretch | Proactive advisory pilot | Feature-flagged nudges; **no** automated trading. | alerts | UJ-WM-05 | AS-WM-5-5 |

### 3.2 Functional Requirements — Real Estate (Residential)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Real Estate | RE-FUNC-01 | Must Have | Lead qualification & scoring | Scripted + LLM scoring for budget, location, intent, loan readiness. | leads | UJ-RE-01 | AS-RE-5-1 |
| Real Estate | RE-FUNC-01.1 | Must Have | Regional persona packs | Configurable dialect/tone/cultural cues (e.g. Mumbaikar, North Indian) where configured. | persona | UJ-RE-01 | AS-RE-5-2 |
| Real Estate | RE-FUNC-02 | Must Have | Site‑visit scheduling | Calendar create/update, invites, reminders; CRM stage sync. | calendar, crm | UJ-RE-02 | AS-RE-5-3 |
| Real Estate | RE-FUNC-02.1 | Must Have | CRM pipeline updates | Move deal stage on qualification and visit booked. | crm | UJ-RE-02 | AS-RE-5-3 |
| Real Estate | RE-FUNC-03 | Must Have | Grounded property & legal Q&A | Retrieve-then-answer from brochures; glossary for jargon. | rag, grounding | UJ-RE-03 | AS-RE-5-4 |
| Real Estate | RE-FUNC-03.1 | Must Have | RERA / compliance fields | Only state RERA/regulatory facts present in **ingested** sources. | compliance | UJ-RE-03 | AS-RE-5-4 |

---

### 3.3 Agentic AI Agents

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Agentic AI Agents | WM-AGENT-01 | Must Have | Advisor copilot agent | Orchestrates CRM + calendar + KB tools for RM workflows. | agent | UJ-WM-01 |
| Agentic AI Agents | WM-AGENT-02 | Must Have | Portfolio brief agent | Merges market + holdings connectors into bounded brief. | agent | UJ-WM-02 |
| Agentic AI Agents | RE-AGENT-01 | Must Have | Pre-sales qualification agent | Runs scoring rubric and CRM updates. | agent | UJ-RE-01 |
| Agentic AI Agents | RE-AGENT-02 | Must Have | Site visit agent | Calendar negotiation + CRM stage transitions. | agent | UJ-RE-02 |
| Agentic AI Agents | RE-AGENT-03 | Must Have | Property Q&A agent | Retrieval-only answers for legal/architectural terms. | agent | UJ-RE-03 |

---

### 3.4 Agentic AI Workflows

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Workflows | WM-WF-01 | Must Have | Advisor augmentation workflow | Intent → tool select → CRM/calendar → confirm → audit. | workflow | UJ-WM-01 |
| Workflows | WM-WF-02 | Must Have | Portfolio brief workflow | Auth → fetch market + holdings → synthesize → disclaimers. | workflow | UJ-WM-02 |
| Workflows | WM-WF-03 | Must Have | Secure onboarding workflow | Step engine using v0.4.0 capture; escalation rules. | workflow | UJ-WM-03 |
| Workflows | RE-WF-01 | Must Have | Lead qualification workflow | Greeting → scripted questions → score → CRM write. | workflow | UJ-RE-01 |
| Workflows | RE-WF-02 | Must Have | Visit booking workflow | Availability → slot pick → calendar + CRM. | workflow | UJ-RE-02 |
| Workflows | RE-WF-03 | Must Have | Grounded Q&A workflow | Retrieve chunks → answer or abstain. | workflow | UJ-RE-03 |

---

### 3.5 Non-Functional Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| NFR | W5-NFR-01 | Must Have | Voice latency | P95 conversation targets per perf docs; no regression vs v0.4.0 on comparable paths. | perf | UJ-WM-02, UJ-RE-01 |
| NFR | W5-NFR-02 | Must Have | CRM/calendar reliability | Retries, idempotency, user-visible failure messages. | reliability | UJ-WM-01, UJ-RE-02 |
| NFR | W5-NFR-03 | Must Have | Data residency awareness | Tenant config for where logs and PII may be stored (documentation + flags). | compliance | UJ-WM-03 |

---

### 3.6 Other AI Requirements (Voice & Language)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Voice | W5-AI-01 | Must Have | Multilingual + regional delivery | English + Indic languages as supported; regional personas **do not** imply unsafe claims. | voice | UJ-RE-01 |

---

### 3.7 Security Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Security | W5-SEC-01 | Must Have | Tenant isolation | CRM and calendar data scoped to tenant; no cross-tenant IDs. | multi-tenancy | UJ-WM-01, UJ-RE-02 |
| Security | W5-SEC-02 | Must Have | PII minimization | Only request fields needed for qualification; redact logs. | privacy | UJ-RE-01 |
| Security | W5-SEC-03 | Must Have | Wealth data sensitivity | Holdings and client identifiers encrypted at rest and access-controlled. | bfsi | UJ-WM-02 |

---

### 3.8 Observability Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Observability | W5-OBS-01 | Must Have | CRM write audit | Who/when/what for CRM and calendar mutations. | audit | UJ-WM-01, UJ-RE-02 |
| Observability | W5-OBS-02 | Must Have | Lead score metrics | Distribution of scores for tuning (non-PII aggregates). | analytics | UJ-RE-01 |

---

### 3.9 Future Items / Roadmap (Beyond v0.5.0)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Future | W5-FUT-01 | Future | Full suitability engine | Regulatory suitability questionnaires and audit. | compliance |  |
| Future | W5-FUT-02 | Future | AR/virtual tours | Out of scope for voice core. | re-tech |  |

---

## 4. Functional Area Mapping (v0.5.0)

### 4.1 WS Service & Tools

- Primary features: `WM-FUNC-01`–`WM-FUNC-05`, `RE-FUNC-01`–`RE-FUNC-03.1`, `WM-AGENT-*`, `RE-AGENT-*`, `WM-WF-*`, `RE-WF-*`
- Implementation: voice-proxy, tool registry, v0.4.0 integration contracts

### 4.2 Widget & Telephony

- Primary features: `RE-FUNC-01.1`, `W5-AI-01`, `W5-NFR-01`
- Journeys: `UJ-RE-01`, `UJ-WM-02` (telephony if enabled)

### 4.3 Knowledge & Documents

- Primary features: `RE-FUNC-03`, `WM-FUNC-01.2`, `WM-FUNC-02` (KB), `WM-WF-02`

### 4.4 CRM / Calendar Integrations

- Primary features: `WM-FUNC-01`, `RE-FUNC-02`, `W5-SEC-01`, `W5-OBS-01`

### 4.5 CMS / Agent Configuration

- Persona packs, regional packs, scoring rubrics, disclaimer text

### 4.6 Security, Observability, NFR

- `W5-SEC-01`–`W5-SEC-03`, `W5-OBS-01`–`W5-OBS-02`, `W5-NFR-01`–`W5-NFR-03`

---

## 5. Acceptance Criteria (High-Level)

- **Wealth:** In staging, RM can complete **UJ-WM-01** with CRM note + meeting created in sandbox; **UJ-WM-02** brief uses only **approved** data sources and always includes disclaimer path.
- **Real estate:** **UJ-RE-01** produces consistent score + CRM fields; **UJ-RE-02** creates calendar event and **one** CRM stage update (idempotent on retry).
- **Grounding:** **UJ-RE-03** tests pass: no answer for facts absent from ingested docs.
- **Security:** No cross-tenant leakage in multi-tenant integration tests; P0/P1 clear at release.

---

## 6. Traceability

| Rlse feature ID | PRD sections |
|-----------------|--------------|
| **AS-WM-5-1** | WM-FUNC-01.x, WM-AGENT-01, WM-WF-01 |
| **AS-WM-5-2** | WM-FUNC-02.x, WM-AGENT-02, WM-WF-02 |
| **AS-WM-5-3** | WM-FUNC-03, WM-WF-03 |
| **AS-WM-5-4** | WM-FUNC-04 |
| **AS-WM-5-5** | WM-FUNC-05 |
| **AS-RE-5-1** | RE-FUNC-01, RE-AGENT-01, RE-WF-01 |
| **AS-RE-5-2** | RE-FUNC-01.1 |
| **AS-RE-5-3** | RE-FUNC-02.x, RE-AGENT-02, RE-WF-02 |
| **AS-RE-5-4** | RE-FUNC-03.x, RE-AGENT-03, RE-WF-03 |

---

*End of PRD v0.5.0*
