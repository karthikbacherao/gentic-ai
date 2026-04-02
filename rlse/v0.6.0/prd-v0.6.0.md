# Askable PRD – Version 0.6.0

**Product:** Askable  
**Version:** 0.6.0  
**Last Updated:** April 2, 2026  
**Owner:** Product / Rlse-mgmt  
**Release doc:** [`rlse-doc.md`](./rlse-doc.md)  

---

## 1. Product Goals and Scope (v0.6.0)

### Goals

- Deliver **production-grade e-commerce / fashion / lifestyle / fitness voice agents** on top of v0.4.0 foundations (context builders, memory, secure capture, integration contracts) and v0.5.0 release practices.
- Enable **conversational discovery**: shoppers describe needs in natural language (occasion, climate, budget, fit preferences) instead of navigating dense filter UIs; the agent returns **curated, policy-aware** product options from the tenant catalog.
- Automate **WISMO** (“Where Is My Order?”) and **returns / refunds** by integrating with **Shopify** (orders, fulfillments, refunds where supported) and **logistics** carriers (tracking, ETAs), resolving routine cases **without** creating a support ticket when APIs allow.
- Provide a **24/7 size & fit assistant** that combines **SKU attributes**, **size charts**, and **user-stated body constraints** to reduce pre-purchase anxiety and returns.
- Support **complex product consultation** for high-consideration categories (e.g. electronics): **spec comparison**, compatibility, and objection handling at checkout.
- Meet **non-functional** expectations for latency, reliability, multi-tenancy, and **partner API security** (OAuth, webhooks, rate limits, idempotent writes).

### In-Scope for v0.6.0

- Voice and text paths via existing Askable **widget + WebSocket** runtime, using industry-specific **tools**, **prompts**, and **CMS/agent configuration** per tenant.
- **Commerce tool & auth layer** (tenant-scoped OAuth to Shopify, secure storage of tokens, webhook verification, rate limiting for partner APIs).
- **Catalog & policy grounding**: retrieval from tenant product feeds, size charts, and policy documents (returns window, exclusions) to avoid hallucinated SKUs or policies.
- **User preference memory** (session + configurable persistence) for sizing hints, favorite categories, and recent orders—within privacy and retention policies.
- **Operational logging and metrics** for commerce tool calls (success/failure, latency, idempotency keys) suitable for debugging and light operational dashboards.

### Out of Scope / Future (beyond v0.6.0 unless explicitly added)

- Net-new **wealth management** or **residential real estate** vertical features (those belong to v0.5.0 and remain out of default v0.6.0 scope).
- Full **multi-region active-active** deployment, **read replicas** for all paths, and **edge compute** for commerce (post–v0.6.0 roadmap).
- **Marketplace-wide** catalog aggregation across unrelated merchants in one agent (single-tenant / per-merchant configuration is in scope).
- **Autonomous purchasing** without explicit user confirmation for each charge (v0.6.0 may **prepare** carts or return links; final payment flows follow merchant and PSP rules).
- **Physical try-on** AR or body-scan hardware integration.

### Dependencies

- **v0.4.0**: Context pipeline, agent memory, secure structured capture, CRM/calendar-style **integration patterns** (extended here for Shopify/logistics).
- **v0.5.0**: Stable release process, test and coverage discipline, production hardening patterns.

---

## 2. User Journeys (Reference)

