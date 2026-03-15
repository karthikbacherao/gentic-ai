# Bug fixes — v0.2.0

**Release version:** v0.2.0  
**Purpose:** Record bugs fixed in or backported to this release. For open/deferred issues see the release doc: `rlse-doc.md` → "Open bugs or other gating issues."

---

## Fixed

| ID | Summary | Severity | Root cause (brief) | Fix (files/changes) | PR/commit |
|----|---------|----------|--------------------|---------------------|-----------|
| Exotel call summary | Phone call summary/email failed intermittently when socket closed before inline summary completed. | P2 | Summary was generated inline in the WebSocket handler; socket close could tear down the process or connection before async summary + email finished. | Trigger summarization via POST **/api/exotel/trigger-call-summary** so it runs in the HTTP/API process. Exotel handler: **await** the API in the `stop` event (summary completes before closing socket); on `close`/`error` fire-and-forget the same API. New route: `apps/askable/src/app/api/exotel/trigger-call-summary/route.ts`. Handler: `apps/askable/src/lib/websocket/protocols/exotel-handler.ts` (apiBaseUrl, `triggerCallSummaryViaApi`, all summary paths switched to API). Integration test: `src/__tests__/integration/exotel/trigger-call-summary.integration.test.ts`. | — |
| **RLSE-003** | Website agents non-responsive — users appeared unresponsive; sessions could hang with no clear timeout or cleanup. | P2 | No website-specific timers in voice-proxy; Gemini/stream could wait indefinitely for client audio or user speech; no max session limit for website sessions. | Added **website-only timers in voice-proxy:** (1) **750 ms silence** → send `audio_stream_end` to Gemini when no client audio; (2) **30 s no-response** → disconnect if user never speaks after session is ready; (3) **30 s no-response after agent** → disconnect if no user speech after agent finishes; (4) **5 min max session** → hard limit per website session. | — |
| **RLSE-002** | Language detection flaky; agent may speak in wrong language. | P3 | Language detection/agent language mismatch. | Fixed in v0.2.0 (language handling improvements). | — |

*Add a row when a bug is fixed. Include ticket or issue ID if available.*

---

## Open / deferred (tracked in release doc)

Open bugs and gating issues for v0.2.0 are maintained in **rlse/v0.2.0/rlse-doc.md** under "Open bugs or other gating issues tracked by rlse-mgmt." When a listed bug is fixed, add it to the **Fixed** table above and update or remove its row in the release doc.
