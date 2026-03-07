# Design: AS-WS-2-8 — LeadsQual Agent Flows

**Version:** v0.2.0  
**Last updated:** 2026-03-07

---

## Summary

LeadsQual agents are website-focused agents that qualify leads (lead → MQL) with configurable questions, data collection, email delivery of results, and optional CRM push and status update. The default create-agent experience is a new page that uses the existing prompt builder (role, industry, category, values) from `apps/askable/src/prompts` and supports type `leads-qual` with full configuration. The existing simple create-agent form remains at `/create-agent/v1`. A dedicated `/agents/[agent-id]` page embeds the agent and shows real-time leads and qualification state for LeadsQual agents. No new DB table is required for v0.2.0: LeadsQual config lives in `AskbAgent.configuration`; lead/session listing for the agents page uses existing conversation summary storage (Redis) plus an optional API that returns recent summaries keyed by agent.

---

## Considerations

- **Alternatives:** (1) New DB table for lead qualification sessions for listing on agents page; (2) Rely only on Redis keys `conversation:summary:agent:{agentId}:*` and an API to list recent sessions. Chosen: store config in agent `configuration`; for listing leads, add an API that returns recent conversation summaries for the agent (from Redis or from a small “session index” in Redis). If listing is not feasible from Redis alone, add a lightweight `AskbLeadSession` table later.
- **Constraints:** `AskbAgent.type` is currently validated as `qna` | `support` in create-agent API; must extend to `leads-qual`. `getAgentConfigBySiteId` must recognize leads-qual and expose `collectDataEnabled`, qualifying questions, and workflow options.
- **Risks:** CRM push/update is optional and can be stubbed (config-only) for v0.2.0 to avoid scope creep.

---

## Design choice and rationale

### 1. Create-agent routing and UI

- **Default `/create-agent`:** New page that:
  - Uses prompt builder: `AgentPromptContext` (role, industry, category, valueSettings, complianceEnabled) → `buildSystemSection(context)` to produce system prompt; optional override text area for advanced users.
  - Supports agent types: `qna`, `support`, `leads-qual` (and optionally `leads` for backward compatibility).
  - For `leads-qual`: form sections for qualifying questions, data collection fields, email recipients, and optional CRM config (e.g. webhook URL or “CRM type” placeholder, status field for MQL).
- **Existing form:** Move current `apps/askable/src/app/create-agent/page.tsx` to `apps/askable/src/app/create-agent/v1/page.tsx` so `/create-agent/v1` shows the simple form (systemPrompt textarea, qna/support only).

### 2. Agent configuration (LeadsQual)

- **In `AskbAgent.configuration`:**
  - `type`: `qna` | `support` | `leads-qual` (and allow `leads` for backward compatibility).
  - For `leads-qual`:
    - `leadsQualConfig?: { qualifyingQuestions: string[]; minAnswers?: number; guidelines?: string; }` — questions to ask before marking MQL.
    - `collectDataEnabled: true` (and existing `dataCollection` / send_collected_data behavior).
    - `summaryEmailRecipients?: string` — send collected data/summary to these emails (reuse AS-WS-2-12).
    - `crmConfig?: { enabled?: boolean; pushLeadUrl?: string; updateStatusUrl?: string; mqlStatusValue?: string; }` — optional CRM: push lead + qualification results, update lead status to MQL (stubbed if no CRM connector).
  - Prompt builder fields (stored for regeneration): `role`, `industry`, `category`, `valueSettings`, `complianceEnabled`, `enabledComplianceStandards`; and optional `systemPromptOverride` if user edits raw prompt.

- **Resolving system prompt:** If agent has prompt builder fields (role, industry, etc.), call `buildSystemSection(agentPromptContext)` and append `systemPromptOverride` if present; else use `configuration.systemPrompt` as today.

### 3. API

- **POST /api/create-agent:** Accept `type: 'leads-qual'` and full `configuration` (prompt builder context, `leadsQualConfig`, `crmConfig`, etc.). Validate and persist; do not force `dataCollection: true` for all agents, but set it for leads-qual.
- **GET /api/agents/[agentId]:** Return agent by id (for agents page).
- **GET /api/agents/[agentId]/leads** (or **/sessions**): Return recent lead/conversation summaries for this agent (e.g. from Redis keys by agent or from a future `AskbLeadSession` table). Response shape: list of { sessionId, collectedData, qualificationState, timestamp } for the right-hand panel.

### 4. Agents page: `/agents/[agent-id]`

- **Left:** Embedded agent (existing widget/embed), agent name, type, category (and definitions from config).
- **Right:** For agents with type `leads-qual`: real-time section showing leads data collected and qualification state (e.g. “Lead” vs “MQL”). Data source: GET `/api/agents/[agentId]/leads` (polling or SSE if needed later).

### 5. LeadsQual workflow (backend)

- **Collect:** Existing `send_collected_data` tool and `collectDataEnabled` (already supported).
- **Email:** Use existing summary email flow; when `summaryEmailRecipients` is set, send summary + collected data to those addresses (AS-WS-2-12).
- **CRM:** When `crmConfig.enabled` is true, call optional `pushLeadUrl` with lead payload and `updateStatusUrl` (or equivalent) to set status to `mqlStatusValue` (e.g. "MQL"). Implementation can be stubbed (log and return success) until a real CRM connector is added.

### 6. agentConfig and WS

- **getAgentConfigBySiteId:** Map `leadsQualConfig` and `crmConfig` from configuration; set `collectDataEnabled: true` for type `leads-qual`. Pass qualifying questions into session so Gemini can use them (existing handoff qualification pattern can be reused or extended for leads-qual).

---

## Files to create or modify

- `apps/askable/src/app/create-agent/v1/page.tsx` — move existing create-agent page here.
- `apps/askable/src/app/create-agent/page.tsx` — new default: prompt builder + agent options + leads-qual form.
- `apps/askable/src/app/agents/[agentId]/page.tsx` — new agents page (embed + leads panel).
- `apps/askable/src/app/api/create-agent/route.ts` — accept `leads-qual`, extended config, prompt builder fields.
- `apps/askable/src/app/api/agents/[agentId]/route.ts` — GET agent by id.
- `apps/askable/src/app/api/agents/[agentId]/leads/route.ts` — GET recent leads/sessions for agent.
- `apps/askable/src/lib/db/agentConfig.ts` — LeadsQual and CRM config types; parse in getAgentConfigBySiteId.
- Optional: `apps/askable/src/lib/prompts/build-from-config.ts` — build `AgentPromptContext` from agent config and call `buildSystemSection`.
- Conversation summary storage already keys by agentId; add or use API to list recent summaries by agent for the leads panel.

### 7. Real-time (live) leads (implementation detail)

- **Completed leads:** Existing Redis keys `conversation:summary:agent:{agentId}:*`; `getConversationSummariesByAgentId` returns these.
- **Live leads:** When `send_collected_data` is invoked mid-session, we write `conversation:live:agent:{agentId}:{sessionId}` (voice-proxy) and call `storeLiveLeadData(agentId, sessionId, collectedData)` (website-handler). Keys have TTL (e.g. 3600s). `getLiveLeadsByAgentId` scans `conversation:live:agent:{agentId}:*`.
- **Leads API:** GET `/api/agents/[agentId]/leads` returns `{ completed, live }`; UI merges for display so leads appear in real time during the conversation.
