# Feature Notification: AS-W-2-6 – Sales Handoff (Dynamic Handoff to Human Agents)

**Feature ID:** AS-W-2-6 (AS-WS-2-6)  
**Version:** v0.2.0  
**Status:** ✅ Completed  
**Date:** 2026-02-23

---

## Subject

[Feature complete] AS-W-2-6 – Sales Handoff – v0.2.0

---

## Feature Summary

We've implemented sales handoff so that AI agents can smoothly hand off to human sales or support when needed. On the website, when a visitor asks for a callback, the agent collects their number and initiates a call connecting them with your team. On phone calls, the agent can run qualifying questions, then transfer the call to a human with a brief whisper summary. Handoff is controlled per agent and can be turned off where not needed.

---

## What Was Implemented

**Website agents**
- When handoff is enabled, the agent can offer a callback, collect the visitor’s phone number, and trigger a call that connects the visitor with a configured sales number.
- The action (e.g. “Sales callback initiated”) is included in the conversation summary.

**Phone call agents**
- Optional qualifying flow: the agent can ask configured questions before transfer and store answers for the human agent.
- Transfer tools: the agent can signal “transfer to agent” (with optional summary) or “no handoff” when the query is resolved without transfer.
- Handoff config API returns exoML so your telephony flow can transfer the call with a whisper (e.g. “New sales lead from Voicebot…”). If the agent chose no handoff, the API returns an empty response so the call is not transferred.

**Configuration**
- Feature flag and handoff settings live in agent config: qualification guidelines/questions and handoff phone numbers.
- Qualifying results and handoff summary are stored in the session and used for the whisper and summaries.

---

## Deliverables

- Agent config: enableHandoff, handoffConfig (qualificationConfig, handoffPhoneNumbers)
- Session: handoffData (qualifyingResults, handoffSummary, workflowExecuted, outcome), updateSession merge
- Workflow: sales-handoff (initiate-sales-callback) calling Exotel connect API
- API routes: POST /api/exotel/trigger-call, GET /api/exotel/handoff-config (exoML or JSON)
- Call/conversation summary: actionsTaken included in summary and email
- Tools: request_sales_callback, transfer_to_agent, decline_handoff (Exotel); request_sales_callback (website and voice-proxy.js)
- Design doc: `rlse/v0.2.0/design-docs/feature-as-w-2-6-sales-handoff-design.md`
- Tests: trigger-call-summary integration test updated; unit/integration results in `apps/askable/test-results/v0.2.0/feature-as-w-2-6/`

---

## Where the Code Lives

- Design: `rlse/v0.2.0/design-docs/feature-as-w-2-6-sales-handoff-design.md`
- Feature doc: `rlse/v0.2.0/feature-as-w-2-6-sales-handoff.md`
- Agent config: `apps/askable/src/lib/db/agentConfig.ts`
- Session types/storage: `apps/askable/src/lib/websocket/protocols/types.ts`, `session-storage.ts`
- Workflow: `apps/askable/src/lib/workflow/sales-handoff/`
- API: `apps/askable/src/app/api/exotel/trigger-call/`, `handoff-config/`
- Handlers: `apps/askable/src/lib/websocket/protocols/exotel-handler.ts`, `website-handler.ts`, `gemini-connection.ts`, `voice-proxy.js`
- Call summary: `apps/askable/src/lib/call-summary.ts`, `conversation-summary.ts`, trigger-call-summary and conversations/summarize routes

---

## Release/Version

This feature is part of **v0.2.0**, scheduled for March 15, 2026. See `rlse/v0.2.0/rlse-doc.md`.

---

## Follow-ups

- Set Exotel env (EXOTEL_SUBDOMAIN, EXOTEL_ACCOUNT_SID, EXOTEL_API_KEY, EXOTEL_API_TOKEN, EXOTEL_CALLER_ID) for trigger-call.
- Configure Exotel flow to call handoff-config (with sessionId or callSid) when transfer is requested.
- Enable handoff per agent and set handoff phone numbers and optional qualification config.

---

## Customer-Facing Summary

**What this means for customers**

Your AI agents can now hand off to your team when it matters. On the website, visitors who want a callback can share their number and receive a call from your sales or support team. On phone calls, the agent can ask a few qualifying questions, then transfer the call to a human with a short summary so your team is prepared. You control which agents have handoff and which numbers they use.

**Key points**
- Turn handoff on or off per agent.
- Configure one or more handoff numbers and optional qualifying questions.
- Callback and transfer actions are reflected in conversation and call summaries.
- Works with your existing Exotel setup; configure your flow to use the handoff API when transferring.

---

## Trigger (curl)

**Full notification (internal):**

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "AS-W-2-6-sales-handoff",
    "version": "v0.2.0",
    "featureSummary": "Sales handoff: website callback flow and phone transfer with whisper; session-outcome based exoML; actions in summary.",
    "deliverables": ["Agent config enableHandoff and handoffConfig", "Session handoffData and outcome", "Sales-handoff workflow and trigger-call API", "Handoff-config API (exoML/JSON)", "Tools request_sales_callback, transfer_to_agent, decline_handoff", "Actions in call/conversation summary", "voice-proxy.js handoff support"],
    "codePaths": ["apps/askable/src/lib/db/agentConfig.ts", "apps/askable/src/lib/workflow/sales-handoff/", "apps/askable/src/app/api/exotel/trigger-call", "apps/askable/src/app/api/exotel/handoff-config", "apps/askable/src/lib/websocket/protocols/exotel-handler.ts", "apps/askable/src/lib/websocket/voice-proxy.js"],
    "followUps": ["Set Exotel env for trigger-call", "Configure Exotel flow to call handoff-config", "Enable handoff per agent and set phone numbers"]
  }'
```

**Email with customer-facing summary only (safe to forward to customers):**

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "AS-W-2-6 Sales Handoff",
    "version": "v0.2.0",
    "featureSummary": "What this means for customers\n\nYour AI agents can now hand off to your team when it matters. On the website, visitors who want a callback can share their number and receive a call from your sales or support team. On phone calls, the agent can ask a few qualifying questions, then transfer the call to a human with a short summary so your team is prepared. You control which agents have handoff and which numbers they use.\n\nKey points\n- Turn handoff on or off per agent.\n- Configure one or more handoff numbers and optional qualifying questions.\n- Callback and transfer actions are reflected in conversation and call summaries.\n- Works with your existing Exotel setup; configure your flow to use the handoff API when transferring.",
    "deliverables": ["Sales handoff (AS-W-2-6) – v0.2.0"]
  }'
```
