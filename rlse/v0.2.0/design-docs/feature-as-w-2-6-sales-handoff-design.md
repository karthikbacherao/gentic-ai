# Design: AS-W-2-6 Sales Handoff (Dynamic Handoff to Human Agents)

**Version:** v0.2.0  
**Feature ID:** AS-W-2-6 (AS-WS-2-6)  
**Last updated:** 2026-02-23

---

## Summary

This design implements sales handoff for (1) **website agents**: collect visitor phone number, notify that they will receive a callback, and run a workflow that initiates an Exotel call connecting the visitor and a sales agent; (2) **phone call agents**: run qualifying questions from config, then transfer the call to a human agent with a whisper (pre-announcement). A single feature flag `enableHandoff` and a structured `handoffConfig` (qualification guidelines/questions and handoff phone numbers) are stored in agent configuration. Qualifying results and handoff summary are stored in session. An API returns Exotel-compatible handoff config (e.g. for pre_agent_transfer webhook) with whisper text for sales handoff. Workflow/action-taken details are included in the call summary.

---

## Considerations

### Design options

1. **Feature flag and handoff config shape**
   - **Option A:** Single `enableHandoff` boolean; all handoff settings in one nested `handoffConfig` (qualification + phone numbers).
   - **Option B:** `enableHandoff` plus separate top-level flags (e.g. `enableQualification`, `handoffPhoneNumbers`).
   - **Chosen:** A — one flag and one nested object keeps agent config consistent and extensible (e.g. future sticky routing, groups).

2. **Where to store qualification config**
   - **Option A:** In agent `configuration` JSON only (no new DB columns).
   - **Option B:** New table (e.g. `HandoffQualificationConfig`) linked to agent.
   - **Chosen:** A — qualification is small and agent-specific; same pattern as `widgetUi`, `eCommerce`, `summaryEmailRecipients`.

3. **Where to store qualifying results and handoff summary per session**
   - **Option A:** Extend `SessionInfo` in Redis with optional `handoffData` (qualifying results, handoff summary); single read in handlers.
   - **Option B:** Separate Redis key e.g. `session:{id}:handoff`; merge at read time.
   - **Chosen:** A — one session fetch for protocol handlers; optional `handoffData` on `SessionInfo`; session storage supports merge/update when qualifying completes.

4. **exoML / transfer API response format**
   - Exotel VoiceBot supports **pre_agent_transfer** webhook; response can include `agent_transfer_message` (text played as whisper before connecting to human). Legacy flows may use exoML XML.
   - **Option A:** API returns JSON for Exotel webhook (e.g. pre_agent_transfer or session_start override) with `agent_transfer_message` (whisper) and optional metadata.
   - **Option B:** API returns exoML XML if the Exotel flow expects XML for the transfer step.
   - **Chosen:** A — implement JSON response first (Exotel VoiceBot webhook format); add exoML XML variant later if a flow requires it.

5. **Website handoff: “phone call initiated” workflow**
   - **Option A:** New workflow in `askable/lib/workflow` (e.g. `sales-handoff/initiate-sales-callback.ts`) that calls Exotel (or internal API) to connect customer number and sales number; workflow is the single place for “action taken” (callback initiated).
   - **Option B:** Direct Exotel API call from website handler without a workflow.
   - **Chosen:** A — workflow gives audit trail, retries, and a clear “workflow executed” entry for the call summary.

6. **Call summary: workflow / action taken**
   - **Option A:** Add optional `actionsTaken` (or `workflowExecuted`) to the trigger-call-summary payload and to conversation summary generation/storage; include in prompt and stored summary.
   - **Option B:** Only store in Redis separately; do not include in email/summary text.
   - **Chosen:** A — summary and email should mention “workflow executed” or “action taken” (e.g. “Sales callback initiated via Exotel”) for clarity.

### Constraints

- Agent config lives in `AskbAgent.configuration` (JSON); no schema migration for handoff.
- Session data in Redis; `SessionInfo` type and session-storage used by both website and Exotel handlers.
- Exotel integration: get-vapi-url, trigger-call-summary, passthru; VoiceBot webhooks (session_start, pre_agent_transfer).
- Multi-tenancy: all config and session data scoped by tenantId / userId / sessionId.

### Risks and dependencies

- Exotel API for initiating outbound call (connect customer + sales number) must be available and configured (e.g. Make Call API or similar).
- pre_agent_transfer webhook must be configured in Exotel flow to call our handoff-config API when transfer is requested.

---

## Design choice and rationale

### 1. Agent configuration

- **enableHandoff** (boolean): When true, handoff flows and handoff config are active for this agent.
- **handoffConfig** (object, optional when enableHandoff is true):
  - **qualificationConfig** (optional): Guidelines and questions for phone agents before transfer.
    - **guidelines** (string): Instructions for the AI (e.g. when to offer handoff).
    - **questions** (array of strings): Qualifying questions to ask before handoff.
    - **minAnswers** (number, optional): Minimum answers required before allowing handoff.
  - **handoffPhoneNumbers** (array of strings): Phone numbers for sales/support (Exotel format). Can be one or more; selection logic can be round-robin or first-available in a later iteration.

