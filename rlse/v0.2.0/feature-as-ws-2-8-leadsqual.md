# Feature: AS-WS-2-8 — LeadsQual Agent Flows

**Feature ID:** AS-WS-2-8  
**Version:** v0.2.0  
**Status:** Complete  
**Last updated:** 2026-03-07

---

## Summary

LeadsQual agents are specialized website agents that qualify inbound leads before moving them from "lead" to "MQL" (Marketing Qualified Lead). They are typically deployed as embeddable agents on websites. The feature includes: (1) a new create-agent page as the default, using the prompt builder from `apps/askable/src/prompts`; (2) moving the existing create-agent page to `/create-agent/v1`; (3) agent type `leads-qual` with configurable qualifying questions, data collection, email, and optional CRM integration; (4) an `/agents/[agent-id]` page showing the embedded agent and real-time leads/qualification state.

---

## Scope

### In scope

- **Create-agent routing:** Default `/create-agent` uses the new builder; existing simple form at `/create-agent/v1`.
- **New create-agent page:** Uses prompt builder (role, industry, category, values, compliance) from `apps/askable/src/prompts`; supports agent types including `leads-qual`; all options needed for the new agent builder.
- **LeadsQual agent definition:**
  1. Configurable questions to understand lead information before marking the lead for the next step (lead → MQL).
  2. Collect data about the lead (name, email, phone, qualifiers).
  3. Send collected data by email.
  4. Optional: push lead and qualification results to CRM when configured.
  5. Optional: update lead status in CRM (e.g. to MQL).
- **Agents page:** `/agents/[agent-id]` with left side: embedded agent, type, category, name; right side (for leads-qual): real-time leads data collected and qualification state.
- **Workflow:** Define LeadsQual workflow with optional CRM config (push lead + qualification results/status).

### Out of scope

- Full CRM connector implementations (e.g. Salesforce/HubSpot); interface and config only for v0.2.0.
- PreSales (AS-WS-2-9) and Customer Service (AS-WS-2-10) agent builder flows.

---

## Acceptance criteria

1. Visiting `/create-agent` shows the new create-agent page (prompt builder + agent options).
2. Visiting `/create-agent/v1` shows the existing simple create-agent form (systemPrompt textarea, qna/support).
3. New create-agent supports agent type `leads-qual` and stores LeadsQual config (qualifying questions, data collection, email recipients, optional CRM config).
4. API accepts and persists full configuration for leads-qual (questions, email, CRM placeholders).
5. `/agents/[agent-id]` displays the agent (embedded widget), type/category/name on the left, and for leads-qual agents a real-time section for leads data and qualification state on the right.
6. LeadsQual flow: collect data → qualify → optional email send → optional CRM push and status update (stubbed or minimal implementation where CRM is not yet integrated).

---

## Technical notes

- **Data model:** LeadsQual config in `AskbAgent.configuration` (JSON). Optional table for lead sessions/qualification state for listing on agents page (or use Redis summary keys by agent).
- **API:** Create-agent accepts type `leads-qual` and extended configuration; GET agent by id; GET agent leads/sessions for the right-hand panel.
- **Prompt builder:** Use `buildSystemSection(AgentPromptContext)` and resolvers; context from agent config (role, industry, category, valueSettings, complianceEnabled).
- **Design doc:** `rlse/v0.2.0/design-docs/as-ws-2-8-leadsqual-design.md`.

---

## Implementation notes

- **Create-agent:** Default `/create-agent` uses new page with prompt builder (role, industry, category, values, compliance) and LeadsQual options. Legacy form at `/create-agent/v1`.
- **API:** POST `/api/create-agent` accepts type `qna` | `support` | `leads-qual` | `leads` and full configuration (prompt builder fields, leadsQualConfig, leadsQualCrmConfig, summaryEmailRecipients). GET `/api/agents/[agentId]` and GET `/api/agents/[agentId]/leads` implemented.
- **Agents page:** `/agents/[agentId]` shows agent name/type/category, embedded askable-ws widget, and for leads-qual agents a real-time leads panel (polling `/api/agents/[agentId]/leads`).
- **LeadsQual workflow:** Data collection via existing send_collected_data and collectDataEnabled. Email via summaryEmailRecipients (AS-WS-2-12). CRM push/status update stubbed (log only; can be extended to POST to configured URLs).
- **LEADS_QUAL in prompt:** `buildFullSystemPrompt` (system-prompt.ts, widget-session routes, voice proxy, exotel-handler) accepts optional `leadsQualConfig` and appends a [LEADS_QUAL] block (qualifying questions, minAnswers, guidelines, and CRITICAL instruction to call send_collected_data in the same response when the lead is qualified).
- **Real-time leads:** Live entries are written when send_collected_data runs: Redis keys `conversation:live:agent:{agentId}:{sessionId}` (voice-proxy) and `storeLiveLeadData` (website-handler). GET `/api/agents/[agentId]/leads` returns `{ completed, live }`; agents page shows both.
- **Same-turn tool call:** [LEADS_QUAL] and tool description require the model to invoke send_collected_data in the same turn when qualifying (not only say "I will call it"); avoids conversation ending before the tool is called.
- **Test results:** Unit and integration test stdout for this feature are under `apps/askable/test-results/v0.2.0/feature-as-ws-2-8/` (unit.log, integration.log). Integration tests may be skipped or fail without DB/Redis in local env.
- **Unit tests (AS-WS-2-8):** `src/__tests__/unit/lib/system-prompt-leadsqual.test.ts` (buildFullSystemPrompt + LEADS_QUAL), `src/__tests__/unit/lib/conversation-summary-leads.test.ts` (storeLiveLeadData, getLiveLeadsByAgentId), `src/__tests__/unit/api/create-agent-leadsqual.test.ts` (POST create-agent leads-qual), `src/__tests__/unit/api/agents-leads.test.ts` (GET leads API). **Integration test:** `src/__tests__/integration/agents/leadsqual.integration.test.ts` (create leads-qual agent, GET agent, GET leads).

---

## Related

- [askable-ws-server.md](../../apps/askable/askable-ws-server.md) — AS-WS-2-8 row
- [rlse-doc.md](./rlse-doc.md) — v0.2.0 planned scope
- Design: `design-docs/as-ws-2-8-leadsqual-design.md`