| Journey ID | Personas Involved | Use Case | Description | Detailed Steps |
|------------|-------------------|----------|-------------|------------------|
| **UJ-EC-01** | Ananya (shopper), Rahul (fitness buyer) | Conversational discovery — “stylist” query | A shopper describes a need in natural language; the agent uses weather, budget, catalog, and preferences to suggest a short list of products or outfits. | 1. Visitor opens the merchant site and starts the Askable voice widget. <br> 2. Visitor says: “I need a breathable running outfit for humid Mumbai monsoon under ₹5,000.” <br> 3. Agent confirms budget, gender/size band, and optional color preferences. <br> 4. Agent calls weather (or uses cached location context) and catalog search tools. <br> 5. Agent returns 2–4 grounded options with names, price, and why each fits the request. <br> 6. Visitor asks a follow-up (“Show me the shorts only”); agent refines. <br> 7. Visitor taps or asks to open a product URL (allowlisted domain). |
| **UJ-EC-02** | Ananya | WISMO — order status without ticket | A shopper asks where their package is; the agent resolves using order id or email + order lookup tools and carrier tracking. | 1. Visitor opens the widget and authenticates or provides order identifier per merchant policy (e.g. order number + zip or logged-in session). <br> 2. Visitor says: “Where is my order #12345?” <br> 3. Agent validates tenant and permissions, calls **Shopify** order read APIs. <br> 4. Agent fetches fulfillment and carrier tracking when available. <br> 5. Agent responds with status, last scan location, and **ETA** in plain language. <br> 6. If delayed, agent explains policy-backed next steps (no fabricated carrier promises). |
| **UJ-EC-03** | Ananya | Returns — initiate or complete return | A shopper wants to return an item; the agent checks eligibility and either starts a return flow or hands off with a clear summary. | 1. Visitor says: “I want to return the blue dress from last week.” <br> 2. Agent identifies the order line via Shopify tools (with consent/verification). <br> 3. Agent checks **return window** and category exclusions from **policy** documents or metafields. <br> 4. If eligible, agent creates or guides **return authorization** per Shopify capabilities (tenant-configured). <br> 5. Agent confirms refund timeline and method per policy. <br> 6. If not eligible, agent explains why and offers human escalation path. |
| **UJ-EC-04** | Priya (fast fashion buyer) | Size & fit assistant | A shopper is unsure between sizes; the agent combines size chart data, SKU notes, and body constraints. | 1. Visitor is on a product page or names a product verbally. <br> 2. Visitor says: “I’m usually a size 10 but have wide hips—how will this dress fit?” <br> 3. Agent loads **size chart** and **fit notes** for that SKU from catalog tools. <br> 4. Agent asks minimal clarifying questions (torso length, between sizes). <br> 5. Agent recommends a size with **uncertainty** language and suggests measurement tips. <br> 6. Agent reminds about return policy for fit issues where applicable. |
| **UJ-EC-05** | Rahul | Complex product consultation — electronics | A shopper compares two laptops at checkout; the agent compares specs and addresses objections. | 1. Visitor says: “Compare these two laptops for coding and light gaming under ₹80k.” <br> 2. Agent retrieves **structured specs** (CPU, RAM, display, battery, weight) from catalog or PDP sources. <br> 3. Agent presents a **side-by-side** verbal summary and highlights tradeoffs. <br> 4. Visitor asks: “Is the cheaper one upgradeable RAM?” <br> 5. Agent answers only from **retrieved** data; if unknown, says so and suggests PDP or support. <br> 6. Visitor adds to cart or asks for alternative SKUs. |
| **UJ-EC-06** | Merchant ops (Aisha) | Configure commerce integration | A tenant admin connects Shopify and sets policies so the voice agent can safely call APIs. | 1. Admin opens dashboard (or CMS) for the site/agent. <br> 2. Admin starts **Shopify OAuth** connect flow for the store. <br> 3. Admin selects scopes aligned with read orders / fulfillments / refunds (per policy). <br> 4. Admin sets **allowlisted domains** for product links and **return policy** source. <br> 5. Admin enables **logistics** carrier credentials or uses platform aggregation if provided. <br> 6. System stores tokens encrypted tenant-scoped; webhooks registered for order updates. <br> 7. Admin runs a **test conversation** in staging to validate WISMO and discovery. |

---

## 3. Feature Catalogue (v0.6.0)

**Columns:**  
- **Section Name** – Thematic grouping.  
- **Feature ID** – Stable identifier (prefix **EC** = e-commerce v0.6.0).  
- **Priority** – Must Have / Nice to Have / Future.  
- **Feature** – Short name.  
- **Description** – High-level requirement.  
- **Tags** – Keywords for components and docs.  
- **User Journey IDs** – Related journeys from section 2.  
- **Rlse mapping** – Askable release ID where applicable.