Rationale: Single object keeps config tidy and allows adding groups, sticky routing, or CRM fields later without breaking existing config.

### 2. Session: qualifying results and handoff summary

- **SessionInfo** extended with optional **handoffData**:
  - **qualifyingResults**: Record of question id/key → answer (e.g. `{ "budget": "10-20k", "timeline": "this month" }`).
  - **handoffSummary**: Short text summary for the human agent (e.g. generated before transfer).
- When the Exotel handler (or website handler) completes qualification or prepares handoff, it updates session with `handoffData` (via existing storeSession or an updateSession that merges).

Rationale: One session read gives full context; handlers can write back once when qualifying completes or when handoff is initiated.

### 3. Workflow: website “callback” (Exotel connect)

- New workflow under **askable/lib/workflow/sales-handoff/** (e.g. `initiate-sales-callback.ts`):
  - Input: customer phone, optional context (name, source), tenantId, userId, selected handoff number (from agent handoffConfig).
  - Action: Call Exotel (or internal wrapper) to create a call connecting customer and sales number; record outcome (e.g. “call initiated”, “failed”).
  - Output: Workflow result and status so that “workflow executed” can be passed to call/session summary.

Rationale: Centralizes “action taken” and aligns with existing workflow pattern (e.g. trigger-customer-call).

### 4. API route: Exotel handoff config (whisper / pre_agent_transfer)

- **Route:** e.g. `GET` or `POST` **/api/exotel/handoff-config** (or **/api/exotel/exoml-handoff**).
- **Input:** Query or body: sessionId (or callSid), siteId/agentId; optionally from/to phone.
- **Behavior:** Load agent config (handoffConfig); load session handoffData (qualifying results, handoffSummary). Build whisper text (e.g. “You’re receiving a transfer from the AI agent. Summary: …” using handoffSummary and qualifying results).
- **Response:** JSON suitable for Exotel **pre_agent_transfer** webhook:
  - `agent_transfer_message`: { text: "…" } (whisper played to human before connect).
  - Optional: `conversation_assistant_id`, `webhook_config` overrides if needed.
- Document that this URL is invoked by the Exotel flow after call completion (or when transfer is requested) to get the whisper/config for the transfer.

Rationale: Exotel VoiceBot docs describe pre_agent_transfer response with `agent_transfer_message`; JSON first keeps integration simple; exoML can be added as an alternative response format if required.

**Post-implementation:** handoff-config returns **exoML XML** by default: `<Response><Dial><Number plain_whisper="...">+number</Number></Dial></Response>` for transfer, or empty `<Response></Response>` when session outcome is `no_handoff`. Optional `?format=json` returns JSON. Session outcome is set by Exotel handler via tools `transfer_to_agent` (outcome handoff), `decline_handoff` (outcome no_handoff), or defaulted to no_handoff on call stop/close when unset.

### 5. Call summary: workflow executed / actions taken

- **trigger-call-summary** request body: add optional **actionsTaken** (array of strings or array of { action, detail }).
- **generateAndStoreCallSummary** / **generateAndStoreConversationSummary**: Accept **actionsTaken** in options; include in the summary prompt (e.g. “Actions taken during the call: …”) and persist in stored summary (e.g. new field or appended section).
- **Exotel handler:** When building the triggerCallSummaryViaApi payload, pass **actionsTaken** from session (e.g. `handoffData.workflowExecuted`) or from a handler-level list populated when a handoff workflow is executed.

Rationale: Ensures “workflow executed” or “action taken” is visible in both stored summary and email.

---

## Implementation order

1. Design doc (this document) and feature doc status update.
2. Agent config: add `enableHandoff` and `handoffConfig` to types and `getAgentConfigBySiteId`.
3. Session: extend `SessionInfo` with `handoffData`; ensure session can be updated (merge) when qualifying/handoff completes.
4. Workflow: add sales-handoff workflow (initiate-sales-callback) in askable/lib/workflow.
5. API: add /api/exotel/handoff-config (or equivalent) returning JSON with whisper for transfer.
6. Call summary: add actionsTaken to trigger-call-summary, call-summary, and conversation-summary; Exotel handler passes actionsTaken in payload.
7. Website handler: when handoff enabled, collect phone, show “you’ll get a callback” message, run initiate-sales-callback workflow.
8. Exotel handler: when handoff enabled, use qualification config in system prompt / tools, collect answers into session handoffData, and on “transfer” use handoff-config API (or transfer logic) and include workflow/action in summary.

---

## References

- askable-ws-server.md § AS-WS-2-6 (Dynamic Handoff to Human Agents)
- Exotel VoiceBot Webhooks: session_start, pre_agent_transfer
- apps/askable/src/lib/db/agentConfig.ts (AgentConfig)
- apps/askable/src/lib/websocket/protocols/types.ts (SessionInfo)
- apps/askable/src/lib/workflow/workflow-manager.ts
