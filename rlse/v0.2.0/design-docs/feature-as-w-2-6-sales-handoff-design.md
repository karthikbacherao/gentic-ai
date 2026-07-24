# Design: AS-W-2-6 Sales Handoff (Dynamic Handoff to Human Agents)

**Version:** v0.2.0  
**Feature ID:** AS-W-2-6 (AS-WS-2-6)  
**Last updated:** 2026-02-23

---

## Summary

This design implements sales handoff for two channels: (1) **website agents** — collect visitor phone number, notify that they will receive a callback, and run a workflow that initiates an Exotel call connecting the visitor and a sales agent; (2) **phone call agents** — run qualifying questions from config, then transfer the call to a human agent with a whisper (pre-announcement). A single feature flag `enableHandoff` and a structured `handoffConfig` (qualification guidelines/questions and handoff phone numbers) are stored in agent configuration. Qualifying results and handoff summary are stored in session. An API returns Exotel-compatible handoff config (exoML or JSON) with whisper text. Workflow and action-taken details are included in call and conversation summaries.

---

## Website agent: callback flow

### Flow diagram

```
    +-------------+     chat/voice      +------------------+    request_sales_callback    +-------------------+
    |   Visitor   | <-----------------> |  Website agent   | --------------------------> |  Website handler  |
    |  (browser)  |   "I'll have        |  (Gemini + WS)   |   (phone number, context)   |  (askable)        |
    +-------------+    someone call"   +------------------+                              +--------+----------+
                                                                                                  |
                                                                                                  v
    +-------------+     Exotel connects  +------------------+    POST /api/exotel/        +-------------------+
    | Sales agent | <-----------------> |  Exotel Connect   | <--- trigger-call --------- |  Sales-handoff    |
    |  (phone)    |   customer + sales  |  (outbound call)  |     (customer, sales num)   |  workflow         |
    +-------------+                    +------------------+                             +-------------------+
                                                                                                  |
                                                                                                  v
                                                                                         +-------------------+
                                                                                         |  actionsTaken     |
                                                                                         |  -> conversation  |
                                                                                         |  summary + email  |
                                                                                         +-------------------+
```

### Details

- **Entry:** Visitor uses the website widget (chat or voice). The agent has `enableHandoff` true and `handoffConfig.handoffPhoneNumbers` set.
- **Conversation:** The AI offers a callback (e.g. “Would you like a sales rep to call you?”). When the visitor agrees and shares their phone number, the agent invokes the **request_sales_callback** tool with the number and optional context (e.g. name, topic).
- **Handler:** The website handler receives the tool call, validates the payload, and runs the **sales-handoff workflow** (`initiate-sales-callback`). The workflow calls **POST /api/exotel/trigger-call** with the customer phone number and the configured handoff (sales) number so Exotel Connect can bridge the two.
- **Outcome:** The visitor is told they will receive a call. The workflow result is recorded as an action taken. **actionsTaken** is passed into the conversation summary (and stored summary / email) so that “Sales callback initiated” (or similar) appears in the record.

No Exotel call is active yet on the website side; the handoff is “callback later.” The trigger-call API is the bridge from the web session to the phone network.

---

## Phone call agent: transfer with whisper

### Flow diagram

