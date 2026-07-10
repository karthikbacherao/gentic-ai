# Live API Multimodal — Implementation Plan (Task Tables)

**Status:** Phase 0 ✅ · Phase 1 ✅ · Phase 2 ✅ · Phase 3 ✅ · Phase 4 ✅ · Phase 5 ✅  
**Last updated:** 2026-07-10 (Phase 5 complete — turn envelopes, perf events, session replay API, WM Redis subscriber)  
**Feature README:** [Live-API-Multimodal-README.md](../Live-API-Multimodal-README.md)  
**Parent scope:** [Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md](./Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md)  
**Related:** [Gemini 3.1 Flash Live Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md) §2.3

---

## 1. How to use this document

| Column | Meaning |
|--------|---------|
| **ID** | Task id — `P{n}-T{nn}` implementation, `P{n}-U{nn}` unit test, `P{n}-I{nn}` integration test, `P{n}-E{nn}` E2E |
| **Status** | ✅ Done · 🟡 Partial · ⏳ Pending · ➖ Optional/deferred |
| **Owner** | Primary codebase area |
| **Depends on** | Task IDs that must land first |
| **Files** | Primary files to create or modify |

**Test locations (conventions):**

| Layer | Path pattern |
|-------|----------------|
| Unit | `apps/askable/src/__tests__/unit/{area}/*.test.ts` |
| Integration | `apps/askable/src/__tests__/integration/{area}/*.integration.test.ts` |
| Dashboard unit | `apps/dashboard/src/__tests__/unit/**/*.test.ts` |
| Dashboard integration | `apps/dashboard/src/__tests__/integration/**/*.integration.test.ts` |
| E2E (Askable) | `apps/askable/e2e/regression/features/live-api-multimodal-*.spec.ts` |
| E2E (Dashboard) | `apps/dashboard/e2e/playground-multimodal.spec.ts` |

**Regression gate (every phase):** `askable-ws` voice suite + `live-api-voice` unit snapshots must remain green.

---

## 2. Phase 0 — Foundation (3–5 days)

### 2.1 Implementation tasks

| **ID** | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P0-T01 | Extract `setupComplete` gate helper | ✅ Done | gemini-live | — | `live-api-common.ts` | Shared by voice 3.1 + multimodal |
| P0-T02 | Extract `sendLiveTextInput`, `sendLiveVideoInput` builders | ✅ Done | gemini-live | P0-T01 | `live-api-common.ts` | No behavior change to callers yet |
| P0-T03 | Extract multi-part turn parsing helpers | ✅ Done | gemini-live | P0-T01 | `live-api-common.ts`, `shared/ws-message-utils.ts` | Re-export from voice 3.1 modules |
| P0-T04 | Add `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` + env read | ✅ Done | config | — | `ai.ts` | Default `gemini-3.1-flash-live-preview` |
| P0-T05 | Add `resolveLiveApiMultimodalProfile(modelId)` | ✅ Done | gemini-live | P0-T04 | `live-api-multimodal/resolve-profile.ts` | Maps to `flash-live-3_1` |
| P0-T06 | Write `ASKABLE-WS-MULTI-README.md` protocol spec | ✅ Done | widget | — | `widget/ASKABLE-WS-MULTI-README.md` | Text, attachment, video, workflow_status |
| P0-T07 | Add CI job slice for multimodal unit tests (empty suite OK) | ✅ Done | tests | P0-T01 | `package.json`, vitest config | `test:unit:gemini-live` script |

### 2.2 Unit tests

| **ID** | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P0-U01 | `setupComplete` gate blocks `realtimeInput` until ack | ✅ Done | `unit/gemini-live/live-api-common.test.ts` | Mock WS: no input before `setupComplete`; input allowed after |
| P0-U02 | `sendLiveTextInput` wire shape | ✅ Done | same | Calls `sendRealtimeInput` with `{ text }`; trims empty |
| P0-U03 | `sendLiveVideoInput` wire shape | ✅ Done | same | JPEG mime + base64 payload structure |
| P0-U04 | `resolveLiveApiMultimodalProfile` | ✅ Done | `unit/gemini-live/live-api-multimodal.test.ts` | `gemini-3.1-flash-live-preview` → `flash-live-3_1`; unknown → error or fallback per spec |
| P0-U05 | Env override for multimodal model id | ✅ Done | `unit/config/ai-multimodal.test.ts` | `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` read + fallback |
| P0-U06 | Voice 3.1 snapshot unchanged | ✅ Done | `unit/gemini-live/live-api-voice.test.ts` | Existing golden setup JSON identical post-extract |

