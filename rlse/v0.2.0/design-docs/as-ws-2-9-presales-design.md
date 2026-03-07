# Design: AS-WS-2-9 — PreSales Agent Flows

**Version:** v0.2.0  
**Last updated:** 2026-03-07

---

## Summary

PreSales agents are **outbound sales-initiation** agents. They operate on **Sales Qualified Leads (SQLs)** already in the pipeline: the pre-sales agent takes a SQL from the CRM, initiates outbound contact, runs pre-sales workflows (questions, nurture, discovery) defined by the real sales agent at agent creation, and then either **(a)** schedules a time for a real sales agent call or **(b)** answers the lead’s questions and transfers the conversation to a real agent. This is distinct from **LeadsQual** agents, which are **inbound** and qualify anonymous website visitors from lead → MQL. The design adds agent type `presales`, configuration for pre-sales workflows and outcomes (schedule call, transfer), and integration points for SQL source and CRM updates.

---

## PreSales vs LeadsQual — Scope and Differentiation

| Dimension | **LeadsQual (AS-WS-2-8)** | **PreSales (AS-WS-2-9)** |
|-----------|----------------------------|---------------------------|
| **Direction** | **Inbound** — visitor comes to website | **Outbound** — agent initiates contact to a lead already in pipeline |
| **Lead stage** | Lead (anonymous or identified) → **MQL** | **SQL** (Sales Qualified Lead) already in CRM/pipeline |
| **Primary goal** | Qualify and collect data; move lead to MQL; optional CRM push | Move SQL to next step via pre-sales tasks; then schedule call or transfer to human |
| **Who defines flow** | Qualifying questions and data collection configured by Marketing at agent creation | **Pre-sales workflows** (tasks, questions, nurture steps) defined by **sales team** at agent creation |
| **Typical deployment** | Website-embedded widget; visitor starts conversation | Outbound (phone/email-triggered or “call this SQL” from CRM); system or sales agent starts conversation with a specific SQL |
| **Outcomes** | MQL marked; data collected; email/CRM | **(a)** Schedule time for real agent call **(b)** Answer questions and transfer to real agent (warm handoff) |
| **Data source** | Session/visitor only | **SQL context** from CRM (name, company, stage, history) passed into session |

**PreSales scope (in scope for AS-WS-2-9):**

- Outbound sales initiation: conversation is started **for** a specific SQL (e.g. “call this lead” from CRM or scheduled outbound).
- Pre-sales workflows defined at agent creation: tasks the AI must perform before an outcome (e.g. ask pre-sales questions, nurture, discovery).
- Two primary outcomes:
  1. **Schedule call:** Book a time for a real sales agent to call the SQL.
  2. **Transfer to agent:** Answer SQL’s questions and then hand off to a real agent (warm handoff).
- Optional extensions: confirm interest, capture objections and responses, update CRM (e.g. “pre-sales contacted”, “call scheduled”, “transferred”).

**Out of scope for v0.2.0 (or deferred):**

- Full CRM connector for “list of SQLs” and automatic dialling; v0.2.0 can assume SQL context is provided when the session is started (e.g. from CRM UI or API).
- Complex multi-step campaign logic (e.g. multiple nurture touches over days); single-session pre-sales flow first.

---

## Considerations

- **Alternatives:** (1) Single “sales” agent type covering both inbound qual and outbound pre-sales — rejected to keep LeadsQual (inbound) and PreSales (outbound) semantics and config separate. (2) Pre-sales as a “mode” of LeadsQual — rejected because direction (inbound vs outbound) and lead stage (lead vs SQL) differ. (3) Workflows as code/scripts vs config — chosen: config-driven workflows (tasks, questions, outcome rules) defined at agent creation so sales agents can configure without code.
- **Constraints:** Existing `AskbAgent` and create-agent API use `type` and `configuration`; must add `presales` type and `preSalesConfig`. Handoff and scheduling already exist (AS-WS-2-6, calendar/scheduling may be stubbed). SQL context must be supplied when starting a presales session (e.g. widget or phone session initialized with `sqlContext`).
- **Risks:** CRM integration for SQL list and outbound trigger is optional for v0.2.0; focus on session-level behavior and config so that when CRM calls “start presales session for this SQL”, the agent has the right config and context.
- **Dependencies:** AS-WS-2-6 (handoff), AS-WS-2-7 (data collection), AS-WS-2-8 (LeadsQual) for patterns; optional use of AS-WS-2-11 (e-commerce) for product discovery during pre-sales.