```
    +-------------+    inbound call     +------------------+   get-vapi-url (session     +-------------------+
    |  Caller     | ------------------> |  Exotel / VAPI    |   with handoffConfig)      |  Exotel handler   |
    |  (phone)    |                     |  (voice gateway)  | -------------------------> |  (voice-proxy /   |
    +-------------+                     +------------------+                             |   WS protocol)   |
                                                                                        +--------+----------+
                                                                                                 |
           qualifying questions from handoffConfig                                            v
                                                                                        +-------------------+
    +-------------+    voice (STT/TTS)   +------------------+   qualifyingResults       |  Session          |
    |  Caller     | <-----------------> |  Phone agent     |   handoffSummary          |  handoffData      |
    |  (phone)    |   Q&A, then         |  (Gemini)        |   outcome                 |  (Redis)          |
    +-------------+   "transfer"       +------------------+ ------------------------> +--------+----------+
                                                                                                 |
                    transfer_to_agent / decline_handoff                                          |
                    (sets outcome: handoff | no_handoff)                                         v
                                                                                        +-------------------+
                                                                                        |  1. Trigger call   |
                                                                                        |     summary       |
                                                                                        |  2. Close session  |
                                                                                        |     cleanly       |
                                                                                        +--------+----------+
                                                                                                 |
                    VoiceBot leg ends; Exotel sees call completion                              |
                                                                                                 v
                                                                                        +-------------------+
    +-------------+    Exotel flow      +------------------+   GET /api/exotel/         |  handoff-config   |
    | Human agent  |   (independent     |  handoff-config  |   (invoked by Exotel     |  API              |
    |  (phone)     |   step post-call)  |  API             |   post call completion)  |  (exoML or JSON)  |
    +-------------+ <-----------------> +------------------+ <------------------------+-------------------+
       whisper + connect                     returns exoML        ?sessionId=&siteId=
       (if outcome=handoff)                  no_handoff -> <Response></Response>
                                             handoff    -> <Dial><Number plain_whisper="...">
```

### Details

- **Entry:** Incoming call hits Exotel (or VAPI). **get-vapi-url** (or equivalent) creates or loads the session and stores `enableHandoff` and `handoffConfig` on the session so the Exotel handler can use qualification config and know handoff numbers.
- **During the call:** The phone agent (Gemini via voice-proxy / Exotel handler) uses **qualificationConfig** from agent config: it asks the qualifying questions (e.g. budget, timeline), collects answers, and stores them in session as **handoffData.qualifyingResults**. Optionally it builds a short **handoffSummary** for the human. The handler exposes tools: **transfer_to_agent**, **decline_handoff**, and (for consistency) **request_sales_callback** where appropriate.
- **Post decision (our side):** As soon as the agent calls **transfer_to_agent** or **decline_handoff**, we (1) update the session with **handoffData.outcome** (`handoff` or `no_handoff`) and optional **handoffSummary** / **workflowExecuted**, (2) **trigger the call summary** via the trigger-call-summary API (with current transcript and **actionsTaken**), and (3) **close the session cleanly** (end the VoiceBot leg). The caller may hear a short closing phrase from the agent before the leg ends. We do not wait for Exotel to perform the transfer; we only record the decision and end our side of the call.
- **Post call completion (Exotel’s side):** Exotel runs its flow **after** the VoiceBot leg has ended. As an **independent step** post call completion, the Exotel flow invokes **GET /api/exotel/handoff-config** with `siteId` and `sessionId` (or `callSid`). Our API reads the session (outcome and optional handoffSummary/qualifyingResults) and returns exoML: if **outcome === 'no_handoff'** then `<Response></Response>` (no transfer); otherwise `<Response><Dial><Number plain_whisper="...">+handoffNumber</Number></Dial></Response>`. Exotel then connects the caller to the human agent (with whisper) in that separate step. Handoff-config is thus called in an independent thread/step after the call has completed from our perspective.
- **Summary:** Call summary is generated and stored **before** we close the session, so it is not tied to WebSocket or call-leg lifecycle. **actionsTaken** (e.g. “Transferred to agent”, “Handoff declined”) are included in the summary and email.

---

## Design choices

**Agent configuration.** We use a single **enableHandoff** flag and one nested **handoffConfig** object (qualification guidelines and questions, plus handoff phone numbers). This keeps the agent config consistent and leaves room to add routing rules or groups later without new top-level flags.