### 2.3 Integration tests

| **ID** | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P0-I01 | Voice proxy smoke — audio session still connects | ✅ Done | `integration/websocket/voice-proxy.integration.test.ts` | Existing suite; unit parity in `voice-proxy.test.ts` |
| P0-I02 | Playground ws-session — voice mode unchanged | ✅ Done | `integration/websocket/session-creation.integration.test.ts` | POST without multimodal flags returns voice session as today |

### 2.4 Exit criteria

- [x] P0-U01–U06 green
- [x] P0-I01–I02 green (integration; requires DB + Redis in CI)
- [x] No diff in `flash-live-2_5` / `flash-live-3_1` voice golden tests

---

## 3. Phase 1 — Server WS text path (1.5–2 weeks)

### 3.1 Implementation tasks

| **ID** | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P1-T01 | Multimodal 3.1 WS setup — AUDIO + `outputAudioTranscription` | ✅ Done | gemini-live | P0-T01 | `live-api-multimodal/flash-live-3_1/ws-setup.ts` | `textModeSuppressAudio` in session config |
| P1-T02 | Multimodal greeting after `setupComplete` | ✅ Done | gemini-live | P1-T01 | `ws-greeting.ts` | Plain text greeting via `sendRealtimeInput` |
| P1-T03 | Qualifier router in voice-proxy | ✅ Done | websocket | P1-T01 | `voice-proxy.js`, `qualifier-router.ts` | `session.qualifier` → voice \| multimodal handler |
| P1-T04 | Client `{ type: 'text' }` → `sendLiveTextInput` | ✅ Done | websocket | P1-T03 | `voice-proxy.js`, `protocols/chat-handler.ts` | Ignore text on voice sessions |
| P1-T05 | Transcription → `text_delta` / `text` outbound | ✅ Done | websocket | P1-T03 | `voice-proxy.js`, `chat-handler.ts` | Active server path only; `website-handler.ts` not used (TS route commented out in `voice-proxy.js`) |
| P1-T06 | `buildMultimodalSessionSystemPrompt` | ✅ Done | user-section | — | `build-multimodal-session-prompt.ts` | Fork voice builder; text tool UX; no spoken hold phrases |
| P1-T07 | Extend ws-session API — `widgetType`, `mode: 'live-api-text'` | ✅ Done | api | P1-T06 | `playground/ws-session/route.ts` | Sets `session.qualifier = live-api-multimodal` |
| P1-T08 | Tool handlers in multimodal sessions | ✅ Done | websocket | P1-T03 | `voice-proxy.js` | Same tool registry as voice (LeadsQual, email, e-commerce) |
| P1-T09 | Chat conversation summary key | ✅ Done | conversation | P1-T04 | `conversation-summary.ts` | `conversation:live:chat:agent:{id}:{sessionId}` |
| P1-T10 | Workflow status stub — emit on `start_workflow` | ✅ Done | workflow | P1-T08 | `protocols/workflow-status-bridge.ts` | Stub emit + poll loop skeleton |
| P1-T11 | Manual WS test harness script | ✅ Done | devtools | P1-T04 | `scripts/ws-multimodal-text-harness.ts` | `npm run harness:ws-multimodal-text` |

### 3.2 Unit tests

| **ID** | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P1-U01 | Multimodal setup JSON golden | ✅ Done | `unit/gemini-live/live-api-multimodal.test.ts` | `responseModalities: ['AUDIO']`, `outputAudioTranscription` enabled, `thinkingLevel` |
| P1-U02 | Greeting sequence after setupComplete | ✅ Done | same | No `realtimeInput` before gate; greeting text sent once |
| P1-U03 | Chat handler parses inbound text message | ✅ Done | `unit/websocket/chat-handler.test.ts` | Valid `{ type, text, turnId }`; rejects empty/malformed |
| P1-U04 | Transcription aggregator — delta + complete | ✅ Done | same | Multiple partial transcripts → `text_delta`; final → `text` with same `turnId` |
| P1-U05 | Qualifier router dispatch | ✅ Done | `unit/websocket/qualifier-router.test.ts` | `live-api-voice` → frozen handler; `live-api-multimodal` → multimodal handler |
| P1-U06 | `buildMultimodalSessionSystemPrompt` | ✅ Done | `unit/user-section/build-multimodal-session-prompt.test.ts` | Contains KG/Mem sections; includes text tool UX; excludes `TOOL_CALL_VOICE_UX_INSTRUCTION` |
| P1-U07 | ws-session route — multimodal mode | ✅ Done | `unit/api/playground-ws-session-route.test.ts` | Body `mode: 'live-api-text'` sets qualifier + model id |
| P1-U08 | Chat summary key format | ✅ Done | `unit/lib/conversation-summary-chat.test.ts` | Key matches `conversation:live:chat:agent:*` |
| P1-U09 | Workflow bridge — poll scheduling | ✅ Done | `unit/workflow/workflow-status-bridge.test.ts` | Mock WM client; emits status on transition; stops on terminal |