---

## Design choice and rationale

### 1. Agent type and configuration

- **Agent type:** Add `presales` to allowed types: `qna` | `support` | `leads-qual` | `leads` | **`presales`**.
- **PreSales config in `AskbAgent.configuration`:**
  - **preSalesConfig:**  
    - **workflows:** List of pre-sales workflow steps (e.g. “ask discovery questions”, “nurture”, “objection handling”). Each step can have: name, type (e.g. `questions` | `nurture` | `objection_handling`), optional questions/list of prompts, and optional guidelines.  
    - **outcomes:** Allowed outcomes for the session: `schedule_call` (book time for real agent), `transfer_to_agent` (warm handoff). At least one required.  
    - **scheduleCallConfig** (optional): When `schedule_call` is an outcome — e.g. calendar link, availability text, or webhook to booking system (can be stubbed).  
    - **transferConfig** (optional): When `transfer_to_agent` is an outcome — reuse handoff config (e.g. handoff phone numbers, qualification summary) from AS-WS-2-6.
  - **collectDataEnabled:** Can be true to capture any new data from the SQL during pre-sales (e.g. preferred time, objections).
  - **summaryEmailRecipients:** As today; pre-sales summary can be sent to sales agent or team.
  - **crmConfig** (optional): For updating CRM after outcome (e.g. “pre_sales_contacted”, “call_scheduled”, “transferred”); same pattern as LeadsQual CRM config (stubbed if no connector).

Rationale: Workflows defined at agent creation give sales agents control; outcome-based design keeps scope clear (schedule vs transfer) and allows future outcomes (e.g. “nurture only”, “disqualified”) without breaking existing agents.

### 2. SQL context into session

- When a presales session is started, the **SQL context** (e.g. name, company, stage, previous notes) must be available to the agent. Options:
  - **Website/widget:** Session creation (e.g. `/api/askable/widget-session` or equivalent) accepts optional `sqlContext` (or `leadContext`) and injects it into the system or user section so the agent “knows who they’re talking to.”
  - **Phone/Exotel:** Outbound call or click-to-call from CRM could pass SQL id/context in query params or headers; backend resolves SQL from CRM or from a small “outbound context” store and injects into session.
- For v0.2.0: Define a **session-level `sqlContext`** (or `presalesContext`) in the API and in the prompt/context builder so that when present, the agent receives structured SQL info (e.g. “[PRESALES_CONTEXT] Lead: John, Company: Acme, Stage: SQL, Notes: …”). Full CRM fetch can be stubbed (caller provides context).

### 3. System prompt and tools

- **System prompt:** For type `presales`, build a **[PRESALES]** block (similar to [LEADS_QUAL]) that includes: (1) role (“you are a pre-sales agent; the lead is already a Sales Qualified Lead”); (2) the configured workflows (tasks, questions, guidelines); (3) allowed outcomes (schedule call, transfer to agent) and when to trigger each; (4) instruction to use tools for outcome (e.g. `schedule_call` tool, or handoff tool for transfer).
- **Tools:**  
  - **schedule_call** (or equivalent): When outcome is “schedule call”, agent invokes with proposed time/summary; backend can send to calendar webhook or return booking link (stubbed if needed).  
  - **transfer_to_agent** / handoff: Reuse existing handoff flow (AS-WS-2-6) when outcome is “transfer to agent” — agent calls handoff with summary.  
  - **send_collected_data:** Optional; when `collectDataEnabled`, capture new data from SQL (e.g. objections, preferred slot).