**Storing qualification and handoff data.** Qualification config lives in the agent’s existing `configuration` JSON (no new DB columns). Per-session state (qualifying answers, handoff summary, outcome) lives in **SessionInfo** in Redis under an optional **handoffData** field. Handlers read session once and write back when qualification completes or handoff is decided, using a merge-style update so other session fields are preserved.

**Handoff-config API response format.** Exotel flows can consume either exoML XML or JSON. We implement **exoML by default**: empty `<Response></Response>` for no transfer, and `<Response><Dial><Number plain_whisper="...">...</Number></Dial></Response>` for transfer with whisper. An optional **?format=json** query returns the same information in JSON for flows that prefer it. Session outcome drives which response is returned so the flow does not need extra logic.

**Website “callback” path.** We use a dedicated workflow (**sales-handoff/initiate-sales-callback**) that calls **POST /api/exotel/trigger-call** to connect the visitor and the sales number via Exotel. Centralizing this in a workflow gives a clear audit trail, a single place for retries, and a consistent “workflow executed” entry for summaries.

**Call and conversation summary.** We add an optional **actionsTaken** (array) to the trigger-call-summary payload and to conversation summary generation. The Exotel and website handlers pass actions such as “Sales callback initiated” or “Transferred to agent.” These are included in the summary prompt and in the stored summary and email so support and sales see what the agent did.

---

## Constraints

- Agent config lives in `AskbAgent.configuration` (JSON); no schema migration for handoff.
- Session data in Redis; `SessionInfo` and session-storage are shared by website and Exotel handlers.
- Exotel integration: get-vapi-url, trigger-call, trigger-call-summary, passthru. Exotel flow invokes handoff-config **after** call completion (independent step).
- Multi-tenancy: all config and session data scoped by tenantId / userId / sessionId.

---

## Risks and dependencies

- Exotel API for initiating outbound call (connecting customer and sales number) must be available and configured (e.g. Make Call / Connect-style API).
- The Exotel flow must be configured to call the handoff-config API (with sessionId/callSid and siteId) **as an independent step post call completion** so the correct exoML (or JSON) is returned and the transfer (or no-transfer) is executed after our session is closed and summary is triggered.

---

## Implementation order

1. Design doc (this document) and feature doc status update.
2. Agent config: add `enableHandoff` and `handoffConfig` to types and `getAgentConfigBySiteId`.
3. Session: extend `SessionInfo` with `handoffData`; ensure session can be updated (merge) when qualifying/handoff completes.
4. Workflow: add sales-handoff workflow (initiate-sales-callback) in askable/lib/workflow.
5. API: add GET /api/exotel/handoff-config returning exoML (and optional JSON) with whisper for transfer; session-outcome based.
6. Call summary: add actionsTaken to trigger-call-summary, call-summary, and conversation-summary; Exotel and website handlers pass actionsTaken in payload.
7. Website handler: when handoff enabled, tool request_sales_callback; run initiate-sales-callback workflow; record actionsTaken for conversation summary.
8. Exotel handler: when handoff enabled, qualification from config, tools transfer_to_agent and decline_handoff; on either tool call, set handoffData.outcome (and handoffSummary/workflowExecuted), trigger call summary via API, then close session cleanly so Exotel can invoke handoff-config post call completion.

---

## References

- askable-ws-server.md § AS-WS-2-6 (Dynamic Handoff to Human Agents)
- Exotel VoiceBot Webhooks: session_start, pre_agent_transfer
- apps/askable/src/lib/db/agentConfig.ts (AgentConfig)
- apps/askable/src/lib/websocket/protocols/types.ts (SessionInfo)
- apps/askable/src/lib/workflow/workflow-manager.ts
- **Completion / Twilio + remaining gaps:** [`rlse/v0.future/design-docs/feature-as-w-2-6-handoff-completion-twilio-design.md`](../../v0.future/design-docs/feature-as-w-2-6-handoff-completion-twilio-design.md) (AS-W-2-6-C) — **Dev complete Phases 0–2** (Twilio default); Phase 3 optional