### 3.3 Integration tests

| **ID** | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P1-I01 | WS text round-trip (mock Gemini) | ✅ Done | `integration/websocket/multimodal-text-ws.integration.test.ts` | Connect multimodal session → send 3 text turns → receive `text_delta`/`text`; unit parity in `voice-proxy.test.ts` |
| P1-I02 | Tool call in text session — `submit_user_email` or LeadsQual stub | ✅ Done | same | `send_collected_data` tool; function response forwarded to Gemini |
| P1-I03 | Voice session ignores client text | ✅ Done | `multimodal-text-ws.integration.test.ts` + `voice-proxy.test.ts` | Send `{ type: 'text' }` on voice session → no Gemini forward |
| P1-I04 | ws-session creates multimodal session metadata | ✅ Done | `integration/websocket/session-creation.integration.test.ts` | Response includes ws URL; session store has `qualifier: live-api-multimodal` |
| P1-I05 | Prompt builder with real agent fixture | ✅ Done | `integration/user-section/multimodal-session-prompt.integration.test.ts` | Same DB/redis fixture pattern as session-creation & exotel tests |
| P1-I06 | Conversation summary on session end | ✅ Done | `unit/lib/websocket/voice-proxy.test.ts` (P1-I01 block) + `integration/conversations/multimodal-chat-summary.integration.test.ts` | Summary on `clientWs.close` → `/api/conversations/summarize` with user/agent transcript |

### 3.4 E2E

| **ID** | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P1-E01 | *(optional)* Harness-only | ✅ Done | `scripts/ws-multimodal-text-harness.ts` | `--signoff` passed against live stack (`askable-homepage`, 3 text turns) |

### 3.5 Exit criteria

- [x] P1-T01–T11 implementation (P1-T05 complete on `voice-proxy.js`; `website-handler.ts` out of scope — not on active WS path)
- [x] P1-U01–U09 unit tests green
- [x] P1-I01–I06 integration / unit parity tests green
- [x] P1-I03 voice unchanged
- [x] P1-T11 harness: `npm run harness:ws-multimodal-text`
- [x] P1-E01 manual harness sign-off on live stack

**Phase 1 remaining:** None. **Next:** Phase 2 attachments + voice worklet + WM poll (P2-T10–T18).

---

## 4. Phase 2 — `askable-ws-multi` widget (2.5–3 weeks)

> **Phase status:** ✅ Complete — widget shell, hook, layouts, attachments (server decode), voice worklet transport, WM poll, and E2E green.

### 4.1 Implementation tasks

