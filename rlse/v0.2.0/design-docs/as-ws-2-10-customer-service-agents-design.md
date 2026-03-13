# Design: AS-WS-2-10 — Customer Service Agents with Data & Display Intents (v1)

**Version:** v0.2.0  
**Last updated:** 2026-03-13 (Implemented in code for HappyInvestor.in demo)

---

## Summary

Customer service agents in Askable are conversational AI agents specialised for post‑sales service, account queries, and issue resolution across industries such as banking and wealth management, insurance, e‑commerce, SaaS, healthcare, and logistics. They need to combine **knowledgeable answering** from a shared knowledge base (policies, FAQs, SOPs) with **user‑specific context** (account details, transaction history, portfolios, tickets) while staying compliant with role‑specific and regulatory guardrails. In many enterprises, these agents also act as the “front door” to existing customer portals or dashboards, so they must not only answer questions but also **drive the on‑screen experience** by surfacing the right tab, report, or visualization in real time without breaking the session. In v1 of AS‑WS‑2‑10 we extend the existing support / customer‑service agent pattern with (1) a unified **customer‑context tool** that can pull data from either a configured Knowledge Source or a tenant‑specific user data API, and (2) a **display/navigation intent** that lets the agent tell the UI which dashboard tab to show while it is answering, so the voice/text conversation and the visual context stay in sync. The design intentionally separates the logical “customer context tool” and “display/navigation intent” from the underlying connectors and dashboards so that future industries, data sources, and UIs can plug into the same abstractions without re‑training or re‑wiring agents.

---

## Use cases and workflows

| # | Use case | Industry examples | Primary workflow (high level) | Data/knowledge used | Display / navigation behavior |
|---|----------|-------------------|-------------------------------|----------------------|-------------------------------|
| 1 | Account & portfolio queries for existing customers | **Wealth management, retail brokerage** | Customer asks “What is my current portfolio allocation?” → Agent authenticates/identifies customer (outside scope here), calls **customer‑context tool** to pull portfolio snapshot + latest statements → explains holdings, risk, and recent changes in natural language. | User‑data API for portfolio, positions, transactions; knowledge source for investment policy and disclaimers. | Agent raises a **navigate‑tab intent** to focus the “Portfolio Overview” or “Holdings” tab while verbal answer streams, so charts and tables align with the explanation. |
| 2 | Ticket lookup & status updates | **SaaS support, IT helpdesk, banking ops** | Customer asks “What’s the status of my last support ticket?” → Agent calls customer‑context tool with ticket or user identifier → summarises status, SLA, and next steps; may ask clarifying questions or open a new case. | User‑data API for tickets/cases; knowledge source for support policies and escalation rules. | Agent navigates to “Tickets” or “Cases” tab showing the matching ticket and highlights status while describing it, without disconnecting the WS session. |
| 3 | Policy / terms clarification with personalized impact | **Insurance, lending, wealth management** | Customer asks “If I withdraw ₹50,000 today, is there a penalty?” → Agent fetches client‑specific limits and fee schedules from user‑data API and cross‑checks global policy docs in Knowledge Service → explains answer with clear caveats and compliance prompts. | Knowledge source for official policy; user‑data API for account limits, fees, tax flags. | Agent navigates to “Account Details” or “Fees & Limits” tab, showing relevant tables while answering; future UIs can highlight the specific row/section. |
| 4 | Order / transaction history and disputes | **E‑commerce, payments, brokerage** | Customer asks “Why was I charged twice for this order?” → Agent queries order/transaction history via customer‑context tool → walks through relevant entries and suggests next actions (refund, dispute, escalation) based on policies. | User‑data API for orders/transactions; knowledge source for refunds/disputes policy. | Agent navigates to “Transactions” or “Orders” tab filtered to the relevant record; same navigate‑tab intent pattern applies regardless of dashboard implementation. |
| 5 | Guided troubleshooting flows | **Telco, SaaS, device OEMs** | Customer states a problem (“My app keeps logging me out”) → Agent uses knowledge source to follow a troubleshooting script and may fetch device/account flags via user‑data API → steps the user through actions and captures outcome. | Knowledge source for troubleshooting runbooks; optional user‑data API for device flags, feature toggles. | Agent navigates to “Support” or “Troubleshooting” tab (or a guided flow pane) when a structured workflow is active, then returns to Overview when done. |

