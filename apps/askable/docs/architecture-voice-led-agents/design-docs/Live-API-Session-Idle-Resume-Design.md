# Live API Session Idle, Pause, and Resume — Design Specification

**Qualifier:** `live-api-voice` · `live-api-multimodal` (website / widget sessions)  
**Status:** Implemented — Phase 1–4 (core)  
**Last updated:** 2026-07-20  
**Related:**
- [Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md](./Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md)
- [Gemini-3.1-Flash-Live-Migration-Plan.md](./Gemini-3.1-Flash-Live-Migration-Plan.md) (§ session management)
- [B9-Multimodal-Orchestration-and-Interaction-Model-Design.md](./B9-Multimodal-Orchestration-and-Interaction-Model-Design.md)
- Google: [Live API session management](https://ai.google.dev/gemini-api/docs/live-api/session-management) (`sessionResumption`, `contextWindowCompression`)

---

## 1. Summary

Website Live API sessions today **hard-terminate** after ~2 minutes of user silence (`NO_RESPONSE_TIMEOUT_MS`) and after a 10-minute hard cap. The widget then disables the composer (`!isConnected`), so the user cannot text to continue.

This design **splits conversation identity from live transport**:

| Concern | Survives idle? | Owner |
|---------|----------------|-------|
| Conversation (transcript, session id, agent context) | Yes | Redis `askable:ws:session:{sessionId}` + optional snapshot |
| Live transport (client WS + Gemini BidiGenerateContent WS) | No (intentionally torn down) | `voice-proxy.js` |

**Idle** closes Gemini (and optionally the client WS) **without** ending the conversation or generating a summary. The next user text or mic tap **reconnects** and resumes context via Gemini `sessionResumption` (preferred) or transcript replay (fallback).

Timeouts and idle policy are **per-agent**, stored in `AskbAgent.configuration.sessionPolicy` and loaded through `AgentConfig`.

---

## 2. Problem statement

### 2.1 Current behavior

| Timer | Location | Default | Effect |
|-------|----------|---------|--------|
| `NO_RESPONSE_TIMEOUT_MS` | `voice-proxy.js` | 120s | `terminateWebsiteSession('No user response…')` |
| After-agent silence | `startNoResponseAfterAgentTimeout` | 120s | Same terminate path |
| Max session | `MAX_SESSION_DURATION_MS` | 10 min | Hard terminate + summary |
| Redis session TTL | `session-storage.ts` | 1 hour | Session mint record may still exist after terminate |

On terminate, the proxy:

1. Emits `session_end` analytics  
2. Optionally triggers conversation summary  
3. Closes Gemini WS  
4. Sends `{ type: 'session_ended', reason }` and closes the client WS  

### 2.2 Client gap

| Surface | Behavior today |
|---------|----------------|
| `useAskableWsMulti.sendText` | Returns `false` if socket not `OPEN` |
| `AskableWsMultiComposer` | `disabled={!isConnected \|\| bootstrapping}` |
| Voice pane (`askable-ws-multi-audio-worklet`) | Shows ended state; no “tap to continue” resume |
| Text timeout reset | Client `type: 'text'` clears initial no-response timer but **does not** reset `noResponseAfterAgentTimer` |

### 2.3 User-visible failure

User chats → agent replies → user steps away → **~2 min later** session ends → user returns and types → **composer disabled / send fails** → must start a brand-new session (lost turn context unless UI kept local history).

---

## 3. Goals and non-goals

### 3.1 Goals

1. **Soft idle** — silence pauses Gemini cost; conversation remains resumable within a configured window.  
2. **Resume on activity** — next text send or mic tap reconnects automatically.  
3. **Context continuity** — prefer Gemini session resumption; fall back to transcript replay.  
4. **Agent-configurable policy** — timeouts and idle behavior live in agent config (dashboard-editable).  
5. **Parity** — text (`askable-ws-multi`) and voice (same widget voice pane / `askable-ws`) share the same state machine.  
6. **Hard end remains intentional** — max duration, explicit close, or `idleBehavior: 'end'` still terminate + summarize.

### 3.2 Non-goals

- Explicit Gemini **context caching** (`cachedContent`) for system prompts (separate cost initiative).  
- Changing telephony (Exotel/Twilio) idle semantics in v1 (may adopt later with different UX).  
- Client-direct Live API hooks (`useGeminiLiveNative`, `askable-native`) — out of scope; server-proxied path only.  
- Unlimited free Gemini sessions (hard end + resume window still apply).

---

## 4. Design principles

1. **Conversation ≠ transport** — Redis session + transcript snapshot outlive Gemini WS.  
2. **Idle ≠ ended** — idle must not emit `session_end` / summary; ended does.  
3. **Resume is user-driven** — do not auto-reconnect Gemini in the background while the tab is idle (cost + quota).  
4. **Config over constants** — replace hardcoded `120000` / `10 * 60 * 1000` with `sessionPolicy` from agent config, with safe clamps and defaults.  
5. **Fail soft** — if resumption handle is expired, replay recent turns; if replay fails, start a fresh Gemini session with a “user is back” nudge and keep local UI transcript.

---

## 5. State model

```
                 mint + WS open
                      │
                      ▼
                 ┌─────────┐
         ┌──────►│ active  │◄────────── resume success
         │       └────┬────┘
         │            │ idleTimeoutMs (no user input)
         │            ▼
         │       ┌─────────┐
         │       │  idle   │  Gemini closed; Redis status=idle
         │       └────┬────┘
         │            │ user text / mic  → reconnect + resume
         │            │ hardEndTimeoutMs from session start
         │            │ OR resumeWindowMs exceeded
         │            │ OR idleBehavior=end on idle fire
         │            ▼
         │       ┌─────────┐
         └───────│  ended  │  summary + analytics; canResume=false
                 └─────────┘
```

| State | Gemini WS | Client WS | Composer / mic | Summary |
|-------|-----------|-----------|----------------|---------|
| `active` | open | open | enabled | no |
| `idle` | closed | closed (or optional keepalive — see §7.4) | **enabled** (resume on send) | no |
| `ended` | closed | closed | disabled / “Start new” | yes (if transcript) |

---

## 6. Agent config: `sessionPolicy`

### 6.1 Why agent config

Timeouts are product/UX policy per agent (support vs sales vs playground), not environment constants. Operators must tune without redeploy. Existing pattern: `widgetUi`, `voiceParameters`, `handoffConfig` on `AskbAgent.configuration`.

### 6.2 Schema

Stored under `AskbAgent.configuration.sessionPolicy` (JSON). Parsed into `AgentConfig.sessionPolicy`.

```ts
/** Idle / resume / hard-end policy for website Live API sessions. */
export type SessionIdleBehavior = 'pause' | 'end';

export interface AgentSessionPolicy {
  /**
   * After this much user silence (post-agent turn or from session ready),
   * enter idle (pause) or hard-end depending on idleBehavior.
   * Default: 300_000 (5 min). Clamped [60_000, 1_800_000].
   */
  idleTimeoutMs?: number;

  /**
   * Absolute max wall-clock duration of a conversation (active + idle).
   * Default: 1_800_000 (30 min). Clamped [300_000, 7_200_000].
   */
  hardEndTimeoutMs?: number;

  /**
   * How long an idle conversation may be resumed (Redis snapshot TTL).
   * Default: 3_600_000 (1 h). Clamped [300_000, 86_400_000].
   * Should be ≤ Redis key TTL for the session record.
   */
  resumeWindowMs?: number;

  /**
   * `pause` (default) — soft idle, resumable.
   * `end` — legacy behavior: terminate + summarize on idle timeout.
   */
  idleBehavior?: SessionIdleBehavior;

  /**
   * When true, enable Gemini sessionResumption in Live setup and persist handles.
   * Default: true for multimodal + voice website sessions once Phase 2 ships.
   */
  enableSessionResumption?: boolean;

  /**
   * When true, enable contextWindowCompression on Live setup (long sessions).
   * Default: true when enableSessionResumption is true.
   */
  enableContextWindowCompression?: boolean;

  /**
   * Max recent turns (user+assistant pairs) to replay if resumption handle missing/expired.
   * Default: 12. Clamped [0, 40].
   */
  resumeReplayMaxTurns?: number;
}
```

### 6.3 Defaults and clamps

| Field | Default | Min | Max |
|-------|---------|-----|-----|
| `idleTimeoutMs` | 300000 (5 min) | 60000 | 1800000 |
| `hardEndTimeoutMs` | 1800000 (30 min) | 300000 | 7200000 |
| `resumeWindowMs` | 3600000 (1 h) | 300000 | 86400000 |
| `idleBehavior` | `pause` | — | — |
| `enableSessionResumption` | `true` | — | — |
| `enableContextWindowCompression` | `true` | — | — |
| `resumeReplayMaxTurns` | 12 | 0 | 40 |

**Invariant:** `idleTimeoutMs` ≤ `hardEndTimeoutMs`. If violated at parse time, clamp `idleTimeoutMs` down and log a warning.

**Playground override (optional):** playground mint body may pass `playground.sessionPolicy` for shorter timeouts during operator testing; merge as override on top of agent config for that session only (same pattern as other playground fields).

### 6.4 `AgentConfig` integration

```ts
// apps/askable/src/lib/db/agentConfig.ts
export interface AgentConfig {
  // ...existing fields...
  /** Website Live API idle / resume / hard-end policy. */
  sessionPolicy?: AgentSessionPolicy;
}
```

Parse in `getAgentConfigBySiteId`:

1. Read `configuration.sessionPolicy` object.  
2. Apply defaults + clamps via `normalizeSessionPolicy(raw)`.  
3. Attach to returned `AgentConfig`.

Session mint (`/api/voice/proxy`, `/api/playground/ws-session`, dashboard BFF) copies **normalized** policy onto `SessionInfo`:

```ts
// SessionInfo extension
sessionPolicy: AgentSessionPolicy; // fully normalized
```

`voice-proxy.js` reads **only** from `session.sessionPolicy` (no live DB lookup mid-session).

### 6.5 Dashboard / CMS authoring

| Surface | Behavior |
|---------|----------|
| Agent settings (dashboard) | Form section **Session idle & resume** with the fields above |
| Defaults shown | Product defaults from §6.3 |
| Validation | Client + server clamps; show helper text (“Idle must be ≤ hard end”) |
| CMS | Optional mirror in agent builder CMS if that path edits `configuration` JSON |

---

## 7. Protocol

### 7.1 Server → client

```ts
/** Soft idle — conversation may resume. */
{ type: 'session_idle'; reason: string; canResume: true; resumeUntilMs?: number }

/** Hard end — do not auto-resume; mint a new session. */
{ type: 'session_ended'; reason: string; canResume: false }

/** Resume completed; client may send the pending user message. */
{ type: 'session_resumed'; method: 'resumption_handle' | 'transcript_replay' | 'fresh' }
```

Keep existing `session_ended` for hard end; clients that ignore `canResume` still treat it as end.

### 7.2 Client → server

```ts
/** Optional explicit resume before first post-idle message (voice may send this on mic tap). */
{ type: 'resume_session' }

/** Existing — text send; if socket was reconnected to idle session, server resumes then forwards. */
{ type: 'text'; text: string; turnId?: string }
```

### 7.3 Analytics

| Event | When |
|-------|------|
| `session_idle` | Soft idle entered |
| `session_resumed` | Resume succeeded (`method` dimension) |
| `session_end` | Hard end only (`resolutionStatus`: `idle_expired` \| `max_duration` \| `completed` \| …) |

Do **not** emit `session_end` on soft idle.

### 7.4 Client WS on idle

**Recommended v1:** close client WS on idle (symmetric with Gemini). Widget keeps local transcript; on send, remint is **not** required — reconnect to the **same** `wsUrl` / `sessionId` while Redis status is `idle` and within `resumeWindowMs`.

**Alternative (defer):** keep client WS open with app-level pings; still close Gemini. Slightly better latency on resume; more proxy complexity. Not required for Phase 1–2.

---

## 8. Server design (`voice-proxy.js`)

### 8.1 Soft idle (`enterIdleState`)

Replace idle paths that call `terminateWebsiteSession('No user response…')` when `sessionPolicy.idleBehavior === 'pause'`:

```
enterIdleState(reason):
  clearAllWebsiteTimers()
  closeGeminiOnly()
  persistConversationSnapshot(sessionId, {
    status: 'idle',
    idleReason: reason,
    idleAt: Date.now(),
    resumeUntil: Date.now() + sessionPolicy.resumeWindowMs,
    transcript: conversationTranscript,
    attachmentMetadata,
    resumptionHandle,          // if any
    resumptionUpdatedAt,
  })
  refresh Redis TTL to cover resumeUntil
  send { type: 'session_idle', canResume: true, resumeUntilMs }
  close client WS (v1)
  // do NOT: summary, session_end analytics, delete session
```

When `idleBehavior === 'end'`: keep today’s `terminateWebsiteSession` path (legacy).

### 8.2 Timers from policy

| Timer | Source | Action |
|-------|--------|--------|
| Initial no user input | `idleTimeoutMs` | idle or end |
| After agent turn silence | `idleTimeoutMs` | idle or end |
| Hard end from connection start | `hardEndTimeoutMs` | always hard end |
| Resume expiry | `resumeUntil` while idle | hard end (async sweeper optional; enforce on reconnect) |

### 8.3 Text also resets after-agent idle timer

On client `type: 'text'`, call the same reset used for voice transcription (`resetNoResponseAfterAgentTimeout`), not only clear `noResponseFromUserTimer`.

### 8.4 Snapshot storage

Prefer extending the existing Redis session JSON (or a sibling key):

```
askable:ws:session:{sessionId}          // SessionInfo + sessionPolicy + status
askable:ws:session:{sessionId}:snapshot // optional large transcript blob
```

Keep snapshot size bounded (e.g. last N turns + metadata). Full history for summary remains available once hard-ended if already persisted elsewhere.

### 8.5 Resume on reconnect (`handleClientConnection`)

When a client connects with an existing `sessionId`:

```
session = getSession(sessionId)
if !session → 4401 / close
if session.status === 'ended' → reject with session_ended
if session.status === 'idle':
  if now > resumeUntil → hard-end leftover, reject
  open Gemini WS with setup:
    if enableSessionResumption && handle fresh:
      sessionResumption: { handle }
    else:
      normal setup + replay last resumeReplayMaxTurns as clientContent
    if enableContextWindowCompression:
      contextWindowCompression: { slidingWindow: {} }
  mark status=active
  send session_resumed
  then process any queued first message (text / resume_session)
if session.status === 'active' and prior socket gone:
  treat as reconnect of interrupted active (same resume path without idle mark)
```

### 8.6 Greeting nudge after resume

After setupComplete on resume, send a short realtime nudge (profile-aware), e.g.:

> The user is continuing a paused conversation. Continue naturally from prior context; do not re-introduce yourself unless asked.

Do not wipe UI transcript on the client.

---

## 9. Client design

### 9.1 `useAskableWsMulti`

1. Track `sessionLifecycle: 'active' | 'idle' | 'ended'`.  
2. On `session_idle` → set idle; **keep messages**; do not clear `sessionId` / `wsUrl`.  
3. `sendTextOrResume(text)`:
   - if `OPEN` → send as today  
   - if idle/closed and `canResume` → open WebSocket to same URL → wait for `session_resumed` or `open` → send text  
   - if ended → surface error / trigger parent `startSession`  
4. Expose `resumeSession()` for voice mic tap.  
5. Composer: disable only when `ended || bootstrapping || isStreaming` — **not** merely `!isConnected` while idle.

### 9.2 `askable-ws-multi` UI

| State | Status line | Composer |
|-------|-------------|----------|
| active | Listening / streaming… | enabled |
| idle | “Paused — send a message to continue” | enabled |
| ended | reason / “Session ended” | disabled + optional “Start new chat” |

Preserve transcript across idle/resume. Only `resetConversation` on explicit new session.

### 9.3 Voice pane (Phase 3)

Mirror text:

- On idle: “Tap mic to continue”.  
- Mic tap → `resumeSession()` → then start recording (same pattern as legacy `askable-ws` mic reconnect).  
- On ended: “Start new” mints a fresh session.

### 9.4 Legacy `askable-ws`

Phase 3 includes the same idle/resume framing for voice-only embeds so behavior is consistent across widgets that share `voice-proxy`.

---

## 10. Gemini Live API features

### 10.1 Session resumption (Phase 2)

In Live setup (flash-live-3_1 voice + multimodal builders):

```ts
sessionResumption: {} // first connect — request handles
// on resume:
sessionResumption: { handle: storedHandle }
```

Persist `SessionResumptionUpdate` handles on the session snapshot. Handles are time-bounded (Google: on the order of hours after last activity) — align `resumeWindowMs` accordingly.

### 10.2 Context window compression (Phase 2)

```ts
contextWindowCompression: {
  slidingWindow: {},
  // optional triggerTokens from policy later
}
```

Required for long active sessions and for resume windows that exceed short Live limits without compression.

### 10.3 Transcript replay fallback

If handle missing/expired:

1. Setup with full system instruction (same as mint).  
2. Send prior turns as `clientContent` turns (token-budgeted via `resumeReplayMaxTurns`).  
3. Then accept new user input.

---

## 11. Build plan

Phase 1 (soft idle + reconnect-on-send + agent config wiring for timers) is the foundation. **This document’s implementation commitment is Phases 2–4** as requested; Phase 1 is included as a prerequisite checklist.

### Phase 1 — Soft idle + reconnect-on-send + `sessionPolicy` (prerequisite)

| ID | Task | Primary files |
|----|------|---------------|
| P1-T01 | Add `AgentSessionPolicy` + `normalizeSessionPolicy` + `AgentConfig.sessionPolicy` parse | `agentConfig.ts` |
| P1-T02 | Copy policy onto `SessionInfo` at mint | `voice/proxy`, `playground/ws-session`, dashboard BFF |
| P1-T03 | `enterIdleState` vs `terminateWebsiteSession`; policy-driven timers | `voice-proxy.js` |
| P1-T04 | Persist transcript snapshot + `status` on idle | `session-storage.ts`, voice-proxy |
| P1-T05 | Text resets after-agent idle timer | `voice-proxy.js` |
| P1-T06 | Protocol: `session_idle` / `canResume` on `session_ended` | voice-proxy + client parsers |
| P1-T07 | `sendTextOrResume` + keep composer enabled when idle | `useAskableWsMulti`, `askable-ws-multi.tsx` |
| P1-T08 | Unit tests: normalize policy, idle vs end, client resume send | `__tests__/unit/...` |

**Exit criteria:** After idle, user can type; new Gemini session starts; local transcript preserved; soft idle does not summarize.

---

### Phase 2 — Gemini session resumption + compression + resume handler quality

**Goal:** True continuity across idle with minimal replay cost; durable resume path in the proxy.

| ID | Task | Detail | Primary files |
|----|------|--------|---------------|
| P2-T01 | Add `sessionResumption` to Live setup builders | Voice 3.1 + multimodal 3.1 setup; honor `enableSessionResumption` | `live-api-voice/flash-live-3_1/*`, `live-api-multimodal/flash-live-3_1/ws-setup.ts` |
| P2-T02 | Capture `SessionResumptionUpdate` | Persist handle + timestamp on Redis snapshot | `voice-proxy.js`, session-storage |
| P2-T03 | Resume connect path | On idle reconnect: pass `sessionResumption.handle` when fresh | `voice-proxy.js` |
| P2-T04 | Transcript replay fallback | Implement token-budgeted `clientContent` replay when handle missing/expired | `voice-proxy.js` + small helper module |
| P2-T05 | `contextWindowCompression` in setup | Honor `enableContextWindowCompression` | setup builders |
| P2-T06 | Emit `session_resumed` with `method` | `resumption_handle` \| `transcript_replay` \| `fresh` | voice-proxy + client |
| P2-T07 | Resume nudge after setupComplete | Profile-aware greeting; no full re-intro | greeting helpers |
| P2-T08 | Analytics | `session_idle`, `session_resumed`, hard-end only `session_end` | analytics helper in proxy |
| P2-T09 | Unit + integration tests | Handle persistence, expiry → replay, compression present in setup JSON | vitest |
| P2-T10 | Staging runbook | Idle 5+ min, resume, verify method; expire handle and verify replay | `runbooks/` |

**Exit criteria:** Warm resume uses resumption handle when available; cold resume uses replay; metrics show method mix; no summary on soft idle.

**Explicitly deferred in Phase 2:** Dashboard UI for editing policy (Phase 4); voice mic UX polish (Phase 3).

---

### Phase 3 — Voice mode parity + legacy widget

**Goal:** Mic-driven resume matches text; voice-only embeds behave consistently.

| ID | Task | Detail | Primary files |
|----|------|--------|---------------|
| P3-T01 | Voice pane idle UX | Status: “Tap mic to continue”; keep session ids | `askable-ws-multi-voice-pane.tsx`, audio worklet |
| P3-T02 | Mic → `resumeSession` then record | Same reconnect URL; wait for `session_resumed` | `askable-ws-multi-audio-worklet.tsx` |
| P3-T03 | Handle `session_idle` in voice worklet | Stop mic/playback cleanly; do not wipe transcript UI | audio worklet |
| P3-T04 | Legacy `askable-ws` parity | Idle message + mic reconnect; reuse proxy protocol | `askable-ws.tsx` / audio-worklet variants |
| P3-T05 | Mode switch (text ↔ voice) while idle | Resume into the **requested** mode’s transport without double-mint when possible | `askable-ws-multi.tsx` |
| P3-T06 | Tests | Voice idle → mic → resumed; mode switch idle | unit + optional Playwright |
| P3-T07 | Docs | Update `ASKABLE-WS-MULTI-README.md` idle/resume section | widget README |

**Exit criteria:** Text and voice can both resume after soft idle; legacy voice widget does not hard-fail after silence when `idleBehavior: pause`.

---

### Phase 4 — Agent config authoring UX + operable defaults

**Goal:** Operators set timeouts in the dashboard; playground can override; production defaults are documented.

| ID | Task | Detail | Primary files |
|----|------|--------|---------------|
| P4-T01 | Dashboard agent settings UI | Section **Session idle & resume** bound to `configuration.sessionPolicy` | dashboard agent config forms |
| P4-T02 | Server validation on agent save | Reuse `normalizeSessionPolicy`; reject absurd values | Askable admin agent API |
| P4-T03 | Playground override | Optional shorter timeouts in playground mint (`playground.sessionPolicy`) | `playground/ws-session`, dashboard playground |
| P4-T04 | CMS / defaults documentation | Document defaults in Live-API multimodal README + this doc | docs |
| P4-T05 | Per-agent presets (optional) | e.g. “Support long idle (10m)” / “Sales short idle (3m)” buttons that fill policy | dashboard UI |
| P4-T06 | Observability dashboard notes | Document `session_idle` / `session_resumed` event fields for ops | runbook |
| P4-T07 | E2E | Operator changes idle to 60s → idle fires → resume via text | dashboard e2e or staging checklist |
| P4-T08 | Migration note | Existing agents without `sessionPolicy` get defaults (no backfill required) | this doc + release notes |

**Exit criteria:** Changing `sessionPolicy` in agent config changes idle timing on next minted session without code deploy; playground can use aggressive timeouts for QA.

---

## 12. Sequence diagrams

### 12.1 Soft idle → text resume

```mermaid
sequenceDiagram
  participant User
  participant Widget
  participant Proxy as voice-proxy
  participant Redis
  participant Gemini

  User->>Widget: (silence ≥ idleTimeoutMs)
  Proxy->>Gemini: close
  Proxy->>Redis: status=idle + snapshot + handle
  Proxy->>Widget: session_idle canResume=true
  Widget->>User: Paused — send a message to continue

  User->>Widget: types "I'm back"
  Widget->>Proxy: WS reconnect (same sessionId)
  Proxy->>Redis: load idle snapshot
  Proxy->>Gemini: Live setup + sessionResumption.handle
  Gemini-->>Proxy: setupComplete (+ resumption OK)
  Proxy->>Widget: session_resumed method=resumption_handle
  Widget->>Proxy: type=text "I'm back"
  Proxy->>Gemini: realtimeInput.text
  Gemini->>Proxy: model turn
  Proxy->>Widget: text_delta / text
```

### 12.2 Idle with `idleBehavior: end` (legacy)

```mermaid
sequenceDiagram
  participant Proxy
  participant Widget
  Note over Proxy: idleTimeout fires, idleBehavior=end
  Proxy->>Proxy: terminateWebsiteSession
  Proxy->>Widget: session_ended canResume=false
  Note over Widget: Composer disabled; Start new mints fresh session
```

---

## 13. Testing strategy

| Layer | Cases |
|-------|-------|
| Unit | `normalizeSessionPolicy` clamps; idle vs end branch; text resets after-agent timer; client `sendTextOrResume` queueing |
| Unit (setup) | Setup JSON includes `sessionResumption` / `contextWindowCompression` when enabled |
| Integration | Mint → chat → idle → reconnect → resume method; expired handle → replay |
| E2E / staging | Dashboard policy 60s idle; text resume; voice mic resume; hard end at `hardEndTimeoutMs` |
| Regression | `idleBehavior: end` matches pre-change terminate; telephony unchanged |

---

## 14. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Resumption handle rejected by Gemini | Fall back to transcript replay then fresh; surface `method` in analytics |
| Large transcripts blow Redis / setup | Cap replay turns; optional snapshot key; compression |
| Users leave tabs open forever | `hardEndTimeoutMs` + `resumeWindowMs`; no background Gemini while idle |
| Double summary | Never summarize on soft idle; gate summary on hard end only |
| Stale `active` after crash | On reconnect, if Gemini dead, re-enter resume path |
| Policy too short in prod | Defaults 5m/30m; dashboard validation + presets |

---

## 15. Rollout

1. **Ship Phase 1** behind default `idleBehavior: pause` and new defaults (5m idle). Monitor idle → resume rates.  
2. **Ship Phase 2** with `enableSessionResumption: true` by default; watch `method` breakdown.  
3. **Ship Phase 3** voice UX.  
4. **Ship Phase 4** dashboard editing; announce operator-facing defaults.

Rollback: set agent (or global feature flag) `sessionPolicy.idleBehavior = 'end'` to restore legacy terminate-on-silence without code rollback. Disable resumption via `enableSessionResumption: false` (replay/fresh only).

---

## 16. Open questions

1. Should idle keep the **client** WS open for lower resume latency, or is reconnect-on-send enough for v1? (**Decision lean:** reconnect-on-send.)  
2. Should hard end after `resumeWindowMs` while idle run a Redis sweeper, or only enforce on next connect? (**Decision lean:** enforce on connect + optional daily sweeper.)  
3. Cross-device resume (same fingerprint, new browser)? Out of scope unless Mem/session linking is required later.

---

## 17. Appendix — file touch map

| Area | Files |
|------|-------|
| Config | `apps/askable/src/lib/db/agentConfig.ts` |
| Session types / storage | `apps/askable/src/lib/websocket/protocols/types.ts`, `session-storage.ts` |
| Mint | `apps/askable/src/app/api/voice/proxy/route.ts`, `.../playground/ws-session/route.ts`, dashboard BFF |
| Proxy | `apps/askable/src/lib/websocket/voice-proxy.js` |
| Live setup | `live-api-voice/flash-live-3_1/*`, `live-api-multimodal/flash-live-3_1/ws-setup.ts` |
| Client | `packages/lib/src/hooks/useAskableWsMulti.ts`, `apps/askable/src/widget/askable-ws-multi*.tsx` |
| Dashboard | Agent configuration form + playground overrides |
| Docs | This file; `ASKABLE-WS-MULTI-README.md`; staging runbook |

---

## 18. Implementation checklist (Phases 2–4)

Use this as the working backlog after Phase 1 lands:

- [x] **P1** — Soft idle + `sessionPolicy` on agent config + mint + reconnect-on-send
- [x] **P2-T01…T10** — Resumption + compression + resume quality (core path in voice-proxy + setup builders)
- [x] **P3-T01…T07** — Voice pane idle UX + mic reconnect (legacy askable-ws parity partial; multi voice done)
- [x] **P4-T01…T08** — Agent config normalize on dashboard save + playground `sessionPolicy` override (full settings form UI optional follow-up)

### How to configure (operator)

Set on `AskbAgent.configuration.sessionPolicy` (or playground mint `playground.sessionPolicy`):

```json
{
  "idleTimeoutMs": 300000,
  "hardEndTimeoutMs": 1800000,
  "resumeWindowMs": 3600000,
  "idleBehavior": "pause",
  "enableSessionResumption": true,
  "enableContextWindowCompression": true,
  "resumeReplayMaxTurns": 12
}
```

Legacy terminate-on-silence: `"idleBehavior": "end"`.