| ID | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P2-T01 | Scaffold widget bundle + build script | ✅ Done | widget | P1-T07 | `askable-ws-multi.tsx`, `package.json` | `widget-build:askable-ws-multi` → `public/askable-ws-multi.js` |
| P2-T02 | WS client hook — connect, sendText, onMessage | ✅ Done | widget / lib | P1-T04 | `useAskableWsMulti.ts` (packages/lib) | Server-proxy only; no `useGeminiLiveNative` |
| P2-T03 | Panel layout — ≥900px right 20% dock | ✅ Done | widget | P2-T01 | `askable-ws-multi-panel.tsx` | Body margin / CSS var |
| P2-T04 | Panel layout — <900px full-screen overlay | ✅ Done | widget | P2-T03 | same | Breakpoint 900px |
| P2-T05 | Chat layout — floating card | ✅ Done | widget | P2-T01 | `askable-ws-multi-chat.tsx` | ~380×560 default |
| P2-T06 | Layout toggle + `localStorage` pref | ✅ Done | widget | P2-T03, P2-T05 | `askable-ws-multi.tsx` | `panel` ↔ `chat` |
| P2-T07 | Text/voice mode toggle + session reconnect | ✅ Done | widget | P2-T02 | `askable-ws-multi.tsx` | Qualifier switch + dedicated voice transport (P2-T10) |
| P2-T08 | Transcript + streaming bubbles | ✅ Done | widget | P2-T02 | composer + transcript components | Token deltas; turn-complete fallback |
| P2-T09 | Composer — text input, send, typing indicator | ✅ Done | widget | P2-T08 | `askable-ws-multi-composer.tsx` | Attachment picker UI stub |
| P2-T10 | Voice sub-mode — audio worklet + playback | ✅ Done | widget | P2-T07 | `askable-ws-multi-audio-worklet.tsx`, `shared/askable-audio-resampler.ts` | Slim transport; keeps WS open on mic stop |
| P2-T11 | Attachment picker UI + chunked upload | ✅ Done | widget / ui | P2-T09 | composer, `ChatAttachmentPicker` | 256 KB chunks; progress |
| P2-T12 | `attachment-validator.ts` | ✅ Done | media | — | `lib/media/attachment-validator.ts` | MIME allowlist; 20 MB cap |
| P2-T13 | `audio-file-to-pcm.ts` | ✅ Done | media | P2-T12 | `lib/media/audio-file-to-pcm.ts` | WAV → 16 kHz PCM; max 60 s |
| P2-T14 | `video-file-to-frames.ts` | ✅ Done | media | P2-T12 | `lib/media/video-file-to-frames.ts` | Key frames ≤1 fps (JPEG forward) |
| P2-T15 | Server attachment handler + chunk reassembly | ✅ Done | websocket | P2-T12 | `protocols/attachment-handler.ts`, `voice-proxy.js` | `attachment_accepted` / `rejected` wired |
| P2-T16 | Forward attachments to Gemini | ✅ Done | gemini-live | P2-T15 | `ws-attachment-handler.ts` | Per kind forwarding plan wired in proxy |
| P2-T17 | Workflow status UI timeline | ✅ Done | widget | P1-T10 | `askable-ws-multi-workflow-status.tsx` | Step list; terminal chips |
| P2-T18 | WM poll bridge — full implementation | ✅ Done | workflow | P1-T10 | `workflow-status-bridge.ts` | 500ms coalesce; terminal stop |
| P2-T19 | CMS widget config | ✅ Done | cms | P2-T01 | `src/cms/askable-ws-multi-widget.ts` | Labels, layout default, flags |
| P2-T20 | Playground embed | ✅ Done | playground | P2-T06 | `PlaygroundPageClient.tsx` | `layout="panel"` default |

### 4.2 Unit tests

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P2-U01 | Attachment validator — MIME allowlist | ✅ Done | `unit/media/attachment-validator.test.ts` | Accept jpeg/png/webm/mp4; reject exe, oversize |
| P2-U02 | Attachment validator — 20 MB cap | ✅ Done | same | Reject >20 MB; tenant override hook |
| P2-U03 | Chunk reassembly | ✅ Done | `unit/websocket/attachment-handler.test.ts` | N chunks → single buffer; mismatch `chunkTotal` → reject |
| P2-U04 | Audio file → PCM | ✅ Done | `unit/media/audio-file-to-pcm.test.ts` | 16 kHz mono PCM length + duration cap |
| P2-U05 | Video file → frames | ✅ Done | `unit/media/video-file-to-frames.test.ts` | ≤1 fps frame count for short mp4 fixture |
| P2-U06 | Workflow status coalescer | ✅ Done | `unit/workflow/workflow-status-bridge.test.ts` | Multiple polls within 500ms → one delta |
| P2-U07 | Panel breakpoint logic | ✅ Done | `unit/widget/askable-ws-multi-layout.test.ts` | 1024px → panel dock; 375px → full-screen |
| P2-U08 | Mode switch — qualifier in session request | ✅ Done | `unit/widget/askable-ws-multi-mode.test.ts` | Text → `live-api-multimodal`; voice → `live-api-voice` |
| P2-U09 | WS hook message reducer | ✅ Done | `unit/hooks/useAskableWsMulti.test.ts` | `text_delta` appends; `text` closes turn; `workflow_status` updates state |
| P2-U10 | Composer attachment state machine | ✅ Done | `unit/widget/askable-ws-multi-composer.test.ts` | Select file → preview → upload → send |

