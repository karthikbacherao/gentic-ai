# Design: AS-AVATAR-1 — Askable Avatars (Protoface Integration)

**Version:** v0.future (candidate; pull into a concrete release when scheduled)  
**Feature ID:** AS-AVATAR-1  
**Feature tracker:** [`../feature-as-avatar-protoface.md`](../feature-as-avatar-protoface.md)  
**Last updated:** 2026-07-29  
**Status:** <span style="color:#e67700">**Phase 1 largely complete**</span> — Phases 2–3 not started  

**External references:**

- [Create a custom avatar](https://docs.protoface.com/api-reference/avatars/create-a-custom-avatar-from-an-image)
- [Create a session](https://docs.protoface.com/api-reference/sessions/create-a-session)
- [More integrations](https://docs.protoface.com/guides/more-integrations)
- [Pipecat sessions](https://docs.protoface.com) (relay used in Phase 1)

---

## 1. Feature summary

**Askable Avatars** add a visual, lip-synced talking head to Askable voice agents using **Protoface**.

| Layer | Owner | Responsibility |
|-------|--------|----------------|
| Voice AI | Askable | Mic capture, WebSocket voice proxy, Gemini Live, tools, transcripts, handoff |
| Avatar render | Protoface | Avatar identity (`av_…`), lipsync, JPEG/video frames over media WebSocket |
| Bridge | Askable (client + thin API) | Mint Protoface session server-side; resample Askable PCM → Protoface; paint video on canvas |

**Product intent**

- Voice-only remains the **default** for all existing agents and the public widget.
- Avatar is an **opt-in** mode for agents that have a linked Protoface avatar id (Phase 2).
- Phase 1 is a **dev preview** only (`/dev/avatar/[agentId]`), not a customer-facing widget mode.

**Non-goals (this feature)**

- Replacing Gemini Live or Askable’s voice pipeline with Protoface.
- Shipping LiveKit as the required browser transport for Askable (optional later).
- Multi-avatar A/B or marketplace UX in Phase 1–2.
- Phone / telephony avatar video (website / playground first).

---

## 2. Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Avatar vendor | **Protoface** | Real-time avatar API + custom photo avatars + published integration program |
| Askable widget change model | **Hooks, not a built-in “avatar mode”** | `askable-ws` stays voice-first; parents opt in via callbacks |
| Default product behavior | **Voice-only unless configured** | No surprise cost/latency; existing embeds unchanged |
| Phase 1 route | `/dev/avatar/[agentId]` | `[id]` = Askable agent id; avatar from `PROTOFACE_DEFAULT_AVATAR_ID` |
| Phase 1 avatar binding | Shared env default | Defer per-agent avatar id until Phase 2 config |
| Media transport | **Pipecat WebSocket relay** (`POST /v1/pipecat/sessions`, `relay_mode: "websocket"`) | See §3 |
| API key handling | Server-only (`PROTOFACE_API_KEY`) | Never expose key to the browser |
| Audio ownership in avatar UI | Protoface (or relay) plays / lipsyncs; widget `playAgentAudio={false}` | Avoid double audio |
| Custom avatar creation (Phase 1 helper) | CLI `npm run avatar:create` | Operators upload photo → poll until `ready` → copy `av_…` into env |
| Phase 3 distribution | Official Askable entry on Protoface “More integrations” | Starter repo + guide mirroring Vapi / OpenAI Realtime / etc. |

---

## 3. WebSocket / transport limitations and chosen option

### 3.1 Options evaluated

| Option | Protoface surface | Browser needs | Status (verified 2026-07) | Notes |
|--------|-------------------|---------------|---------------------------|-------|
| **A. Native WebSocket transport on `/v1/sessions`** | `transport.type: "websocket"` | Direct media WS from session create | **Not live** | Docs list the shape; live API returns `400` / `transport.unsupported` |
| **B. LiveKit transport** | `transport.type: "livekit"` (+ LiveKit Agents plugin / Node SDK) | LiveKit client + room tokens | Live | Heavier dependency; great for LiveKit-native stacks; not required for Askable’s existing WS widget |
| **C. Pipecat WebSocket relay** | `POST /v1/pipecat/sessions` with `relay_mode: "websocket"` | Binary media protocol over `mediaUrl` + `mediaToken` | **Live (`201`)** | Audio in → JPEG (and optional audio) out; fits browser canvas + existing PCM hooks |
| **D. Offline / batch video** | `POST` video generation APIs | N/A for real-time talk | Live | Wrong product shape for interactive agents |

### 3.2 Chosen option: **C — Pipecat WebSocket relay**

**Why**

1. Documented “native websocket” on `POST /v1/sessions` is **not available** yet (probed with a real API key).
2. Askable already speaks **PCM over WebSocket**; a thin binary relay avoids introducing LiveKit into the Phase 1 demo and widget path.
3. Relay credentials stay short-lived; API key stays on the server (`/api/dev/avatar/session`).

**Protocol sketch (Phase 1)**

```text
Browser mic ──► AskableWS ──► voice-proxy / Gemini Live
                                  │
                                  ▼ agent PCM (typically 24 kHz)
                           onAgentAudioChunk
                                  │
                                  ▼ resample → 16 kHz PCM16
                         ProtofaceBrowserRelay ──WSS──► Protoface media
                                  │
                                  ▼ JPEG frames
                              <canvas>
```

Control signals:

| Askable event | Protoface relay action |
|---------------|------------------------|
| Agent audio chunk | Encode `Audio` media record |
| `agent_audio_end` | `Flush` |
| `interrupted` / barge-in | `Interrupt` |

**Known limitations of the chosen path**

| Limitation | Impact | Mitigation / follow-up |
|------------|--------|------------------------|
| Extra hop vs hypothetical native `/v1/sessions` websocket | Slight latency; two WS (Askable + Protoface) | Revisit Option A when Protoface enables it; keep relay abstraction |
| Custom binary framing | Must maintain encode/decode + resample | `media-protocol.ts` + unit tests |
| Dev demo gate | Not on by default in production | `NODE_ENV !== 'production'` or `ENABLE_PROTOFACE_DEV_DEMO` |
| Strict Mode double-mount | Can open-then-close Askable WS if mic auto-start is eager | Deferred mic start in `AvatarDemoClient` (cancel on cleanup) |
| Playground session auth | Anonymous headless runs may 404 `ws-session` for some site ids | Phase 2: mint avatar sessions via widget-session / agent-scoped APIs |
| Avatar audio lags proxy turn timing | Server barge-in guard starts at Gemini `turnComplete`, so the avatar's own tail audio / room noise can open a new user turn | Demo requests conservative server VAD tuning (`medium` sensitivity, `pauseCommitMs` 1100, low `interruptionSensitivity`); Phase 2 should make the guard latency-aware |
| No per-agent avatar in Phase 1 | All demos share `PROTOFACE_DEFAULT_AVATAR_ID` | Phase 2 agent config |

**Abstraction rule:** keep Protoface session minting and media send behind `lib/protoface/*` so a future native websocket or LiveKit path can replace the relay without rewriting Askable voice.

---

## 4. Design

### 4.1 Architecture (Phase 1 — implemented)

```text
┌─────────────────────────────────────────────────────────────┐
│  /dev/avatar/[agentId]  (AvatarDemoClient)                  │
│    • Start → POST /api/dev/avatar/session                   │
│    • Connect ProtofaceBrowserRelay → canvas                 │
│    • POST /api/playground/ws-session → AskableWSWidget      │
│    • Bridge: onAgentAudio* → relay; playAgentAudio=false    │
└─────────────────────────────────────────────────────────────┘
          │                                    │
          ▼                                    ▼
   Protoface API                         Askable WS server
   /v1/pipecat/sessions                  voice-proxy + Gemini
   /v1/sessions/{id}/end                 agent_audio_end signal
```

**Key modules**

| Path | Role |
|------|------|
| `apps/askable/src/lib/protoface/media-protocol.ts` | Binary record encode/decode, PCM16 resample |
| `apps/askable/src/lib/protoface/browser-relay.ts` | Browser WSS client, canvas draw, optional audio out |
| `apps/askable/src/app/api/dev/avatar/session/route.ts` | Mint / end Protoface relay sessions |
| `apps/askable/src/app/dev/avatar/[id]/*` | Dev preview page + client |
| `apps/askable/src/cms/askable-avatar-demo.ts` | Demo copy |
| `apps/askable/src/widget/askable-ws.tsx` | Optional audio/interrupt hooks |
| `apps/askable/src/lib/websocket/voice-proxy.js` | Emits `agent_audio_end` |
| `apps/askable/scripts/create-protoface-avatar.ts` | Photo → `av_…` helper |

### 4.2 `askable-ws` contract (no automatic avatar mode)

Avatar is **not** auto-enabled inside the widget. Voice-only call sites omit the new props.

| Prop | Default | Meaning |
|------|---------|---------|
| `onAgentAudioChunk?(base64, sampleRate)` | unset | Tap Gemini PCM before/without local play |
| `onAgentAudioEnd?()` | unset | Turn audio finished |
| `onAgentInterrupt?()` | unset | Barge-in / stop avatar speech |
| `playAgentAudio` | `true` | Set `false` when Protoface (or another renderer) owns output |

**Voice-only**

```tsx
<AskableWSWidgetComponent language="en" wsUrl={wsUrl} sessionId={sessionId} />
```

**Avatar (explicit parent wiring)**

```tsx
<AskableWSWidgetComponent
  language="en"
  wsUrl={wsUrl}
  sessionId={sessionId}
  playAgentAudio={false}
  onAgentAudioChunk={(audio, rate) => relay.sendAskableAudio(audio, rate)}
  onAgentAudioEnd={() => relay.flush()}
  onAgentInterrupt={() => relay.interrupt()}
/>
```

### 4.3 Phase 2 target config model (proposed)

Store on `AskbAgent.configuration` (backward compatible; exact field names locked in Phase 2 implementation):

```ts
avatar?: {
  enabled: boolean;
  provider: 'protoface';
  /** Protoface avatar id, e.g. av_… */
  avatarId?: string;
  /** Optional display / UX */
  layout?: 'fullscreen' | 'panel';
};
```

Resolution rules:

1. `avatar.enabled !== true` → voice-only (widget unchanged).
2. `enabled` + missing/invalid `avatarId` → fail closed (voice-only or clear operator error).
3. Widget / playground session APIs return enough data for the client to mint a Protoface session **server-side** (never return `PROTOFACE_API_KEY`).

Dashboard: toggle + avatar picker / “create from photo” flow; persist via existing agent create/update APIs.

### 4.4 Phase 3 integration packaging

Align with Protoface’s [More integrations](https://docs.protoface.com/guides/more-integrations) pattern:

- Public starter (or documented Askable app path) with env template.
- Short guide: keys, create avatar, link agent, run demo.
- Optional upstream PR / listing request so **Askable** appears next to Vapi, OpenAI Realtime, Pipecat, etc.

---

## 5. Phased plans

### Phase 1 — Dev preview of Askable Avatar

**Goal:** Prove end-to-end lipsync with a real Askable agent and a Protoface avatar, without productizing config.

| Work item | Owner area | Status | Notes |
|-----------|------------|--------|-------|
| Probe Protoface transports; pick Pipecat WS relay | Eng | Done | Native `/v1/sessions` websocket unsupported |
| Media protocol + browser relay | `lib/protoface` | Done | Encode/decode, resample 24→16 kHz |
| Dev session API (mint/end) | `/api/dev/avatar/session` | Done | Key server-side; default avatar from env |
| Dev page `/dev/avatar/[agentId]` | App router | Done | Agent id in URL; shared avatar id |
| Extend `askable-ws` audio hooks | Widget | Done | Opt-in; default voice-only |
| Emit `agent_audio_end` from voice-proxy | WS server | Done | Flush signal for lipsync |
| Avatar create CLI from photo | `scripts/create-protoface-avatar.ts` | Done | `npm run avatar:create` |
| Unit tests (protocol + session route) | Tests | Done | |
| Strict Mode–safe mic auto-start | Demo client | Done | Deferred start cancels on cleanup |
| Prod-hardening / customer widget mode | — | Out of scope | Phase 2 |

**Phase 1 exit criteria**

- [x] Talk to agent; avatar moves with agent speech on `/dev/avatar/[agentId]`.
- [x] Voice-only widget paths unchanged when hooks unused.
- [x] API key never sent to the browser.

---

### Phase 2 — Complete product feature

**Goal:** Operators can create avatars from photos, bind them to agents, and choose voice-only vs avatar via dashboard, DB/config, scripts, and docs.

| Work item | Owner area | Status | Notes |
|-----------|------------|--------|-------|
| Persist `avatar` (or equivalent) on agent configuration | API + DB/config | Not started | Prefer nested config; migration only if indexed query needed |
| Dashboard: enable avatar, show/link avatar id | Agent create/edit UI | Not started | |
| In-product “create avatar from photo” | API + UI | Not started | Wrap Protoface `POST /v1/avatars` + status poll; reuse CLI lessons |
| Server session mint for product (not only `/api/dev/...`) | API | Not started | Tenant-scoped; rate limits; max duration |
| Widget / playground: avatar layout when `avatar.enabled` | Widget | Not started | Still opt-in via config, not ambient auto |
| Link Askable agent ↔ Protoface `avatarId` | Config model | Not started | Validate `av_…` pattern |
| Update agent create/seed scripts | Scripts | Not started | Flags e.g. `--voice-only` (default) vs `--avatar-id av_…` |
| Docs: voice-only vs avatar agents | Docs / CMS | Not started | Operator runbooks + env vars |
| Billing / usage awareness | Product | Not started | Protoface billable seconds; surface in ops docs |
| Remove Phase 1 “shared default only” limitation | Config | Not started | Keep env default as fallback for demos |

**Phase 2 exit criteria**

- [ ] Create avatar from photo in dashboard (or documented API+UI path).
- [ ] Agent with `avatar.enabled` + `avatarId` opens avatar UX; without it stays voice-only.
- [ ] Scripts and docs document both modes clearly.
- [ ] No Protoface secrets in client bundles or widget JWTs.

---

### Phase 3 — List Askable on Protoface integrations

**Goal:** Make Askable a first-class Protoface integration on their public integrations page.

| Work item | Owner area | Status | Notes |
|-----------|------------|--------|-------|
| Public quickstart repo or Askable-maintained guide | Eng + DX | Not started | Mirror structure of other Protoface starters |
| Env template + minimal sample agent | DX | Not started | Voice + avatar happy path |
| Guide PR / listing request to Protoface | Partnerships / Eng | Not started | Target [More integrations](https://docs.protoface.com/guides/more-integrations) table |
| Keep sample aligned with Phase 2 APIs | Eng | Not started | Avoid documenting only `/dev/avatar` forever |
| Optional: LiveKit variant sample | Optional | Deferred | Only if customers demand LiveKit-native path |

**Phase 3 exit criteria**

- [ ] Runnable Askable + Protoface quickstart published.
- [ ] Askable listed (or listing requested with accepted package) on Protoface integrations.
- [ ] Guide matches production session/config APIs from Phase 2.

---

## 6. Environment & ops cheat sheet

| Variable | Phase | Required | Purpose |
|----------|-------|----------|---------|
| `PROTOFACE_API_KEY` | 1+ | Yes (server) | Protoface REST + session mint |
| `PROTOFACE_DEFAULT_AVATAR_ID` | 1 | Yes for demo | Shared `av_…` for `/dev/avatar/*` |
| `ENABLE_PROTOFACE_DEV_DEMO` | 1 | No | Force-enable demo routes outside non-production |
| Agent `configuration.avatar.*` | 2 | Per agent | Product enablement + avatar id |

---

## 7. Testing

| Layer | Phase 1 | Phase 2+ |
|-------|---------|----------|
| Unit | Media protocol encode/decode/resample; session route validation | Config persistence; avatar create API mocks |
| Manual / smoke | `/dev/avatar/[agentId]` talk + canvas non-black frames | Dashboard create/link; voice-only regression |
| Integration | Optional Playwright with fake mic | Widget avatar mode + session mint |

---

## 8. Open questions

| Question | Tentative answer | Decide by |
|----------|------------------|-----------|
| Prefer LiveKit later for production widget? | Keep relay first; add LiveKit only if needed for scale/quality | Phase 2 design freeze |
| Store Protoface avatar metadata in our DB vs id-only? | Id + enabled flag first; cache name/thumb later | Phase 2 |
| Who pays Protoface usage (Askable vs tenant BYO key)? | Phase 1: Askable env key; Phase 2: decide BYO vs platform key | Phase 2 |
| Native `/v1/sessions` websocket when it ships? | Swap behind `lib/protoface` session factory | When Protoface enables Option A |

---

## 9. Related code (Phase 1)

- Feature tracker: [`../feature-as-avatar-protoface.md`](../feature-as-avatar-protoface.md)
- Demo: `apps/askable/src/app/dev/avatar/[id]/`
- Protoface lib: `apps/askable/src/lib/protoface/`
- Widget hooks: `apps/askable/src/widget/askable-ws.tsx`
- CLI: `apps/askable/scripts/create-protoface-avatar.ts`