In the HappyInvestor.in wealth‑management demo, we will instantiate this pattern for two demo users (“Karthik” and “Aneesh”) with simulated portfolio and risk data; however, the dashboard and demo wiring are **implementation details only** and are not part of this v1 design scope.

---

## Considerations

- **Alternatives for data access tools:**  
  - (A) Separate Gemini tools for each connector (e.g. `fetch_knowledge_from_source`, `fetch_user_profile_from_api`, `fetch_positions_from_api`) tightly coupled to specific APIs.  
  - (B) A single **customer‑context tool** with a typed `source` parameter and optional fields (`knowledgeSourceId`, `userDataEndpoint`, `customerId`) that the runtime maps onto the right connector.  
  - Chosen: **(B)** to keep the LLM surface area small and stable, while allowing the backend to evolve connectors and routing rules without re‑prompting every agent.
- **Alternatives for display/navigation:**  
  - (A) Let the UI infer navigation purely from tool responses (e.g. “if response includes portfolio positions, go to Portfolio tab”).  
  - (B) Give the agent an explicit **navigation tool** or intent so it can express what the user should see.  
  - Chosen: **(B)** via a first‑class **navigate‑tab intent**, because it keeps responsibilities clear (agent decides what is relevant; UI decides how to render) and aligns with the existing `display-url` / `form_*` intent pattern.
- **Constraints:**  
  - Must reuse existing `AskbAgent` schema (`type`, `configuration`, `knowledgeSourceIds`) and WS session structure (session carries `siteId`, `systemPrompt`, `collectDataEnabled`, e‑commerce and handoff flags).  
  - Must be compatible with both website WS flows and phone/Exotel flows, though the **dashboard navigation intent is only meaningful for web‑based UIs** in v1.  
  - Tooling must respect existing compliance prompts for **customer support role** and not leak raw internal API URLs or PII in logs.
- **Risks:**  
  - Poor tool instructions could lead to over‑fetching or under‑fetching (e.g. calling customer‑context tool for every utterance); mitigated by providing clear “when to call” guidance and caching results in session state.  
  - Tab identifiers may drift across different dashboards/tenants; mitigated via a simple contract where each UI registers a stable set of `tabId`s and maps them to actual routes/components.
- **Dependencies:**  
  - Knowledge Service & Knowledge Source (`apps/knowledge-source`, `apps/knowledge-service`) for search/QA.  
  - Existing websocket tooling (`voice-proxy.js`, `gemini-connection.ts`) and intent infrastructure (`intent-messages.ts`, `display-url`, `form_*` intents).  
  - Future workflow engine integration for multi‑step customer‑service workflows, but v1 can operate at single‑session scope.

---

## Design choice and rationale

### 1. Customer‑context tool (Knowledge Source + User Data API) — v1

**Tool surface (LLM‑facing):**

- Introduce a **single Gemini tool** for customer‑service agents, tentatively named `get_customer_context` (exact name to be finalised in implementation), with parameters:
  - `customerId: string` — logical identifier for the end‑customer (e.g. CRM/contact ID, portfolio ID, account number-token).  
  - `question: string` — natural‑language description of what the agent is trying to answer (for routing and query construction).  
  - `source: 'knowledge' | 'user_api' | 'combined'` — hint for which backing store(s) to hit.  
  - `knowledgeSourceId?: string` — optional; overrides default or `AskbAgent.knowledgeSourceIds[0]` when set.  
  - `userDataEndpoint?: string` — optional; relative or logical name for a configured user‑data API route (e.g. `'/api/customer-context'`, `'/api/portfolio'`), resolved server‑side from agent configuration.  
  - `additionalFilters?: Record<string, string>` — optional; key‑value filters (e.g. `{ accountType: 'demat', timeframe: '1M' }`).