### 3.1 Functional Requirements — Conversational Discovery & Catalog

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Discovery | EC-FUNC-01 | Must Have | Natural-language shopping goals | Accept open-ended goals (climate, occasion, budget, style) and map them to structured search parameters. | nl, catalog | UJ-EC-01 | AS-EC-6-1 |
| Discovery | EC-FUNC-01.1 | Must Have | Weather & locale context | Optional integration with weather or location context APIs (tenant-configured) to inform apparel suggestions. | weather, context | UJ-EC-01 | AS-EC-6-1 |
| Discovery | EC-FUNC-01.2 | Must Have | Budget and currency handling | Respect currency, taxes display rules, and max budget constraints in search and summarization. | pricing | UJ-EC-01 | AS-EC-6-1 |
| Discovery | EC-FUNC-01.3 | Must Have | Catalog retrieval & grounding | Retrieve products from Shopify (or synced index) and **ground** spoken recommendations in real SKUs, titles, and URLs. | shopify, rag | UJ-EC-01 | AS-EC-6-1 |
| Discovery | EC-FUNC-01.4 | Must Have | Preference memory | Use v0.4.0 memory to recall size band, favorite colors, past orders (with consent). | memory | UJ-EC-01 | AS-EC-6-1 |
| Discovery | EC-FUNC-01.5 | Nice to Have | Outfit bundling | Suggest complementary items (top + bottom) when catalog relationships exist. | merchandising | UJ-EC-01 | AS-EC-6-1 |

### 3.2 Functional Requirements — WISMO & Logistics

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| WISMO | EC-FUNC-02 | Must Have | Order lookup by identifier | Look up orders via order name/number with **verification** rules defined per tenant (PII minimization). | orders | UJ-EC-02 | AS-EC-6-2 |
| WISMO | EC-FUNC-02.1 | Must Have | Fulfillment & tracking | Read fulfillment and tracking numbers from Shopify; call carrier APIs or tracking aggregation when configured. | logistics | UJ-EC-02 | AS-EC-6-2 |
| WISMO | EC-FUNC-02.2 | Must Have | Human-readable status | Summarize carrier events into ETA and delay explanations without inventing scan details. | voice, trust | UJ-EC-02 | AS-EC-6-2 |
| WISMO | EC-FUNC-02.3 | Nice to Have | Proactive delay alerts | When webhooks fire, agent can mention delay in a **new** session if policy allows. | webhooks | UJ-EC-02 | AS-EC-6-2 |

### 3.3 Functional Requirements — Returns & Refunds

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Returns | EC-FUNC-03 | Must Have | Policy-grounded eligibility | Determine return eligibility using **retrieved** policy text and/or Shopify return rules—no fabricated windows. | policy | UJ-EC-03 | AS-EC-6-3 |
| Returns | EC-FUNC-03.1 | Must Have | Return initiation / RMA | Create or guide return flows via Shopify APIs where supported; idempotent requests. | shopify, idempotency | UJ-EC-03 | AS-EC-6-3 |
| Returns | EC-FUNC-03.2 | Must Have | Refund timeline communication | Explain processing times per policy and payment method. | support | UJ-EC-03 | AS-EC-6-3 |
| Returns | EC-FUNC-03.3 | Must Have | Escalation path | When automation cannot complete, summarize case for human agent with structured handoff. | handoff | UJ-EC-03 | AS-EC-6-3 |

### 3.4 Functional Requirements — Size & Fit

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Size & Fit | EC-FUNC-04 | Must Have | Size chart & SKU attributes | Load structured size charts and fit notes per SKU/variant. | catalog | UJ-EC-04 | AS-EC-6-4 |
| Size & Fit | EC-FUNC-04.1 | Must Have | Body constraint modeling | Accept user-stated constraints (e.g. wide hips, long torso) and map to guidance **without** medical claims. | fit | UJ-EC-04 | AS-EC-6-4 |
| Size & Fit | EC-FUNC-04.2 | Must Have | Safe disclaimers | Clear language that fit is guidance, not guarantee; link to return policy. | compliance | UJ-EC-04 | AS-EC-6-4 |

