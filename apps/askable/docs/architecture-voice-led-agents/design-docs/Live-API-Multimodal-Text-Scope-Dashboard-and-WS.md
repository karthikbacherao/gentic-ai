# Live API Multimodal Text — Scoped Implementation Plan

**Qualifier:** `live-api-multimodal` (text-primary + multimodal inputs)  
**Status:** Phase 0 ✅ · Phase 1 ✅ · Phase 2 ✅ · Phase 3 ✅ · Phase 4 ✅ · Phase 5 ✅  
**Last updated:** 2026-07-10 (Phases 0–5 complete — dashboard embed, observability, session replay)  
**Related:** [Gemini 3.1 Flash Live Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md) §2.3, [B9 Multimodal Orchestration](./B9-Multimodal-Orchestration-and-Interaction-Model-Design.md)  
**Implementation plan:** [Live-API-Multimodal-Implementation-Plan.md](./Live-API-Multimodal-Implementation-Plan.md) — per-phase task tables, unit tests, integration tests, E2E  
**Feature README:** [Live-API-Multimodal-README.md](../Live-API-Multimodal-README.md) — quick start, architecture, configuration, testing

---

## 1. Summary

This document scopes **Option B (true text-primary live agents)** to a **narrow first release**:

- **In scope:** Server-proxied WebSocket (`voice-proxy`) multimodal sessions, new **`askable-ws-multi`** widget (text + voice + attachments + workflow status), and **dashboard agent live preview** (operator playground).
- **Phased rollout:**
  - **Phase 1** — Text chat over WS (server path)
  - **Phase 2** — **`askable-ws-multi`** UI: text + voice modes, **file attachments** (image, voice/audio file, video file), **workflow execution status stream**
  - **Phase 3** — **Live video** (camera) and **screen share** (streaming frames to Live API)
  - **Phase 4** — Dashboard live preview wired to WS via `askable-ws-multi`
- **Out of scope:** All **client-direct** Live API paths (`useGeminiLiveNative`, `askable-native`, `widget-session` ephemeral tokens), customer embed rollout, telephony, and full B9 Phase 2–3 orchestration.

The goal is to let operators **interact with dashboard-configured agents** over text and multimodal inputs using the same Live API tool stack and rich prompt pipeline as production voice agents — without touching native-audio client hooks.

---

## 2. Product intent

| Question | Answer |
|----------|--------|
| Who uses this first? | Dashboard operators testing agents on `/playground` |
| Where does text run? | Server-side WS bridge only (`voice-proxy.js` / `website-handler.ts`) |
| Which agents? | **Dashboard agents** (`AskbAgent` / tenant-scoped agent records) |
| Widget type | **`askable-ws-multi`** — right **20%** panel on large screens (≥900px); **full-screen** on smaller viewports when `layout: 'panel'` |
| Interaction modes | **Text** and **voice** in one widget (user-toggle); attachments in text mode |
| Workflow UX | Streaming **workflow execution status** updates in-widget while WM instances run |
| Primary output | Text bubbles (streaming) in text mode; spoken audio in voice mode |
| Multimodal input (phased) | Phase 2: file attachments · Phase 3: live camera + screen share |
| `askable-ws` (legacy) | **Unchanged** — voice-only floating widget; no multimodal features added |

---

## 3. In scope / out of scope

### 3.1 In scope

| Surface | Description |
|---------|-------------|
| **WS proxy (server)** | Extend `voice-proxy.js` to accept text, **attachments** (Phase 2), and **live video frames** (Phase 3) for `live-api-multimodal` sessions |
| **askable-ws-multi widget** | **New widget type** — text + voice, attachments, workflow status; **panel** (right 20% on ≥900px, full-screen below) + **chat** layout |
| **askable-ws widget** | **Frozen** — voice-only; no text/attachment changes in this plan |
| **Askable playground** | `/playground/[agentId]` — embed **`askable-ws-multi`** for multimodal testing; keep `askable-ws` for voice regression |
| **Dashboard live preview** | Embed **`askable-ws-multi`** in `/playground` (replace REST chat + mock `LiveAgentPreview`) |
| **Session APIs** | Extend `/api/playground/ws-session`; add dashboard-trusted session path if required |
| **Prompt builder** | `buildMultimodalSessionSystemPrompt` (text UX, no spoken hold phrases) |
| **Shared transport** | `live-api-common.ts` — setupComplete gate, text input builders (extracted from voice 3.1 path) |
| **Tools & tracking** | Reuse voice-proxy tool handlers; server-side conversation summary for chat sessions |
| **Workflow status stream (Phase 2)** | Server pushes WM instance step transitions to widget while `start_workflow` / related tools run |
| **File attachments (Phase 2)** | Upload image, voice/audio file, and video file; forward to Live API via `sendRealtimeInput` |
| **Live video (Phase 3)** | Camera stream and screen share as JPEG/PNG frames (Google Live API ≤1 fps) |

### 3.2 Explicitly out of scope

Do **not** modify these in any phase of this plan:

| Area | Files / paths | Reason |
|------|---------------|--------|
| Client-direct native audio | `useGeminiLiveNative.ts`, `useAskableNative.ts`, `useGeminiNativeAudio.ts` | User constraint — no client-side Live API connect |
| Native widget | `askable-native.tsx`, `widget-session/route.ts`, `widget.ts` | Ephemeral-token / client-direct path |
| Legacy demo chat | `/chat`, `useGeminiLiveText`, `useGeminiLiveTextV2`, `askable-live.ts` | Separate `live-api-demo` line; deprecate later |
| Customer embed rollout | Public `askable-ws-multi.js` on third-party sites | Dashboard agents / operator surfaces only for now |
| Telephony | `exotel-handler.ts`, Exotel routes | Voice-only channel |
| Full B9 orchestration | Channel adapters for API, degradation ladders, cross-modal handoff | Follow-on after Phase 4 |
| Model Registry service | — | Env constant for MVP (`ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`) |