- The tool returns a structured payload such as:
  - `success: boolean`  
  - `summaries: { source: 'knowledge' | 'user_api'; title?: string; summary: string; confidence?: number }[]`  
  - `rawData?: unknown` (opaque JSON for UI logging / secondary processing)  
  - `debugInfo?: { usedKnowledgeSourceId?: string; usedEndpoint?: string }` (not exposed to end user).

**Runtime mapping & connectors (backend‑facing):**

- The websocket server (or an associated service module) implements the `get_customer_context` handler as a **router**:
  - If `source === 'knowledge'` or `source === 'combined'`, it calls the Knowledge Service search/answer API for the resolved `knowledgeSourceId`.  
  - If `source === 'user_api'` or `source === 'combined'`, it calls the configured user‑data API route (per‑agent configuration, not hard‑coded in prompts) with `customerId` and any filters.  
  - For `combined`, results from both sides are merged with labelled `source` fields so the LLM can explain how policy and personal data interact (e.g. “According to policy X and your specific account settings…”).
- Agent configuration gains a **customer‑context config block**, for example:
  - `configuration.customerContextConfig?: { defaultSource?: 'knowledge' | 'user_api' | 'combined'; defaultKnowledgeSourceId?: string; userDataApiRoutes?: { profile?: string; portfolio?: string; tickets?: string } }`.  
  - This keeps raw URLs out of prompts and allows future connectors (data warehouse, CRM, etc.) to be added by extending this config and the router, **without changing the LLM‑visible tool contract**.

**When and how the agent uses the tool:**

- Support / customer‑service agents (type `support`, optionally tagged as “customer_service” role in prompt builder) receive explicit instructions (in their system section) to:
  - Use `get_customer_context` when answering questions that depend on **who this specific user is** (balances, portfolios, ticket status, personalised eligibility, etc.), rather than global FAQ;  
  - Prefer **knowledge‑only** search for generic policy or “how does X work?” questions;  
  - Use **combined mode** when both personal and policy context matter (e.g. “Can I withdraw X without penalty?”).
- Session‑level caching ensures that repeated questions in the same session reuse previous tool outputs instead of re‑calling the APIs; this is handled in the workflow/session layer, not by the LLM.

**Rationale:**

- A single, stable, tool name with a small parameter surface is easier to document, test, and extend than numerous domain‑specific tools, and it matches how human agents think (“look up customer context for this question”).  
- Abstracting over knowledge vs user‑data connectors aligns with the workflow‑engine and model‑agnostic architecture: the LLM only knows that it asks for “customer context” and gets back labelled summaries.  
- The design keeps tenant‑specific implementation details (which Knowledge Source, which API route) in **configuration**, which fits multi‑tenant Askable deployments.

---

### 2. Display / navigation intent for dashboard tabs — v1

**Intent shape:**

- Extend the existing **intent messaging layer** (currently `display-url`, `form_field_update`, `form_submit`) with a new intent:
  - Type: `type: 'intent'`  
  - Intent: `'navigate-tab'` (or `'display-tab'`, to be finalised)  
  - Payload: `{ tabId: string; reason?: string; focusSectionId?: string }`
- The **contract** between WS server and UI:
  - `tabId` is a **stable logical identifier** (e.g. `'overview'`, `'portfolio'`, `'transactions'`, `'tickets'`, `'support'`) defined per dashboard, not a URL.  
  - `reason` is a human‑readable explanation (e.g. “User asked about portfolio holdings, show Portfolio tab”).  
  - `focusSectionId` is optional; future dashboards can use it to scroll/highlight a specific widget or card within a tab.

**How the agent triggers navigation:**

- Customer‑service agents are given an explicit, lightweight **navigation tool** (e.g. `navigate_dashboard_tab`) whose sole job is to tell the runtime which `tabId` should be in focus:
  - Parameters: `{ tabId: string; reason?: string }`.  
  - Tool implementations on the server **do not perform navigation directly**; instead, they emit a `navigate-tab` intent message to the connected client while the conversation continues.