### 3.5 Functional Requirements — Complex Product Consultation

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Consultation | EC-FUNC-05 | Must Have | Spec retrieval & comparison | Retrieve comparable attributes for 2+ SKUs in a category (electronics, appliances). | specs | UJ-EC-05 | AS-EC-6-5 |
| Consultation | EC-FUNC-05.1 | Must Have | Tradeoff narrative | Explain tradeoffs in voice-friendly chunks (battery vs weight). | voice | UJ-EC-05 | AS-EC-6-5 |
| Consultation | EC-FUNC-05.2 | Must Have | Unknowns explicit | When spec missing, state uncertainty; do not guess numeric certifications. | grounding | UJ-EC-05 | AS-EC-6-5 |
| Consultation | EC-FUNC-05.3 | Nice to Have | Compatibility checks | e.g. charger type, RAM slots—only when data exists in catalog. | electronics | UJ-EC-05 | AS-EC-6-5 |

### 3.6 Functional Requirements — Commerce Platform & Admin

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs | Rlse mapping |
|--------------|------------|----------|---------|-------------|------|------------------|--------------|
| Platform | EC-FUNC-06 | Must Have | Shopify OAuth & token lifecycle | Tenant connects store; tokens stored encrypted; refresh/revocation handling. | oauth | UJ-EC-06 | AS-EC-6-6 |
| Platform | EC-FUNC-06.1 | Must Have | Scoped API access | Minimal scopes for order read, fulfillment, refunds as required by features. | security | UJ-EC-06 | AS-EC-6-6 |
| Platform | EC-FUNC-06.2 | Must Have | Webhook verification | Verify HMAC signatures for Shopify webhooks; ignore invalid payloads. | webhooks | UJ-EC-06 | AS-EC-6-6 |
| Platform | EC-FUNC-06.3 | Must Have | Rate limiting & backoff | Respect Shopify and carrier rate limits; exponential backoff and circuit breaking. | reliability | UJ-EC-06 | AS-EC-6-6 |
| Platform | EC-FUNC-06.4 | Must Have | Idempotent writes | Return/refund mutations use idempotency keys per best practices. | idempotency | UJ-EC-03 | AS-EC-6-6 |
| Platform | EC-FUNC-06.5 | Nice to Have | Staging / sandbox mode | Dry-run or test store hooks for merchant validation. | devops | UJ-EC-06 | AS-EC-6-6 |

---

### 3.7 Agentic AI Agents (E-Commerce)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Agentic AI Agents | EC-AGENT-01 | Must Have | Catalog Search Agent | Translates natural language goals into structured product queries and retrieves candidate SKUs. | agent, catalog | UJ-EC-01 |
| Agentic AI Agents | EC-AGENT-02 | Must Have | Order Resolution Agent | Orchestrates order lookup, fulfillment reads, and tracking summarization. | agent, orders | UJ-EC-02 |
| Agentic AI Agents | EC-AGENT-03 | Must Have | Returns Agent | Checks policies, eligibility, and drives return/refund tools with confirmations. | agent, policy | UJ-EC-03 |
| Agentic AI Agents | EC-AGENT-04 | Must Have | Fit Advisor Agent | Combines charts, SKU text, and user inputs into size recommendations. | agent, fit | UJ-EC-04 |
| Agentic AI Agents | EC-AGENT-05 | Must Have | Spec Advisor Agent | Builds comparison matrices and answers follow-up spec questions from retrieved data. | agent, specs | UJ-EC-05 |

---

### 3.8 Agentic AI Workflows

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Workflows | EC-WF-01 | Must Have | Discovery workflow | 1) Parse goal → 2) Resolve locale/weather if enabled → 3) Query catalog → 4) Rank & explain → 5) Offer PDP links (allowlisted). | workflow | UJ-EC-01 |
| Workflows | EC-WF-02 | Must Have | WISMO workflow | 1) Verify identity/entitlement → 2) Read order → 3) Read fulfillments → 4) Fetch tracking → 5) Summarize ETA. | workflow | UJ-EC-02 |
| Workflows | EC-WF-03 | Must Have | Returns workflow | 1) Identify line item → 2) Ground policy → 3) If eligible, idempotent return create → 4) Confirm refund expectations → 5) Else escalate. | workflow | UJ-EC-03 |
| Workflows | EC-WF-04 | Must Have | Fit consultation workflow | 1) Resolve SKU → 2) Load chart → 3) Capture constraints → 4) Recommend with disclaimers. | workflow | UJ-EC-04 |
| Workflows | EC-WF-05 | Must Have | Spec comparison workflow | 1) Resolve two+ SKUs → 2) Align attributes → 3) Narrate comparison → 4) Handle follow-ups with retrieval. | workflow | UJ-EC-05 |