- **User section:** Include [PRESALES_CONTEXT] (SQL context) when `sqlContext` is present so the agent has lead identity and history.

### 4. API and create-agent

- **POST /api/create-agent:** Accept `type: 'presales'` and `preSalesConfig` (workflows, outcomes, scheduleCallConfig, transferConfig), plus optional `crmConfig` for presales outcome updates. Validation: at least one outcome; workflows array optional but recommended.
- **Session creation (widget/phone):** Accept optional `sqlContext` / `presalesContext`; pass through to prompt builder and store in session for tool use if needed.
- **GET /api/agents/[agentId]:** Already returns agent; ensure `presales` type and `preSalesConfig` are returned in configuration.

### 5. Create-agent UI

- **Default create-agent page:** Add agent type **PreSales** alongside QnA, Support, LeadsQual. When PreSales is selected, show:
  - Pre-sales workflow builder: add steps (e.g. “Discovery questions”, “Nurture”, “Objection handling”) with optional questions and guidelines.
  - Outcome selection: “Schedule call for real agent” and/or “Transfer to real agent (warm handoff)” with optional schedule config and handoff config.
  - Optional: SQL context source (e.g. “Passed when session starts”) and optional CRM update config (stubbed).
- Reuse prompt builder (role, industry, category) as with LeadsQual; system prompt can include “pre-sales” role and workflow instructions.

### 6. Other workflows (extensions)

- **Nurture-only:** Outcome “nurture” — no schedule or transfer in this session; update CRM and optionally schedule a follow-up pre-sales session later (future).
- **Disqualify:** If SQL is not interested, outcome “disqualify” with reason; update CRM (future).
- **Product discovery:** During pre-sales, use e-commerce tools (AS-WS-2-11) if enabled to recommend products and then schedule or transfer (v0.2.0 can support if e-commerce is already enabled on the agent).

These can be added as additional outcome types in `preSalesConfig.outcomes` and in the prompt/tools in a later iteration.

### 7. Files to create or modify

- **Design:** `rlse/v0.2.0/design-docs/as-ws-2-9-presales-design.md` (this doc).
- **Feature:** `rlse/v0.2.0/feature-as-ws-2-9-presales.md`.
- **Config types:** `apps/askable/src/lib/db/agentConfig.ts` — add `PreSalesConfig`, `PresalesWorkflowStep`, outcome types, and optional `scheduleCallConfig` / `transferConfig`; extend `AgentConfig` with `preSalesConfig`.
- **Create-agent API:** `apps/askable/src/app/api/create-agent/route.ts` — allow `presales` type and validate/store `preSalesConfig`.
- **Prompt building:** Add [PRESALES] and [PRESALES_CONTEXT] in system/user section builder (e.g. in `apps/askable/src/prompts` or `build-from-config` and widget-session/voice-proxy); add `schedule_call` tool and wire handoff for transfer.
- **Session/context:** Widget-session and (if applicable) Exotel/phone session — accept `sqlContext`/`presalesContext` and pass to prompt/context.
- **Create-agent UI:** Add PreSales type and workflow/outcome form in `apps/askable/src/app/create-agent/page.tsx` (or equivalent).
- **Agents page:** Optionally show presales-specific state (e.g. “Scheduled” vs “Transferred”) for presales agents; can reuse or extend leads/sessions API with outcome type.

---

## Reference

- LeadsQual design: `rlse/v0.2.0/design-docs/as-ws-2-8-leadsqual-design.md`
- Feature AS-WS-2-8: `rlse/v0.2.0/feature-as-ws-2-8-leadsqual.md`
- Askable WS server: `apps/askable/askable-ws-server.md` (AS-WS-2-9 row)
