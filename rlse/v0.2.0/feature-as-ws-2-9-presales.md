# Feature: AS-WS-2-9 — PreSales Agent Flows

**Feature ID:** AS-WS-2-9  
**Version:** v0.2.0  
**Status:** In Development  
**Last updated:** 2026-03-07

---

## Summary

PreSales agents are **outbound sales-initiation** agents. They operate on **Sales Qualified Leads (SQLs)** already in the pipeline: the agent takes a SQL from the CRM, initiates outbound contact, runs pre-sales workflows (questions, nurture, discovery) defined by the sales agent at agent creation, and then either **(a)** schedules a time for a real sales agent call or **(b)** answers the lead’s questions and transfers the conversation to a real agent (warm handoff). This feature adds agent type `presales`, configuration for pre-sales workflows and outcomes, SQL context injection into sessions, and integration with handoff and optional scheduling.

---

## Scope

### In scope

- **PreSales agent definition:** Agent type `presales` with configurable pre-sales workflows (tasks, questions, nurture steps) and outcomes (schedule call, transfer to agent), defined by the sales agent at agent creation.
- **Differentiation from LeadsQual:** LeadsQual = inbound (visitor → MQL); PreSales = outbound (SQL in pipeline → pre-sales tasks → schedule call or transfer). Documented in design doc.
- **Agent configuration:** `preSalesConfig` in `AskbAgent.configuration`: workflows (steps with type, questions, guidelines), outcomes (`schedule_call`, `transfer_to_agent`), optional `scheduleCallConfig` and `transferConfig` (reuse handoff config).
- **SQL context:** Session creation (widget and, where applicable, phone) accepts optional `sqlContext` / `presalesContext` and injects it into the agent’s context so the agent knows who they’re talking to.
- **System prompt and tools:** [PRESALES] block in system prompt (workflows, outcomes, role); [PRESALES_CONTEXT] in user section when SQL context present; `schedule_call` tool (can be stubbed); reuse handoff for transfer.
- **Create-agent:** API accepts `type: 'presales'` and `preSalesConfig`; create-agent UI supports PreSales type with workflow and outcome configuration.
- **Optional:** Collect data during pre-sales (`collectDataEnabled`), summary emails, optional CRM outcome updates (stubbed).

### Out of scope (v0.2.0)

- Full CRM connector for listing SQLs and automatic outbound dialling; SQL context is provided when session is started.
- Multi-touch nurture campaigns across multiple sessions.
- Full calendar/booking integration (stubbed or minimal).

---

## Acceptance criteria

1. **Design doc** in `rlse/v0.2.0/design-docs/as-ws-2-9-presales-design.md` defines PreSales agents, scope, and differentiation from LeadsQual.
2. Agent type `presales` is accepted by POST `/api/create-agent` with valid `preSalesConfig` (workflows, outcomes).
3. At least one outcome (`schedule_call` or `transfer_to_agent`) is required for presales agents.
4. Session creation (e.g. widget-session) accepts optional `sqlContext`/`presalesContext` and injects it into the agent context (e.g. [PRESALES_CONTEXT]).
5. For presales agents, system prompt includes [PRESALES] block with workflows and outcome instructions; agent can invoke `schedule_call` (stubbed if needed) and existing handoff for transfer.
6. Create-agent UI offers PreSales type and form for workflows and outcomes (schedule call, transfer to agent).
7. GET `/api/agents/[agentId]` returns presales configuration when type is `presales`.

---

## Technical notes

- **Data model:** PreSales config in `AskbAgent.configuration` (JSON). No new DB table required for v0.2.0.
- **API:** Create-agent accepts `presales` and `preSalesConfig`; session APIs accept optional `sqlContext`/`presalesContext`.
- **Config types:** `PreSalesConfig`, `PresalesWorkflowStep`, outcome enums in `apps/askable/src/lib/db/agentConfig.ts`.
- **Design doc:** `rlse/v0.2.0/design-docs/as-ws-2-9-presales-design.md`.

---

## Implementation notes

- **Design doc:** `rlse/v0.2.0/design-docs/as-ws-2-9-presales-design.md` defines PreSales vs LeadsQual (inbound vs outbound, lead vs SQL, workflows/outcomes).
- **Config types:** `PreSalesConfig`, `PresalesWorkflowStep`, `PresalesOutcomeType`, `PresalesScheduleCallConfig` in `apps/askable/src/lib/db/agentConfig.ts`; `AgentConfig.preSalesConfig`; `getAgentConfigBySiteId` returns `preSalesConfig` when agent type is `presales` and sets `collectDataEnabled` for presales.
- **Create-agent API:** `type: 'presales'` accepted; `preSalesConfig.outcomes` required (at least one of `schedule_call`, `transfer_to_agent`); workflows, scheduleCallConfig, transferConfig optional and persisted.
- **System prompt:** `buildFullSystemPrompt` in `apps/askable/src/lib/utils/system-prompt.ts` accepts `preSalesConfig` and `presalesContext`; appends [PRESALES] (workflows, outcomes) and [PRESALES_CONTEXT] when provided.
- **Widget-session:** Uses shared `buildFullSystemPrompt`; request body may include `presalesContext` or `sqlContext`; passed into prompt for PreSales SQL context.
- **Other call sites:** exotel-handler (ts/js), voice/proxy, get-vapi-url pass `agentConfig.preSalesConfig` to `buildFullSystemPrompt`.
- **Create-agent UI:** PreSales type in AGENT_TYPES; form section for outcomes (Schedule call, Transfer to agent) and optional workflow steps (name, type, guidelines).
- **Unit tests:** `apps/askable/src/__tests__/unit/api/create-agent-presales.test.ts` (3 tests), `apps/askable/src/__tests__/unit/lib/system-prompt-presales.test.ts` (5 tests).
- **Integration test:** `apps/askable/src/__tests__/integration/agents/presales.integration.test.ts` (create presales agent, GET agent, GET leads; 1 test).
- **Test results (workflow):** `apps/askable/test-results/v0.2.0/feature-as-ws-2-9-presales/` (unit.log, integration-agents.log, regression.log, test-run.log).

---

## Related

- [askable-ws-server.md](../../apps/askable/askable-ws-server.md) — AS-WS-2-9 row
- [rlse-doc.md](./rlse-doc.md) — v0.2.0 planned scope
- Design: `design-docs/as-ws-2-9-presales-design.md`
- LeadsQual: `feature-as-ws-2-8-leadsqual.md`, `design-docs/as-ws-2-8-leadsqual-design.md`