- When the Gemini tool call for `navigate_dashboard_tab` is received in the WS layer:
  - The server validates `tabId` against an allow‑listed set configured for that tenant / application (e.g. `{ overview, portfolio, holdings, risk, transactions, tickets }` for HappyInvestor.in).  
  - If valid, it sends a `navigate-tab` intent over the WS channel to the browser widget that is hosting the dashboard.  
  - The WS session remains active; audio and text responses continue streaming as normal, so navigation is **non‑disruptive**.

**Agent behaviour guidance:**

- System prompts for customer‑service agents include guidance such as:
  - “Whenever the user asks about a topic that is best understood with a specific dashboard view (e.g. portfolio, transactions, tickets), first decide which tab is most relevant and call `navigate_dashboard_tab` with that tab id while you are answering.”  
  - “Do not over‑navigate: only change tabs when it clearly helps the user understand the answer; avoid rapid tab switching that could confuse them.”
- For the HappyInvestor.in demo, expected mappings include:
  - Portfolio or holdings questions → `portfolio` tab.  
  - Performance or risk questions → `performance` or `risk` tab.  
  - Cash movements or history questions → `transactions` tab.  
  - Generic queries → `overview` tab.

**Rationale:**

- Making tab navigation an explicit, typed intent keeps the UI **loosely coupled** to the agent: dashboards can be implemented in different apps (Askable, separate customer portals) as long as they understand `navigate-tab` intents.  
- The pattern mirrors `display-url`: the agent decides *what* should be surfaced; the client decides *how* and *where* to show it, including animations, chart selections, or sidebars, without changing WS logic.  
- Keeping navigation as a side‑effecting tool call (vs inferring from every answer) simplifies observability — each navigation is a discrete, loggable event tied to a question and tool call.

---

### 3. Extensibility and future versions

- **Additional connectors:** Future versions can extend `customerContextConfig` and the tool router to support more sources (e.g. CRM, data warehouse, ticketing platforms) while keeping the same `get_customer_context` tool name and response shape. Connectors become pluggable modules with their own schemas, but the LLM sees a consistent contract.  
- **Richer display intents:** Beyond `navigate-tab`, we can introduce intents like `highlight-metric`, `open-drawer`, or `show-comparison`, all following the same secure allowlist pattern, letting richer dashboards evolve without retraining agents.  
- **Workflow engine integration:** The customer‑service agent’s calls to `get_customer_context` and `navigate_dashboard_tab` can later be captured as **workflow steps** in the workflow engine (e.g. “Resolve billing enquiry” workflow), reusing the same tool surfaces but adding stateful orchestration, retries, and human‑in‑the‑loop approvals where needed.  
- **Multi‑channel parity:** The same customer‑context tool can be reused for phone agents; while `navigate-tab` is web‑only, the underlying logic (e.g. “for this question, show Portfolio context”) can be reused to power **agent assist** dashboards for human agents or supervisor consoles.

---

## Files to create or modify (implementation plan, not in scope for this doc)

- **Design:** `rlse/v0.2.0/design-docs/as-ws-2-10-customer-service-agents-design.md` (this document).  
- **Agent config & tools:** Extend agent configuration and tool‑building code in Askable WS (e.g. session/agent config types, Gemini tool declarations in `gemini-connection.ts` / `voice-proxy.js`) to add `customerContextConfig`, `get_customer_context`, and `navigate_dashboard_tab`.  
- **Intent messaging:** Extend `intent-messages.ts` with the `navigate-tab` intent types and helpers.  
- **Prompts:** Update customer‑support / customer‑service role prompts to describe when and how to call the customer‑context tool and navigation tool.  
- **Tests & demo wiring:** Add unit/integration tests for tool routing and intent emission, and wire the HappyInvestor.in demo dashboard to respond to `navigate-tab` intents; these dashboard details are out of scope for this design and are covered by the demo implementation.