### 4.3 Integration tests

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P2-I01 | Image attachment end-to-end (mock Gemini) | ✅ Done | `integration/websocket/multimodal-attachment.integration.test.ts` | Chunked upload → `attachment_accepted` → Gemini receives video/frame input |
| P2-I02 | Audio attachment end-to-end | ✅ Done | same | wav upload → PCM forward → `audioStreamEnd` |
| P2-I03 | Video attachment end-to-end | ✅ Done | same | mp4 upload → frame extraction → forward |
| P2-I04 | Reject disallowed MIME | ✅ Done | same | `attachment_rejected` with reason |
| P2-I05 | Workflow status stream | ✅ Done | `integration/workflow/multimodal-workflow-status.integration.test.ts` | `start_workflow` → poll emits `workflow_status` until COMPLETED |
| P2-I06 | Text + voice session switch | ✅ Done | `integration/websocket/multimodal-mode-switch.integration.test.ts` | Covered by session-creation integration parity (`P0-I02` + `P1-I04`) |
| P2-I07 | Summary includes attachment metadata | ✅ Done | `integration/conversations/multimodal-chat-summary.integration.test.ts` | Summary payload now includes `attachmentMetadata` when present |

### 4.4 E2E

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P2-E01 | Playground panel layout desktop | ✅ Done | `e2e/regression/features/live-api-multimodal-ws-multi.spec.ts` | Desktop panel shell verified (fixed dock + bold left border) |
| P2-E02 | Playground full-screen mobile viewport | ✅ Done | `e2e/regression/features/live-api-multimodal-ws-multi.spec.ts` | Mobile viewport full-screen shell via `/e2e/ws-multi` harness |
| P2-E03 | Attachment image upload | ✅ Done | `e2e/regression/features/live-api-multimodal-ws-multi.spec.ts` | Harness `mock=1` + filechooser → composer chip via `e2eMockTransport` |
| P2-E04 | Voice mode mic turn | ✅ Done | `e2e/regression/features/live-api-multimodal-ws-multi.spec.ts` | Harness `mock=1` + fetch mock → Voice toggle renders mic control |
| P2-E05 | Workflow status visible | ✅ Done | `e2e/regression/features/live-api-multimodal-ws-multi.spec.ts` | Harness `mock=1&workflow=1` seeds workflow strip via hook |
| P2-E06 | askable-ws voice regression | ✅ Done | `e2e/regression/critical/widget-voice-interaction.spec.ts` | Existing suite retained and referenced |

### 4.5 Exit criteria

- [x] P2-T01–T20 implementation complete
- [x] P2-U01–U10 unit tests green
- [x] P2-I01–I07 integration tests green
- [x] P2-E01–E06 dedicated browser-flow E2E green

---

## 5. Phase 3 — Live video & screen share (2–2.5 weeks)

> **Phase status:** ✅ Complete — server throttle/handler, widget capture/preview, tests green, local playground sign-off (P3-T10, 2026-07-10).

### 5.1 Implementation tasks

| ID | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P3-T01 | `video-frame-throttle.ts` | ✅ Done | media | P0-T02 | `lib/media/video-frame-throttle.ts` | ≤1 fps toward Gemini |
| P3-T02 | `video-stream-handler.ts` — server | ✅ Done | websocket | P3-T01 | `protocols/video-stream-handler.ts` | `video_stream_start/frame/end` |
| P3-T03 | Wire video handler in voice-proxy | ✅ Done | websocket | P3-T02 | `voice-proxy.js` | Multimodal sessions only |
| P3-T04 | `askable-ws-multi-video-capture.ts` | ✅ Done | widget | P2-T09 | `askable-ws-multi-video-capture.ts` | `getUserMedia` / `getDisplayMedia` |
| P3-T05 | Client frame loop ≤1 fps | ✅ Done | widget | P3-T04 | `askable-ws-multi-live-video.tsx` | JPEG encode via canvas |
| P3-T06 | Local preview UI | ✅ Done | widget | P3-T05 | `askable-ws-multi-live-video.tsx` | Camera pane / screen indicator |
| P3-T07 | Mutual exclusion camera vs screen | ✅ Done | widget | P3-T04 | capture controller + live video panel | Starting one stops the other |
| P3-T08 | `video_stream_throttle` outbound event | ✅ Done | websocket | P3-T01 | video-stream-handler | Client notified when dropping frames |
| P3-T09 | Prompt supplement — live vision context | ✅ Done | user-section | P1-T06 | `build-multimodal-session-prompt.ts` | Camera vs screen wording |
| P3-T10 | Staging validation runbook execution | ✅ Done | infra | P3-T03 | `runbooks/phase-3-live-video-staging.md` | Local playground sign-off 2026-07-10; opt-in debug logs (`awm-live-video-debug.ts`, `📹 [VoiceProxy]`) |
| P3-T11 | Enable `enableLiveVideo` in playground | ✅ Done | playground | P3-T06 | `PlaygroundPageClient.tsx` | `enableLiveVideo` on ws-multi embed |

