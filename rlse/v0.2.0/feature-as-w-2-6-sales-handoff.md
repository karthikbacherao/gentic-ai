# Feature AS-W-2-6: Sales Handoff (Dynamic Handoff to Human Agents)

**Version:** v0.2.0  
**Status:** Complete  
**Design doc:** [feature-as-w-2-6-sales-handoff-design.md](./design-docs/feature-as-w-2-6-sales-handoff-design.md)

## Summary

- **Website agents:** Ask user for phone number, inform them they will receive a callback, and run a workflow that initiates an Exotel call connecting the visitor and a sales agent.
- **Phone call agents:** Ask qualifying questions (from config), then transfer the call to a human agent with a whisper (pre-announcement) and optional qualifying data in session.

## Acceptance criteria

1. Feature flag `enableHandoff` in agent config.
2. Agent config has qualification config (guidelines, questions) and handoff phone numbers.
3. Qualifying results and handoff summary stored in session.
4. API route returns Exotel-compatible handoff config (whisper) for transfer; triggered by Exotel flow post call completion.
5. Call summary includes workflow executed / action taken.

## Implementation notes

- **Agent config:** `enableHandoff`, `handoffConfig` (qualificationConfig, handoffPhoneNumbers) in `apps/askable/src/lib/db/agentConfig.ts`.
- **Session:** `SessionInfo` extended with `handoffData` (qualifyingResults, handoffSummary, workflowExecuted), `enableHandoff`, `handoffConfig`. `updateSession()` in session-storage for merging handoff data.
- **Workflow:** `apps/askable/src/lib/workflow/sales-handoff/` – `initiate-sales-callback.ts`, `sales-handoff-workflows.ts`; calls `POST /api/exotel/trigger-call` to connect customer and sales number via Exotel.
- **API routes:**
  - `POST /api/exotel/trigger-call` – initiate Exotel connect (customer + sales).
  - `GET /api/exotel/handoff-config?siteId=...&sessionId=...` – session-outcome based: returns exoML XML (`<Response><Dial><Number plain_whisper="...">+number</Number></Dial></Response>` when handoff, or empty `<Response></Response>` when `handoffData.outcome === 'no_handoff'`). Optional `?format=json` returns JSON.
- **Call summary:** `actionsTaken` added to trigger-call-summary body, `generateAndStoreCallSummary`, and conversation summary; Exotel handler passes `handoffData.workflowExecuted`.
- **Website:** Tool `request_sales_callback` in gemini-connection when `enableHandoff`; website-handler runs `runInitiateSalesCallbackWorkflow` and tracks `actionsTaken` for summary.
- **Exotel:** Tools `request_sales_callback`, `transfer_to_agent`, `decline_handoff`. On `request_sales_callback` success, `updateSession` with `handoffData.workflowExecuted` and `outcome: 'handoff'`. `transfer_to_agent` sets `outcome: 'handoff'` and optional `handoffSummary`. `decline_handoff` sets `outcome: 'no_handoff'`. On stop/close, if outcome unset, default `no_handoff`. get-vapi-url stores handoff config in session.
- **voice-proxy.js:** request_sales_callback tool and handler added; actionsTaken passed to `/api/conversations/summarize`. Summarize route accepts `actionsTaken`.
- **Tests:** trigger-call-summary integration test updated for `actionsTaken`; unit tests re-run (18 files, 83 tests passed); results in `apps/askable/test-results/v0.2.0/feature-as-w-2-6/` (unit.log, integration.log).

## Environment

- Exotel trigger-call: `EXOTEL_SUBDOMAIN`, `EXOTEL_ACCOUNT_SID`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `EXOTEL_CALLER_ID`.