---

### 3.9 Non-Functional Requirements (Performance, Scalability, Availability)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Non-Functional Requirements | EC-NFR-01 | Must Have | Voice turn latency | P95 **conversation response** (client audio to first agent audio) within targets defined in perf docs for commerce pilots; no regression vs v0.5.0 baselines on comparable hardware. | latency, voice | UJ-EC-01–05 |
| Non-Functional Requirements | EC-NFR-01.1 | Must Have | Partner API latency budget | Shopify and carrier calls complete within configurable budgets; parallelize reads where safe. | api | UJ-EC-02–03 |
| Non-Functional Requirements | EC-NFR-02 | Must Have | Concurrency | Support concurrent commerce sessions per tenant consistent with WS/app scaling limits. | scalability |  |
| Non-Functional Requirements | EC-NFR-03 | Must Have | Availability | Commerce features degrade gracefully: if Shopify unavailable, agent explains and offers retry/human path—no silent failure. | reliability | UJ-EC-02–03 |

---

### 3.10 Other AI Requirements (Voice & Language)

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Voice | EC-AI-01 | Must Have | Multilingual commerce UX | English + Indic languages as supported by existing voice stack; product names may stay in catalog language. | voice | UJ-EC-01–05 |
| Voice | EC-AI-02 | Nice to Have | Brevity controls | Configurable max spoken length for lists (e.g. “top 3 picks”) to reduce fatigue. | voice | UJ-EC-01 |

---

### 3.11 Security Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Security Requirements | EC-SEC-01 | Must Have | Tenant isolation | Orders and tokens for merchant A are never accessible to merchant B. | multi-tenancy | UJ-EC-02–06 |
| Security Requirements | EC-SEC-02 | Must Have | PII minimization | Only request and echo minimum PII for verification; log redaction for order payloads. | privacy | UJ-EC-02–03 |
| Security Requirements | EC-SEC-03 | Must Have | OAuth & secret storage | Encrypt tokens at rest; rotate; audit connect/disconnect. | oauth | UJ-EC-06 |
| Security Requirements | EC-SEC-04 | Must Have | Open redirect prevention | Product URLs only to **allowlisted** merchant domains or configured PDP patterns. | web | UJ-EC-01 |

---

### 3.12 Observability Requirements

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Observability | EC-OBS-01 | Must Have | Tool call metrics | Counts and latencies for Shopify/logistics tool calls; error codes. | metrics |  |
| Observability | EC-OBS-02 | Must Have | Structured commerce logs | Correlation IDs across WS session, order id, idempotency key for writes. | logging | UJ-EC-03 |
| Observability | EC-OBS-03 | Nice to Have | Merchant-facing summary | Weekly email or dashboard slice for failed API rates (future dashboard tie-in). | ops | UJ-EC-06 |

---

### 3.13 Future Items / Roadmap (Beyond v0.6.0)

> Explicitly **out of scope** for v0.6.0 unless pulled in by exception.

| Section Name | Feature ID | Priority | Feature | Description | Tags | User Journey IDs |
|--------------|------------|----------|---------|-------------|------|------------------|
| Future | EC-FUT-01 | Future | Subscription commerce | Replenishment flows, subscribe-and-save. | subscriptions |  |
| Future | EC-FUT-02 | Future | Loyalty & offers | Points, coupons, stackable promos with safe validation. | loyalty |  |
| Future | EC-FUT-03 | Future | In-store / omnichannel | Inventory by store location, BOPIS. | retail |  |
| Future | EC-FUT-04 | Future | Visual search | Image-based “find similar” requires separate ML stack. | vision |  |