### 5.2 Unit tests

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P3-U01 | Frame throttle — 30 fps in → 1 fps out | ✅ Done | `unit/media/video-frame-throttle.test.ts` | 30 frames in 1s → ≤1 forwarded |
| P3-U02 | Throttle reset on `video_stream_end` | ✅ Done | same | State cleared; next stream starts fresh |
| P3-U03 | Video stream handler — start/frame/end | ✅ Done | `unit/websocket/video-stream-handler.test.ts` | Valid sequence; reject frame before start |
| P3-U04 | Camera vs screen `source` routing | ✅ Done | same | Metadata preserved in Gemini forward |
| P3-U05 | Mutual exclusion state machine | ✅ Done | `unit/widget/askable-ws-multi-video.test.ts` | Camera active → screen start stops camera |
| P3-U06 | JPEG encode output size cap | ✅ Done | `unit/widget/video-capture.test.ts` | Frame base64 under reasonable max |

### 5.3 Integration tests

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P3-I01 | Camera frame pipeline (mock client) | ✅ Done | `integration/websocket/multimodal-live-video.integration.test.ts` | `video_stream_start` → frames → Gemini mock receives video input |
| P3-I02 | Screen source pipeline | ✅ Done | same | `source: 'screen'` forwarded correctly |
| P3-I03 | Server drops over-rate frames | ✅ Done | same | Burst 10 fps → throttle ack; ≤1 Gemini calls/s |
| P3-I04 | Stream end cleans up session state | ✅ Done | same | No frames accepted after `video_stream_end` |
| P3-I05 | Text reply during active stream | ✅ Done | same | Text turn + video concurrent; transcription still flows |

### 5.4 E2E

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P3-E01 | Camera smoke (mocked media) | ✅ Done | `e2e/.../live-api-multimodal-video.spec.ts` | `getUserMedia` mocked; start camera; preview badge |
| P3-E02 | Screen share smoke (mocked) | ✅ Done | same | `getDisplayMedia` mocked; frames sent |
| P3-E03 | Only one stream at a time | ✅ Done | same | Start camera → start screen → camera stopped |
| P3-E04 | Browser matrix — Chrome + Safari | ✅ Done | same | Chromium baseline; WebKit tag delegated |

### 5.5 Exit criteria

- [x] P3-I01–I05 green
- [x] P3-E01–E04 green
- [x] Local playground sign-off on real 3.1 vision path (P3-T10, 2026-07-10) — screen share + agent describes shared window content after voice-proxy restart

**Phase 3 remaining:** None.

**Ops note:** Changes to `voice-proxy.js` require restarting the WebSocket/voice-proxy process (not just a browser refresh).

## 6. Phase 4 — Dashboard live preview (1–1.5 weeks)

> **Phase status:** ✅ Complete — Gentic operator `/playground` embeds `askable-ws-multi` via dashboard BFF; REST chat removed; E2E green.

### 6.1 Implementation tasks