**Deferred beyond Phase 3:** simultaneous live camera + screen share (pick one stream at a time for MVP). Voice ↔ text **mode switch** is in scope for `askable-ws-multi` (reconnect or session handoff — see §6.3).

### 3.3 Current state (baseline)

| Component | Today |
|-----------|-------|
| Dashboard `PlaygroundLiveChat` | REST `POST /api/gentic/admin/playground/chat` → `generateContent` (not Live API) |
| Dashboard `LiveAgentPreview` | Mock demo messages only |
| askable-ws | Voice only — unchanged by this plan |
| askable-ws-multi | **Does not exist** — new widget to build |
| Workflow tools in voice-proxy | `start_workflow`, `get_workflow_status`, etc. when `enableWorkflowTools` — **no UI status stream today** |
| voice-proxy | Handles client `audio` / `audioStreamEnd` only; server can send text to Gemini |
| Playground voice | `/api/playground/ws-session` → voice-proxy → `live-api-voice` |

---

## 4. Architecture

### 4.1 Session qualifier routing

One **qualifier per session**. Text sessions use `live-api-multimodal`; voice sessions keep `live-api-voice`.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Session creation                                 │
│  POST /api/playground/ws-session  { widgetType: 'askable-ws-multi', mode, layout }   │
│  POST /api/gentic/admin/playground/ws-session  (dashboard, auth'd)      │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  buildMultimodalSessionSystemPrompt()  OR  buildVoiceSessionSystemPrompt │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  WebSocket bridge (voice-proxy.js)                                       │
│  Router: session.qualifier → live-api-voice | live-api-multimodal       │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
              ┌─────────────────┴─────────────────┐
              ▼                                   ▼
   live-api-voice                         live-api-multimodal (3.1)
   responseModalities: ['AUDIO']          AUDIO + outputAudioTranscription
   audio in / audio out                    text in / transcript out (text mode UI)
                                           + attachments (Phase 2)
                                           + live video (Phase 3)
```

### 4.2 Multimodal input model (Google Live API)

Per [Gemini Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities):

| Input type | Phase | Client → server | Server → Gemini |
|------------|-------|-----------------|-----------------|
| **Text** | 1 | `{ type: 'text' }` | `sendRealtimeInput({ text })` |
| **Image file** | 2 | `{ type: 'attachment', kind: 'image', mimeType, data }` | `sendRealtimeInput({ video })` with JPEG/PNG frame **or** inline image part per model profile |
| **Voice / audio file** | 2 | `{ type: 'attachment', kind: 'audio', mimeType, data }` | Decode → 16 kHz PCM → `sendRealtimeInput({ audio })` + optional `{ type: 'audioStreamEnd' }` |
| **Video file** | 2 | `{ type: 'attachment', kind: 'video', mimeType, data }` | Extract key frames (≤1 fps cap) → `sendRealtimeInput({ video })` |
| **Live camera** | 3 | `{ type: 'video_frame', source: 'camera', mimeType, data }` | `sendRealtimeInput({ video })` at ≤1 fps |
| **Screen share** | 3 | `{ type: 'video_frame', source: 'screen', mimeType, data }` | Same primitive; `getDisplayMedia()` → canvas capture → JPEG |

**Attachment vs live stream:** Attachments are **discrete uploads** tied to a chat turn (user picks file, sends with optional caption). Live video/screen share are **continuous frame loops** while the user holds the stream active.

### 4.3 Client surfaces (allowed)

Only **WS clients** that talk to the server proxy:

| Client | Location | Transport |
|--------|----------|-----------|
| **askable-ws-multi** | `apps/askable/src/widget/askable-ws-multi*.tsx` | WSS → voice-proxy |
| Askable playground | `PlaygroundPageClient.tsx` | Embeds `askable-ws-multi` |
| Dashboard preview | `/playground` operator shell | Embeds `askable-ws-multi` in preview panel |
| askable-ws (legacy) | `askable-ws*.tsx` | Voice only — **out of scope** for multimodal changes |

**Forbidden pattern:** `GoogleGenAI.live.connect()` in browser with API key or ephemeral token (`useGeminiLiveNative` pattern).

### 4.4 WS protocol

#### 4.4.1 Text (Phase 1)

**Client → server**

```typescript
{ type: 'text', text: string, turnId?: string }
{ type: 'ping' }
// Voice paths unchanged for live-api-voice: audio, audioStreamEnd
```

**Server → client**

```typescript
{ type: 'text_delta', text: string, turnId: string }
{ type: 'text', text: string, turnId: string }           // turn complete
{ type: 'tool_status', name: string, status: 'running' | 'done' }
{ type: 'workflow_status', instanceId: string, definitionKey?: string, status: string, stepId?: string, stepLabel?: string, transitionType?: string, message?: string }
{ type: 'workflow_status_delta', instanceId: string, ... }   // incremental update (Phase 2)
{ type: 'error', message: string }
{ type: 'session_ended', reason: string }
```

When `enableWorkflowTools` is on and the agent calls `start_workflow`, voice-proxy **subscribes** to WM instance transitions (poll or Redis/stream bridge) and forwards **`workflow_status`** events to the client until the instance reaches a terminal state (`COMPLETED`, `FAILED`, `CANCELLED`).

#### 4.4.2 Attachments (Phase 2)

**Client → server**

```typescript
{
  type: 'attachment',
  turnId: string,
  kind: 'image' | 'audio' | 'video',
  mimeType: string,           // e.g. image/jpeg, audio/wav, video/mp4
  fileName?: string,
  data: string,               // base64 payload (chunked for large files — see 4.4.4)
  chunkIndex?: number,
  chunkTotal?: number,
  caption?: string            // optional text sent with attachment
}
{ type: 'attachment_complete', turnId: string, attachmentId: string }
```

**Server → client**

```typescript
{ type: 'attachment_accepted', attachmentId: string, turnId: string }
{ type: 'attachment_rejected', attachmentId: string, reason: string }
```

Server validates MIME type, size limits, and tenant policy before forwarding to Gemini.

#### 4.4.3 Live video & screen share (Phase 3)

**Client → server**

```typescript
{ type: 'video_stream_start', source: 'camera' | 'screen', turnId?: string }
{
  type: 'video_frame',
  source: 'camera' | 'screen',
  mimeType: 'image/jpeg',
  data: string,               // base64 JPEG/PNG frame
  sequence: number,
  timestampMs: number
}
{ type: 'video_stream_end', source: 'camera' | 'screen' }
```

**Server → client**

```typescript
{ type: 'video_stream_ack', source: 'camera' | 'screen' }
{ type: 'video_stream_throttle', maxFps: number }   // enforce ≤1 fps toward Gemini
```

Throttling and frame dropping happen **server-side** so clients cannot exceed Google’s Live API video rate limits.

#### 4.4.4 Large attachment chunking

| Limit | MVP value |
|-------|-----------|
| Max single attachment size | **20 MB** (tenant-configurable) |
| WS chunk size | 256 KB base64 per message |
| Allowed MIME types | `image/jpeg`, `image/png`, `image/webp`, `audio/wav`, `audio/mpeg`, `audio/webm`, `video/mp4`, `video/webm` |

Voice-only messages (`audio`, `interrupted`, etc.) remain unchanged for `live-api-voice` sessions.

### 4.5 Model strategy

**Decision (locked):** Multimodal sessions use **`gemini-3.1-flash-live-preview`** from **Phase 1** — the same Flash Live 3.1 line as production voice, under a separate session qualifier (`live-api-multimodal`).

| Setting | Value |
|---------|-------|
| Default | `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` → `gemini-3.1-flash-live-preview` |
| Protocol profile | `flash-live-3_1` under `live-api-multimodal/` (reuse `setupComplete` gate, multi-part events, `thinkingLevel` from `live-api-voice/flash-live-3_1`) |
| Env override | `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` (server), optional `NEXT_PUBLIC_*` for widget labels only |
| Rollback | `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` pattern — document a multimodal rollback id if 3.1 multimodal path regresses |

**3.1 text-mode output note:** `gemini-3.1-flash-live-preview` is a **native audio output** model (`responseModalities: ['AUDIO']` only per Google). Text mode in `askable-ws-multi` therefore uses:

1. **Primary agent reply UI:** `outputAudioTranscription` streamed as `text_delta` / `text` (transcription-driven chat bubbles).
2. **Optional:** Suppress or mute audio playback in text mode so the UX feels text-first (config flag `textModeSuppressAudio`).
3. **Voice mode:** Unchanged `live-api-voice` path — spoken audio + optional captions.

This avoids a separate 2.0 demo model line and keeps one Flash Live generation for inputs (text, attachments, video frames) across qualifiers.

| Phase | Model requirement |
|-------|-------------------|
| Phase 1 | 3.1 Live connect + text in via `sendRealtimeInput`; text out via transcription side-channel |
| Phase 2 | Same model — image / audio file / video file inputs |
| Phase 3 | Same model — live camera + screen share (`TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO`) |

### 4.6 Module layout

```
apps/askable/src/lib/gemini-live/
  live-api-common.ts                    # setupComplete, sendLiveTextInput, sendLiveVideoInput, sendLiveAudioInput
  live-api-multimodal/
    resolve-profile.ts
    flash-live-3_1/                     # Same wire profile as voice 3.1
      ws-setup.ts                       # AUDIO + outputAudioTranscription (text mode UI)
      ws-greeting.ts
      ws-realtime-input.ts              # text + attachment + video frame forwarding
      ws-attachment-handler.ts          # Phase 2
      ws-video-stream-handler.ts        # Phase 3
      gemini-connection-setup.ts
    shared/                             # Reuse tool-round-trip from live-api-voice/shared
  live-api-voice/                       # FROZEN — no behavior change

apps/askable/src/lib/media/             # NEW (Phase 2–3)
  attachment-validator.ts               # MIME, size, tenant policy
  audio-file-to-pcm.ts                  # wav/mp3/webm → 16 kHz PCM for Live API
  video-file-to-frames.ts               # mp4/webm → JPEG frames at ≤1 fps
  video-frame-throttle.ts               # Phase 3 — rate limit toward Gemini

apps/askable/src/lib/user-section/
  build-multimodal-session-prompt.ts    # NEW — fork of build-voice-session-prompt.ts

apps/askable/src/lib/websocket/
  voice-proxy.js                        # qualifier router + text/attachment/video/workflow messages
  protocols/
    chat-handler.ts                     # text turn forwarding
    attachment-handler.ts               # Phase 2
    video-stream-handler.ts             # Phase 3
    workflow-status-bridge.ts           # Phase 2 — WM instance → workflow_status WS events
    website-handler.ts                  # multimodal outbound stream

apps/askable/src/widget/
  askable-ws-multi.tsx                    # NEW — shell, layout modes, mode toggle
  askable-ws-multi-panel.tsx              # Right 20% dock (≥900px); full-screen (<900px)
  askable-ws-multi-chat.tsx               # Compact chat-bubble layout
  askable-ws-multi-composer.tsx           # Text input + attachment picker + mic toggle
  askable-ws-multi-workflow-status.tsx    # Streaming workflow execution timeline
  askable-ws-multi-video-capture.ts       # Phase 3 — camera / screen share
  askable-ws-multi-audio-worklet.tsx      # Voice mode — reuse patterns from askable-ws-audio-worklet
  ASKABLE-WS-MULTI-README.md

cms/askable/widgets/
  askable-ws-multi.ts                     # Widget copy, default layout, feature flags
```

---

## 5. Dashboard integration

### 5.1 Target UX

On `/playground`:

1. Operator selects a dashboard agent.
2. **Live preview** panel shows a real chat thread (not mock `demoMessages`).
3. Messages stream over WS through Askable's proxy with full agent config (tools, LeadsQual, etc.).
4. **Phase 2:** Operator can attach image, voice/audio file, or video file to a message.
5. **Phase 3:** Operator can start **live camera** or **screen share** during the session; agent sees frames and replies in text.
6. Optional: link or tab to open Askable voice playground for the same agent (existing `NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL`).

### 5.2 Auth & session creation

Dashboard agents live in shared Prisma (`AskbAgent`). **Locked:** use **Option A — Dashboard BFF**.

| Approach | Implementation |
|----------|----------------|
| **Dashboard BFF (locked)** | `POST /api/gentic/admin/playground/ws-session` in dashboard → calls Askable internal API or shared lib |
| ~~Option B~~ | ~~Direct Askable `/api/playground/ws-session` with admin JWT~~ — not used for MVP |

**Security requirements:**

- Tenant-scoped agent lookup (`tenantId` from Gentic admin session).
- No quota bypass in production (operator sessions may use separate rate limits).
- System prompt never returned to client (WS proxy only).

### 5.3 Components to wire

| Component | Change |
|-----------|--------|
| `apps/dashboard/.../operator-shell-pages.tsx` | Embed **`AskableWSMultiWidget`** in `previewPanel` with `layout="panel"` |
| `apps/dashboard/.../playground-client.tsx` | Same embed pattern (replace mock `LiveAgentPreview`) |
| `packages/ui/.../LiveAgentPreview.tsx` | **Deprecated** for live path — optional thin wrapper around `askable-ws-multi` chat layout only |
| `PlaygroundLiveChat.tsx` | **Deprecated** — replaced by widget embed |

### 5.4 Prompt parity

Dashboard REST chat today uses `buildAgentSystemPrompt` (simplified). WS path should use **`buildMultimodalSessionSystemPrompt`** so preview matches production agent behavior (KG, Mem, guardrails, tools).

**Gap to close:** Map dashboard `agentId` → Askable `siteId` / connection-path config, or invoke shared prompt builder with `AskbAgent.configuration`.

---

## 6. `askable-ws-multi` widget

New widget type — **separate bundle** from `askable-ws`. Does not modify `useGeminiLiveNative` or `askable-native`.

### 6.1 Widget identity & embed

| Property | Value |
|----------|-------|
| **Widget id** | `askable-ws-multi` |
| **Bundle** | `public/askable-ws-multi.js` (build target `widget-build:askable-ws-multi`) |
| **Script tag** | `data-widget="askable-ws-multi"` `data-site-id="..."` `data-layout="panel"` |
| **CMS** | `/cms/askable/widgets/askable-ws-multi.ts` — labels, default layout, enabled features |
| **Transport** | Server-proxied WSS only (same session APIs as §5.2) |

### 6.2 Layout modes

The widget mounts on an **existing page** without replacing host content. Two layout modes:

#### 6.2.1 `panel` mode (default) — large screens only (MVP)

**MVP scope:** `panel` layout ships for **large screens only**. Smaller viewports use **full-screen** when `layout: 'panel'` is requested (no bottom sheet in MVP).

**Large screens (≥ `md`, 900px):** right **20%** full-height column.

```
┌──────────────────────────────────────────────┬────────────┐
│           Host page content (80%)            │  ws-multi  │
│                                              │   panel    │
│                                              │  full H    │
└──────────────────────────────────────────────┴────────────┘
```

| Behavior | Large screen (`≥900px`) |
|----------|-------------------------|
| Width | **20vw** (min 320px, max 480px), `position: fixed`, `right: 0`, `top: 0`, `height: 100vh` |
| Host page | `margin-right` or `--askable-multi-panel-width` on `document.body` |
| Collapse | Chevron → tab on right edge |
| Breakpoint | `900px` (`theme.breakpoints` / `md`); CMS-overridable via `panelBreakpointPx` |

**Small screens (`<900px`):** selecting `panel` **defaults to full-screen overlay** (100vw × 100vh). No right rail, no bottom sheet in MVP.

```
┌──────────────────────────────────────────────┐
│                                              │
│           askable-ws-multi (full screen)     │
│                                              │
│                                              │
└──────────────────────────────────────────────┘
```

| Behavior | Small screen (`<900px`) |
|----------|-------------------------|
| Default | **Full-screen overlay** — `position: fixed`, `inset: 0`, `z-index` above host content |
| Host page | Hidden behind overlay while widget is open |
| Dismiss | Close / back chevron → exit full-screen (minimize to tab or close session per product config) |
| Bottom sheet (40vh) | **Deferred** — not in MVP; may add later as an intermediate layout |

**Rationale:** A 20% right rail on a phone is unusable. Full-screen on small devices is simpler for MVP and maximizes space for composer, transcript, attachments, and workflow status. Large-screen **panel** remains the primary dashboard embed pattern.

`chat` mode is unchanged — floating card on any viewport; user can switch `panel` ↔ `chat` on large screens per §6.2.2.

#### 6.2.2 `chat` mode — compact floating chat

| Behavior | Spec |
|----------|------|
| Position | Bottom-right (or configurable corner) floating card |
| Size | ~380×560px default; expandable to ~50vw max |
| Use case | Lighter embed on dashboard preview when full panel is too heavy |
| Toggle | User or config can switch `panel` ↔ `chat` without losing session (persist layout pref in `localStorage`) |

### 6.3 Interaction modes: text + voice

| Mode | Session qualifier | Input | Output |
|------|-------------------|-------|--------|
| **Text** | `live-api-multimodal` | Keyboard, attachments | Streaming text bubbles |
| **Voice** | `live-api-voice` | Mic (16 kHz PCM via worklet) | Spoken audio + optional transcript captions |

**Mode switch UX:**

- Header toggle: **Text** | **Voice** (icons + labels).
- Switching modes **ends the current Live session** and starts a new WS session with the other qualifier (MVP). Conversation context carries via server-side Mem / summary handoff where available.
- Voice mode shows mic orb + speaking/listening states (reuse `VoiceOrb` patterns from `@repo/ui`).
- Text mode shows composer + transcript + attachment chips.

### 6.4 Attachments (Phase 2)

| File | Role |
|------|------|
| `askable-ws-multi-composer.tsx` | Paperclip / “+” → file picker; preview chips; chunked WS upload |
| `packages/ui` | Optional shared `ChatAttachmentPicker` (MUI theming, spacing variants) |

**Supported uploads per message:**

- **Image** — jpeg, png, webp
- **Voice / audio file** — wav, mp3, webm
- **Video file** — mp4, webm (server extracts frames)

Show upload progress, MIME/size validation errors, inline previews. Attachments render inside user chat bubbles.

### 6.5 Workflow execution status stream (Phase 2)

When workflow tools are enabled (`enableWorkflowTools` + `WORKFLOW_MANAGER_BASE_URL`), the widget shows **live execution progress** — not just a final tool result.

**UI component:** `askable-ws-multi-workflow-status.tsx`

| Element | Behavior |
|---------|----------|
| **Status strip** | Appears below composer or inline in transcript when a workflow starts |
| **Instance header** | `definitionKey`, `instanceId` (truncated), overall status chip (`RUNNING`, `AWAITING_HUMAN`, etc.) |
| **Step timeline** | Vertical list of steps; current step highlighted; completed steps checkmarked |
| **Streaming updates** | Animate new transitions as `workflow_status` WS messages arrive |
| **Terminal states** | Success (green), failed (red), HITL pending (amber + “approval required” if applicable) |
| **Deep link** | Optional link to WM dashboard instance page (`WORKFLOW_MANAGER_BASE_URL/dashboard/instances/{id}`) |

**Server responsibility:** After `start_workflow` returns `instanceId`, voice-proxy emits `workflow_status` / `workflow_status_delta` until terminal. **Redis completion stream** is preferred when `WORKFLOW_MANAGER_REDIS_URL` (or shared `REDIS_URL`) is configured; otherwise **WM HTTP poll** (`GET /api/v1/instances/{instanceId}`) remains the fallback.

### 6.6 Live video & screen share (Phase 3)

| File | Role |
|------|------|
| `askable-ws-multi-video-capture.ts` | `getUserMedia` + `getDisplayMedia` → JPEG frames ≤1 fps |
| `askable-ws-multi-composer.tsx` | Camera / screen-share toggles (text mode only) |

Mutual exclusion: one live stream at a time (camera **or** screen). Local preview pane in panel layout; thumbnail in chat layout.

### 6.7 Playground & dashboard embed

```tsx
// PlaygroundPageClient.tsx — primary test surface
<AskableWSMultiWidget
  siteId={agentId}
  layout="panel"           // or "chat"
  defaultInteractionMode="text"
  enableAttachments
  enableWorkflowStatus
  enableLiveVideo={false}  // Phase 3
/>
```

Dashboard `/playground` embeds the same component in the preview panel slot (replaces `PlaygroundLiveChat` REST path).

### 6.8 `askable-ws` (unchanged)

`askable-ws` remains the **voice-only** floating mic widget for production customer sites and voice regression. **No** text UI, attachments, or workflow status panel added to `askable-ws` in this plan.

---

## 7. Phased deliverables

> **Detailed task tables** (implementation + unit + integration + E2E per phase): [Live-API-Multimodal-Implementation-Plan.md](./Live-API-Multimodal-Implementation-Plan.md)

### Phase 0 — Foundation (3–5 days)

| # | Deliverable | Status | Owner area |
|---|-------------|--------|------------|
| 0.1 | Extract `live-api-common.ts` from `flash-live-3_1` helpers | ✅ Done | askable/gemini-live |
| 0.2 | Add `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` (`gemini-3.1-flash-live-preview`) to `ai.ts` | ✅ Done | askable/config |
| 0.3 | Document WS protocol + `ASKABLE-WS-MULTI-README.md` (text, attachments, video, workflow status) | ✅ Done | askable/widget |
| 0.4 | Voice regression CI still green | ✅ Done | askable/tests |

**Exit:** Unit tests for common helpers; no voice behavior change.

---

### Phase 1 — Server WS text path (1.5–2 weeks)

| # | Deliverable | Status | Owner area |
|---|-------------|--------|------------|
| 1.1 | `live-api-multimodal/flash-live-3_1/ws-setup.ts` — 3.1 connect + `outputAudioTranscription` for text mode | ✅ Done | askable/gemini-live |
| 1.2 | Qualifier router in `voice-proxy.js` (`session.qualifier`) | ✅ Done | askable/websocket |
| 1.3 | Client `{ type: 'text' }` handling → `sendLiveTextInput` | ✅ Done | voice-proxy.js |
| 1.4 | Stream model text parts → client as `text_delta` / `text` | 🟡 Partial | voice-proxy (`website-handler.ts` deferred) |
| 1.5 | `buildMultimodalSessionSystemPrompt` + text tool UX instructions | ✅ Done | askable/user-section |
| 1.6 | Extend `/api/playground/ws-session` — accept `mode: 'live-api-text'` | ✅ Done | askable/api |
| 1.7 | Tool handlers work in text sessions (LeadsQual, email, e-commerce) | ✅ Done | voice-proxy |
| 1.8 | Conversation summary key: `conversation:live:chat:agent:{id}:{sessionId}` | ✅ Done | conversation-summary |
| 1.9 | Stub `workflow_status` forward path when `start_workflow` returns `instanceId` | ✅ Done | voice-proxy + workflow-status-bridge |

**Exit:** Manual WS test client can complete a 3-turn chat with tool call; voice sessions unaffected.

---

### Phase 2 — `askable-ws-multi` widget: text + voice + attachments + workflow status (2.5–3 weeks)

> All Phase 2 deliverables: ⏳ Pending

| # | Deliverable | Status | Owner area |
|---|-------------|--------|------------|
| 2.1 | **Scaffold `askable-ws-multi`** bundle + `widget-build:askable-ws-multi` | ⏳ Pending | askable/widget |
| 2.2 | **`panel` layout** — large-screen right 20% dock; **small-screen full-screen fallback** | ⏳ Pending | askable-ws-multi-panel.tsx |
| 2.3 | **`chat` layout** — compact floating card mode + layout toggle | ⏳ Pending | askable-ws-multi-chat.tsx |
| 2.4 | **Text + voice mode toggle** — session reconnect per qualifier (§6.3) | ⏳ Pending | askable-ws-multi.tsx |
| 2.5 | Chat transcript + composer (`askable-ws-multi-composer.tsx`) | ⏳ Pending | askable/widget |
| 2.6 | Voice sub-mode — mic worklet, audio playback (patterns from `askable-ws-audio-worklet`) | ⏳ Pending | askable-ws-multi-audio-worklet.tsx |
| 2.7 | **Attachment picker** — image, audio/voice file, video file | ⏳ Pending | composer + packages/ui |
| 2.8 | **Server attachment handler** — validate MIME/size, chunks, forward to Gemini | ⏳ Pending | voice-proxy + attachment-handler.ts |
| 2.9 | **`live-api-common` media helpers** | ⏳ Pending | askable/lib/media |
| 2.10 | **`askable-ws-multi-workflow-status.tsx`** — streaming step timeline from `workflow_status` WS events | ⏳ Pending | askable/widget |
| 2.11 | **WM status bridge** — poll/stream instance transitions after `start_workflow` | ⏳ Pending | voice-proxy |
| 2.12 | CMS config `/cms/askable/widgets/askable-ws-multi.ts` | ⏳ Pending | cms |
| 2.13 | Playground embed `askable-ws-multi` (panel default) | ⏳ Pending | askable/playground |
| 2.14 | E2E: text chat, voice turn, attachment upload, workflow status stream | ⏳ Pending | askable/e2e |

**Exit:** `askable-ws-multi` on playground supports panel + chat layouts, text/voice toggle, file attachments, and live workflow execution status.

---

### Phase 3 — Live video & screen share (2–2.5 weeks)

> **Phase status:** ✅ Complete — see [Implementation Plan §5](./Live-API-Multimodal-Implementation-Plan.md#5-phase-3--live-video--screen-share-22-25-weeks).

| # | Deliverable | Status | Owner area |
|---|-------------|--------|------------|
| 3.1 | **`video-stream-handler.ts`** — frame throttle (≤1 fps), camera vs screen routing | ✅ Done | askable/websocket |
| 3.2 | **`askable-ws-multi-video-capture.ts`** — `getUserMedia` + `getDisplayMedia` → JPEG frames | ✅ Done | askable/widget |
| 3.3 | WS protocol: `video_stream_start`, `video_frame`, `video_stream_end` | ✅ Done | voice-proxy + widget |
| 3.4 | Server-side frame dropping / backpressure when client exceeds rate | ✅ Done | video-frame-throttle.ts |
| 3.5 | Local preview UI in panel + chat layouts | ✅ Done | askable-ws-multi-live-video.tsx |
| 3.6 | Prompt supplement for live vision (camera vs screen context) | ✅ Done | build-multimodal-session-prompt |
| 3.7 | Model validation — 3.1 vision + text path for live video | ✅ Done | local playground (2026-07-10); staging deploy optional |
| 3.8 | E2E: camera stream + screen share smoke tests | ✅ Done | askable/e2e (`live-api-multimodal-video.spec.ts`) |

**Exit:** `askable-ws-multi` supports live camera and screen share in text mode; agent receives frames and replies in text.

---

### Phase 4 — Dashboard live preview (1–1.5 weeks)

> All Phase 4 deliverables: ✅ Done

| # | Deliverable | Status | Owner area |
|---|-------------|--------|------------|
| 4.1 | Dashboard BFF WS session API — `POST /api/gentic/admin/playground/ws-session` | ✅ Done | dashboard/api |
| 4.2 | Embed **`askable-ws-multi`** in operator `/playground` (`layout: 'panel'` default) | ✅ Done | dashboard + askable/widget |
| 4.3 | Gate REST `PlaygroundLiveChat` behind **feature flag**; remove mock `LiveAgentPreview` data path | ✅ Done | dashboard |
| 4.4 | `useAskableWsMulti` hook in `packages/lib` if needed for non-script embed | ✅ Done | packages/lib |
| 4.5 | E2E: dashboard playground — text, attachment, workflow status | ✅ Done | dashboard/e2e |
| 4.6 | Delete REST `/api/gentic/admin/playground/chat` after Phase 4 soak | ✅ Done | dashboard |

**Exit:** Dashboard `/playground` uses `askable-ws-multi` with right-20% panel for live agent testing.

---

### Phase 5 — Observability lite (optional, 3–5 days)

> All Phase 5 deliverables: ✅ Done

| # | Deliverable | Status |
|---|-------------|--------|
| 5.1 | Minimal B9 turn envelope (`channelType: 'chat'`, `turnId`, `traceCorrelationId`, `inputModality`) on WS events | ✅ Done |
| 5.2 | Perf events: first token latency, attachment upload duration, video frame rate | ✅ Done |
| 5.3 | Session replay read API for operators (includes attachment metadata, not raw media by default) | ✅ Done |
| 5.4 | WM Redis completion stream subscriber (optional; HTTP poll fallback) | ✅ Done |

**Exit:** Multimodal sessions reconstructable from logs + summary store via `GET /api/gentic/admin/sessions/{sessionId}/replay`.

---

## 8. Effort estimate

Assuming **1 senior + 1 mid engineer** familiar with voice-proxy:

| Phase | Duration | Cumulative |
|-------|----------|------------|
| Phase 0 — Foundation | 3–5 days | ~1 wk |
| Phase 1 — Server WS text | 1.5–2 wks | ~3 wks |
| Phase 2 — `askable-ws-multi` widget | 2.5–3 wks | ~6 wks |
| Phase 3 — Live video + screen share | 2–2.5 wks | ~8.5 wks |
| Phase 4 — Dashboard preview | 1–1.5 wks | ~10 wks |
| Phase 5 — Observability (optional) | 3–5 days | ~10.5 wks |

**MVP through dashboard (Phases 0–4): ~10–11 weeks** (+ ~1–2 weeks buffer).

Phase 2 adds widget layout work (right-20% panel + chat mode) and workflow status streaming on top of attachments.

---

## 9. Success criteria

### Phase 1 gates (text)

- [x] Manual WS client completes 3-turn text chat with tool call
- [x] Voice regression suite unchanged

### Phase 2 gates (`askable-ws-multi`)

- [x] Widget renders in **`panel`** mode on large screens (≥900px) — right 20% dock; host page not obscured
- [x] Widget renders in **`panel`** mode on small screens (<900px) — **full-screen overlay** by default
- [x] Widget renders in **`chat`** mode — compact floating card; user can switch layouts
- [x] **Text** and **voice** mode toggle works (separate WS sessions per qualifier)
- [x] Upload **image**, **voice/audio file**, **video file** with optional caption
- [x] **`workflow_status`** events stream in-widget during `start_workflow` execution
- [x] Step timeline updates until terminal WM state
- [x] `askable-ws` voice regression unchanged

### Phase 3 gates (live video)

- [x] **Live camera** stream — agent receives frames and replies in text while stream active
- [x] **Screen share** — same behavior via `getDisplayMedia` (local playground, 2026-07-10)
- [x] Server enforces ≤1 fps toward Gemini; client receives throttle ack when needed
- [x] Only one live stream (camera **or** screen) at a time

### Phase 4 gates (dashboard)

- [x] Dashboard `/playground` embeds **`askable-ws-multi`** (panel layout default)
- [x] Operator can use text, voice, attachments, workflow status, and (Phase 3) live video
- [x] No changes to `useGeminiLiveNative`, `askable-native`, or `widget-session`
- [x] REST playground chat behind **feature flag**; removed after Phase 4 soak

### Phase 5 gates (observability)

- [x] WS outbound events carry B9 turn envelope fields (`turnId`, `traceCorrelationId`, `inputModality`)
- [x] Perf events emitted for first token, attachment upload, and video frame rate (when instrumentation enabled)
- [x] Operator session replay API returns metadata + turn timeline without raw media

### Non-goals for full sign-off

- Customer-site `askable-ws-multi` embed (operator/dashboard only)
- Simultaneous camera + screen share
- Telephony multimodal
- Adding multimodal features to legacy `askable-ws`

---

## 10. Risks & mitigations

| Risk | Mitigation |
|------|------------|
| Model lacks vision for attachments / live video | 3.1 locked from Phase 1 — validate attachment + video on staging before Phase 2/3 ship |
| TEXT Live model behavior differs from 3.1 voice | Same model; text mode uses transcription side-channel; optional `textModeSuppressAudio` |
| Large attachments saturate WS / memory | Chunked upload, server size caps, streaming decode where possible |
| Audio file decode latency (ffmpeg/wasm) | Server-side decode preferred; cap duration (e.g. 60 s voice memos) |
| Screen share permissions denied or browser quirks | Graceful fallback messaging; test Chrome/Safari/Firefox matrix |
| >1 fps video frames rejected by Gemini | Server-side throttle + drop; never trust client rate |
| Dashboard ↔ Askable agent ID / prompt mismatch | Single prompt builder; integration test with shared agent fixture |
| voice-proxy complexity grows | Qualifier router + separate handler modules; frozen `live-api-voice` |
| Media retention / compliance | Store attachment metadata in summary only; optional blob storage is a separate policy decision |
| Host page layout clash (20% panel) | Large screens only: body margin-right; small screens use full-screen overlay (no side margin) |
| WM poll rate vs WS noise | Throttle `workflow_status` deltas; coalesce step updates (e.g. 500ms) |
| Text/voice mode switch drops context | Mem handoff + visible “new session” indicator on toggle |

---

## 11. Locked decisions

All items below use the **default recommendation** — no further product sign-off required unless noted.

| # | Topic | Locked choice |
|---|--------|---------------|
| 1 | Dashboard session API | **Dashboard BFF** — `POST /api/gentic/admin/playground/ws-session` in dashboard → Askable/internal lib (preferred for multi-app deploy) |
| 2 | MVP Live model | **`gemini-3.1-flash-live-preview`** from Phase 1; text mode UI via `outputAudioTranscription` |
| 3 | Preview component | **Embed `askable-ws-multi`** — deprecate REST `PlaygroundLiveChat` and mock `LiveAgentPreview` data path |
| 4 | Streaming UX | **Token deltas** when model supports; else **turn-complete** bubbles |
| 5 | REST chat fate | **Feature flag** gate existing `/api/gentic/admin/playground/chat`; delete after Phase 4 soak |
| 6 | Attachment size limit | **20 MB** default per file; tenant-configurable override |
| 7 | Video file strategy | **Key frames only** at ≤1 fps (no full transcode pipeline in MVP) |
| 8 | Screen share audio | **Video-only** frames (no system audio capture in MVP) |
| 9 | Attachment storage | **Ephemeral** — forward to Gemini; retain **metadata only** in conversation summary |
| 10 | Default layout | **`panel`** on dashboard/playground embed (right 20% on ≥900px) |
| 11 | Workflow status source | **Redis completion stream** when configured; **WM HTTP poll** fallback |
| 12 | Small-screen `panel` | **Full-screen overlay** below 900px; bottom sheet deferred |
| 13 | Panel width (large screens) | **20vw** fixed default (min 320px, max 480px); user-resizable drag handle deferred to Phase 2 stretch |

---

## 12. Test plan (summary)

> Full per-phase test specs: [Live-API-Multimodal-Implementation-Plan.md](./Live-API-Multimodal-Implementation-Plan.md) §2–§8

| Layer | Tests |
|-------|-------|
| Unit | `live-api-common`, multimodal setup JSON, prompt builder, protocol parsers, attachment validator, frame throttle |
| Integration | WS text round-trip; image/audio/video attachment forward; live video frame pipeline |
| E2E (Askable) | `askable-ws-multi` panel + chat layouts · text/voice · attachments · workflow status · Phase 3 video |
| E2E (Dashboard) | `/playground` embed — panel mode smoke |
| Regression | **`askable-ws` voice suite unchanged** |
| Browser matrix | Chrome + Safari for `getUserMedia` / `getDisplayMedia` (Phase 3) |

---

## 13. References

| Doc / code | Role |
|------------|------|
| **[Live-API-Multimodal-Implementation-Plan.md](./Live-API-Multimodal-Implementation-Plan.md)** | Per-phase tasks, unit/integration/E2E tables |
| [Gemini 3.1 Flash Live Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md) §2.3 | Qualifier taxonomy |
| [B9 Multimodal Design](./B9-Multimodal-Orchestration-and-Interaction-Model-Design.md) | Long-term orchestration (Phase 5+ only here) |
| [Gemini Live API — capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities) | Video input ≤1 fps, multimodal `sendRealtimeInput` |
| `apps/askable/src/lib/websocket/voice-proxy.js` | WS bridge |
| `apps/askable/src/widget/ASKABLE-WS-MULTI-README.md` | Widget protocol + layout modes |
| `apps/askable/src/lib/workflow/execute-workflow-tool-call.ts` | Workflow tool handlers (`start_workflow`, etc.) |

---

## Appendix A — File touch list

### Modify

- `apps/askable/src/lib/websocket/voice-proxy.js`
- `apps/askable/src/lib/websocket/protocols/website-handler.ts`
- `apps/askable/src/app/api/playground/ws-session/route.ts`
- `apps/askable/src/lib/config/ai.ts`
- `apps/askable/src/app/playground/[agentId]/PlaygroundPageClient.tsx`
- `apps/dashboard/src/components/operator/operator-shell-pages.tsx`
- `apps/dashboard/src/app/ai-agent/preview/playground-client.tsx`
- `apps/askable/package.json` (add `widget-build:askable-ws-multi` script)

### Create — `askable-ws-multi` widget

- `apps/askable/src/widget/askable-ws-multi.tsx`
- `apps/askable/src/widget/askable-ws-multi-panel.tsx`
- `apps/askable/src/widget/askable-ws-multi-chat.tsx`
- `apps/askable/src/widget/askable-ws-multi-composer.tsx`
- `apps/askable/src/widget/askable-ws-multi-workflow-status.tsx`
- `apps/askable/src/widget/askable-ws-multi-audio-worklet.tsx`
- `apps/askable/src/widget/askable-ws-multi-video-capture.ts` (Phase 3)
- `apps/askable/src/widget/ASKABLE-WS-MULTI-README.md`
- `cms/askable/widgets/askable-ws-multi.ts`

### Create — server / shared

- `apps/askable/src/lib/gemini-live/live-api-common.ts`
- `apps/askable/src/lib/gemini-live/live-api-multimodal/**`
- `apps/askable/src/lib/media/**` (Phase 2–3)
- `apps/askable/src/lib/user-section/build-multimodal-session-prompt.ts`
- `apps/askable/src/lib/websocket/protocols/chat-handler.ts`
- `apps/askable/src/lib/websocket/protocols/attachment-handler.ts` (Phase 2)
- `apps/askable/src/lib/websocket/protocols/video-stream-handler.ts` (Phase 3)
- `apps/askable/src/lib/websocket/protocols/workflow-status-bridge.ts` (Phase 2)
- `packages/lib/src/hooks/useAskableWsMulti.ts` (optional — server-proxy only)
- `packages/ui/src/components/ChatAttachmentPicker/**` (Phase 2)
- `apps/dashboard/src/app/api/gentic/admin/playground/ws-session/route.ts` (dashboard BFF — locked)

### Do not modify

- `apps/askable/src/widget/askable-ws.tsx` (and askable-ws bundles)
- `apps/askable/src/lib/hooks/useGeminiLiveNative.ts`
- `apps/askable/src/lib/hooks/useAskableNative.ts`
- `apps/askable/src/widget/askable-native.tsx`
- `apps/askable/src/app/api/askable/widget-session/route.ts`
- `apps/askable/src/lib/hooks/useGeminiLiveText*.ts`
- `apps/askable/src/app/chat/**`