---

## 4. Functional Area Mapping (v0.6.0)

### 4.1 Askable Widget (Voice + Text)

- Primary features: `EC-FUNC-01`–`EC-FUNC-05`, `EC-AI-01`–`EC-AI-02`, `EC-SEC-04`
- Related journeys: `UJ-EC-01`–`UJ-EC-05`
- Implementation notes: Reuse CSP-safe audio pipeline from v0.2.0+; v0.3.0+ client VAD/noise optional.

### 4.2 WS Service (Tools, Session, Memory)

- Primary features: `EC-AGENT-01`–`EC-AGENT-05`, `EC-WF-01`–`EC-WF-05`, `EC-NFR-01`
- Backend: `apps/askable` voice-proxy / tool routing; context builder from v0.4.0.

### 4.3 Commerce Integrations (Shopify, Logistics)

- Primary features: `EC-FUNC-02`, `EC-FUNC-03`, `EC-FUNC-06`–`EC-FUNC-06.5`, `EC-SEC-01`–`EC-SEC-03`
- Related journeys: `UJ-EC-02`, `UJ-EC-03`, `UJ-EC-06`

### 4.4 Knowledge & Catalog Grounding

- Primary features: `EC-FUNC-01.3`, `EC-FUNC-03`, `EC-FUNC-04`, `EC-FUNC-05`
- Knowledge Service / indexed product feeds as configured per tenant.

### 4.5 Dashboard / CMS (Merchant Configuration)

- Primary features: `EC-FUNC-06`, `EC-FUNC-06.5`, `UJ-EC-06`
- Align with CMS-driven agent and site config patterns (`/cms/*`).

### 4.6 Security, Observability, NFR

- Security: `EC-SEC-01`–`EC-SEC-04`
- Observability: `EC-OBS-01`–`EC-OBS-03`
- NFR: `EC-NFR-01`–`EC-NFR-03`

---

## 5. Acceptance Criteria (High-Level)

### Conversational discovery

- For a scripted set of **10+** natural-language goals across apparel and fitness, the agent returns **only** products present in the tenant catalog (or clearly states “no match”) with **correct** price and link domain.
- Weather-aware suggestions (when enabled) **do not** claim precision unavailable from the weather provider (e.g. no fabricated humidity numbers).

### WISMO

- For test orders in a **sandbox** store, the agent returns correct **status**, **carrier**, and **tracking** when present; when absent, explains next steps without inventing tracking events.

### Returns & refunds

- Eligibility outcomes **match** policy documents or Shopify rules in test cases; any **write** (return/refund) is **idempotent** and produces no duplicate side effects on retry.

### Size & fit

- Recommendations cite **size chart or SKU text**; disclaimers always present; no medical or body-shaming language in copy review checklist.

### Complex consultation

- Comparisons use **retrieved** spec fields; answers to “unknown” attributes are explicitly uncertain.

### Security & ops

- Cross-tenant access attempts **fail closed** with audit log.
- OAuth tokens **encrypted**; disconnect revokes usable access in tests.

### Non-functional

- No **P0/P1** defects open at release; commerce E2E/smoke paths pass on staging.
- Partner API failures produce **user-visible** graceful messaging and logged correlation IDs.

---

## 6. Traceability

| Rlse feature ID | PRD sections |
|-----------------|--------------|
| **AS-EC-6-1** | EC-FUNC-01.x, EC-AGENT-01, EC-WF-01 |
| **AS-EC-6-2** | EC-FUNC-02.x, EC-AGENT-02, EC-WF-02 |
| **AS-EC-6-3** | EC-FUNC-03.x, EC-AGENT-03, EC-WF-03 |
| **AS-EC-6-4** | EC-FUNC-04.x, EC-AGENT-04, EC-WF-04 |
| **AS-EC-6-5** | EC-FUNC-05.x, EC-AGENT-05, EC-WF-05 |
| **AS-EC-6-6** | EC-FUNC-06.x, EC-SEC-03, EC-OBS-01–02 |

---

*End of PRD v0.6.0*