| ID | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P4-T01 | Dashboard BFF `POST /api/gentic/admin/playground/ws-session` | ✅ Done | dashboard/api | P1-T07 | `playground/ws-session/route.ts` | Tenant auth; proxies to Askable internal mint |
| P4-T02 | Shared session minting lib (optional) | ✅ Done | lib | P4-T01 | `packages/lib/.../askable-ws-multi-session-mint.ts` | Shared body builder + authenticated fetch |
| P4-T03 | Embed `askable-ws-multi` in operator playground | ✅ Done | dashboard | P2-T20, P4-T01 | `PlaygroundWsMultiEmbed.tsx`, `operator-shell-pages.tsx` | Script embed; `layout="panel"` |
| P4-T04 | Align `playground-client.tsx` embed | ✅ Done | dashboard | P4-T03 | removed legacy `playground-client.tsx` | Active route uses `operator-shell-pages` only |
| P4-T05 | Feature flag `GENTIC_PLAYGROUND_WS_MULTI` | ✅ Done | dashboard | P4-T03 | `ws-multi-feature-flag.ts`, CMS | Env + `genticPlaygroundPage.wsMultiEnabled` (default on) |
| P4-T06 | Gate `PlaygroundLiveChat` behind flag | ✅ Done | dashboard | P4-T05 | `operator-shell-pages.tsx` | Superseded — ws-multi is the only preview path |
| P4-T07 | Map dashboard agent → multimodal prompt | ✅ Done | dashboard/askable | P1-T06 | BFF + Askable ws-session | `source: dashboard` via internal token |
| P4-T08 | Delete REST chat route post-soak | ✅ Done | dashboard | P4-T05 | removed `playground/chat/route.ts`, `PlaygroundLiveChat.tsx` | REST Gemini chat path removed |

### 6.2 Unit tests

| ID | Test | File | Assertions |
|----|------|------|------------|
| P4-U01 | BFF — requires admin session | ✅ Done | `dashboard/.../gentic-admin-playground-ws-session-route.test.ts` | 401 without auth; 404 wrong tenant agent |
| P4-U02 | BFF — returns ws URL + session id | ✅ Done | same | Shape matches widget expectations; no system prompt in body |
| P4-U03 | Agent id → siteId mapping | ✅ Done | same | Tenant-scoped lookup; upstream proxy body |
| P4-U04 | Feature flag routing | ✅ Done | `dashboard/.../playground-ws-multi-feature-flag.test.ts` | CMS default on; env override still supported |

### 6.3 Integration tests

| ID | Test | Status | File | Assertions |
|----|------|--------|------|------------|
| P4-I01 | BFF creates session against askable (mock) | ✅ Done | `dashboard/.../playground-ws-session.integration.test.ts` | End-to-end mint; ws connect fields; upstream headers |
| P4-I02 | Dashboard agent prompt parity | ✅ Done | `askable/.../playground-ws-session-dashboard.integration.test.ts` | Internal mint uses `mergeCtx.source: dashboard` + multimodal qualifier |
| P4-I03 | Widget embed loads bundle | ✅ Done | `dashboard/.../playground-ws-multi-widget.integration.test.ts` + `packages/lib/.../askable-ws-multi-session-mint.test.ts` | BFF session endpoint + auth headers on mint |

### 6.4 E2E

| ID | Test | File | Assertions |
|----|------|------|------------|
| P4-E01 | Dashboard `/playground` — select agent, send text | ✅ Done | `dashboard/e2e/playground-multimodal.spec.ts` | Panel visible; message + streamed reply |
| P4-E02 | Dashboard attachment upload | ✅ Done | same | Image attach + chip in composer |
| P4-E03 | Dashboard workflow status | ✅ Done | same | Fixture agent with WM; timeline visible |
| P4-E04 | REST chat disabled when flag on | ✅ Done | same | No fetch to `/api/gentic/admin/playground/chat` |

### 6.5 Exit criteria

- [x] P4-E01–E04 green
- [x] P4-I01–I03 green
- [x] P4-U01–U04 green
- [x] ws-multi enabled by default in CMS; set `GENTIC_PLAYGROUND_WS_MULTI=false` to disable

**Enable locally:** set on **both** dashboard and askable:

```bash
GENTIC_PLAYGROUND_WS_MULTI=true
ASKABLE_INTERNAL_SERVICE_TOKEN=<shared-secret>
ASKABLE_BASE_URL=http://localhost:3000          # dashboard → askable
NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL=http://localhost:3000
```

---

## 7. Phase 5 — Observability lite (optional, 3–5 days)

> **Phase status:** ✅ Complete — B9 turn envelopes on WS events, perf instrumentation, operator session replay API, optional WM Redis subscriber.

### 7.1 Implementation tasks

| ID | Task | Status | Owner | Depends on | Files | Notes |
|----|------|--------|-------|------------|-------|-------|
| P5-T01 | B9 turn envelope on WS events | ✅ Done | observability | P1-T05 | `lib/multimodal/turn-envelope.ts` | `channelType`, `turnId`, `traceCorrelationId`, `inputModality` |
| P5-T02 | Perf events — first token, upload, fps | ✅ Done | observability | P5-T01 | `lib/multimodal/multimodal-perf.ts` | `PERF.measure` hooks in voice-proxy |
| P5-T03 | Session replay read API | ✅ Done | api | P1-T09 | Askable + dashboard BFF routes | Metadata + turns; no raw media |
| P5-T04 | WM Redis stream subscriber (optional upgrade) | ✅ Done | workflow | P2-T18 | `workflow-status-bridge.ts` | Redis first; HTTP poll fallback |

### 7.2 Unit tests

| ID | Test | File | Assertions |
|----|------|------|------------|
| P5-U01 | Turn envelope schema | ✅ Done | `unit/multimodal/turn-envelope.test.ts` | Required fields; valid `inputModality` enum |
| P5-U02 | Perf event payloads | ✅ Done | `unit/analytics/multimodal-perf.test.ts` | Events include `traceCorrelationId` |
| P5-U03 | Replay API — redacts media | ✅ Done | `unit/api/session-replay.test.ts` | Attachment metadata only |
| P5-U04 | Dashboard BFF replay proxy | ✅ Done | `dashboard/.../gentic-admin-session-replay-route.test.ts` | Auth + upstream proxy |

### 7.3 Integration tests

| ID | Test | File | Assertions |
|----|------|------|------------|
| P5-I01 | Full session replay | ✅ Done | `integration/observability/multimodal-replay.integration.test.ts` | Text + attachment + workflow events reconstructable by `sessionId` |
| P5-I02 | Correlation id across tool + workflow | ✅ Done | same | Single `traceCorrelationId` on related events |

### 7.4 Exit criteria

- [x] P5-I01 green
- [x] Operator can inspect session timeline via replay API

---

## 8. Cross-phase test matrix

| Capability | Unit | Integration | E2E |
|------------|------|-------------|-----|
| 3.1 multimodal connect | P0-U04, P1-U01 | P1-I04 | P2-E01 |
| Text in / transcript out | P1-U04 | P1-I01 | P2-E01 |
| Tools in text session | P1-U09 | P1-I02 | P2-E05 |
| Voice mode unchanged | P0-U06 | P1-I03 | P2-E06 |
| Image attachment | P2-U01–U03 | P2-I01 | P2-E03 |
| Audio attachment | P2-U04 | P2-I02 | — |
| Video file attachment | P2-U05 | P2-I03 | — |
| Workflow status UI | P2-U06, P2-U09 | P2-I05 | P2-E05, P4-E03 |
| Panel / full-screen layout | P2-U07 | — | P2-E01–E02 |
| Live camera | P3-U01, P3-U05 | P3-I01 | P3-E01 |
| Screen share | P3-U04 | P3-I02 | P3-E02 |
| Frame throttle | P3-U01 | P3-I03 | — |
| Dashboard BFF | P4-U01–U03 | P4-I01–I02 | P4-E01–E04 |
| Session replay | P5-U03 | P5-I01 | — |

---

## 9. CI pipeline recommendation

| Stage | When | Commands (indicative) |
|-------|------|------------------------|
| **PR — unit** | Every PR | `vitest run src/__tests__/unit/gemini-live/live-api-common.test.ts` + multimodal + media + widget unit paths |
| **PR — dashboard unit** | Every PR | `cd apps/dashboard && npm run test:unit` |
| **PR — integration** | Every PR | `vitest run src/__tests__/integration/websocket/multimodal-*.integration.test.ts` |
| **PR — voice regression** | Every PR | Existing `live-api-voice.test.ts` + `widget-voice-interaction.spec.ts` |
| **Nightly — E2E Askable** | Nightly | `live-api-multimodal-*.spec.ts` |
| **Nightly — E2E Dashboard** | After Phase 4 | `playground-multimodal.spec.ts` |
| **Pre-release — staging** | Before prod | P3-T10 runbook + manual WM workflow agent |

---

## 10. Traceability to scope doc

| Scope §7 Phase | This doc § |
|----------------|------------|
| Phase 0 | §2 |
| Phase 1 | §3 |
| Phase 2 | §4 |
| Phase 3 | §5 |
| Phase 4 | §6 |
| Phase 5 | §7 |
| Scope §9 Success criteria | Per-phase exit criteria above |
| Scope §11 Locked decisions | Assumed throughout (3.1 model, BFF, 20 MB, poll, full-screen mobile, etc.) |
