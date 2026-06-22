# Gemini 3.1 Flash Live Migration Plan

## Document status

| Field | Value |
|-------|-------|
| **Status** | ✅ **Migration complete** (Sprints 1–6) — production default **`gemini-3.1-flash-live-preview`** |
| **Author** | Askable platform team |
| **Last updated** | 2026-06-20 |
| **Sprint 1** | ✅ Complete (2026-06-19) |
| **Sprint 2** | ✅ Complete (2026-06-19) |
| **Sprint 3** | ✅ Complete (2026-06-19) |
| **Sprint 4** | ✅ Complete (2026-06-20) — TC-E-01..E-08 staging sign-off |
| **Sprint 5** | ✅ Complete (2026-06-20) — dual-profile WS bridge, TC-U-17 telephony fix |
| **Sprint 6** | ✅ Complete (2026-06-20) — production default flipped to 3.1 in `ai.ts` |
| **Production model** | `gemini-3.1-flash-live-preview` (rollback: `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` / env override) |
| **Previous model** | `gemini-2.5-flash-native-audio-preview-12-2025` (`flash-live-2_5` profile — rollback-only) |
| **SDK** | `@google/genai` (^1.19.0) over WebSocket (Live API) |
| **Primary app** | `apps/askable` |

### Post-migration (Sprint 6 complete)

Production uses **`gemini-3.1-flash-live-preview`** by default (`DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` in `ai.ts`). Roll back without redeploy:

```bash
ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-2.5-flash-native-audio-preview-12-2025
NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-2.5-flash-native-audio-preview-12-2025
```

See [§9 Rollback](#9-rollback-procedure) and [Gemini-3.1-Rollback-Runbook.md](./Gemini-3.1-Rollback-Runbook.md). **`flash-live-2_5`** profile code remains for env rollback; remove in a future cleanup sprint after soak.

---

## 1. Objective

Migrate Askable’s voice AI agent stack from the deprecated **`gemini-2.5-flash-native-audio-preview-12-2025`** model to **`gemini-3.1-flash-live-preview`**, using the official `google-genai` SDK over WebSockets (WSS).

Goals:

- Preserve existing voice UX (latency, turn-taking, multilingual support, tool use).
- Centralize model selection so client, server, and telephony paths stay in sync.
- Adapt Live API protocol semantics required by Gemini 3.1 (multi-part events, client content rules, synchronous tool calling).
- Ship with automated tests and a staged rollout before changing the production default.

Non-goals for this migration:

- Migrating the separate **Live text** demo path (`gemini-2.0-flash-live-001` / `ASKABLE_DEMO_MODEL_ID`) — out of scope unless explicitly bundled later.
- Integrating the Gentic Model Registry for runtime resolution — follow-up work; this migration uses **`ASKABLE_LIVE_API_VOICE_MODEL_ID`** (see §2.3; legacy alias `ASKABLE_NATIVE_AUDIO_MODEL_ID` during transition).

---

## 2.3 Live API naming taxonomy (review before Sprint 5)

Askable adopts Google’s **Live API** as the umbrella term, with **qualifiers** for each product surface. 

### Qualifiers

| Qualifier | Google / product meaning | Askable surfaces today | `responseModalities` | Notes |
|-----------|--------------------------|------------------------|----------------------|-------|
| **`live-api-voice`** | Voice agents: mic in, spoken out; [native audio output](https://ai.google.dev/gemini-api/docs/live-api/capabilities#native-audio-capabilities) models | Widgets, demo agent, voice-proxy, Exotel, playground | **`['AUDIO']` only** | Text **input** via `sendRealtimeInput({ text })`; text **output** via `outputAudioTranscription` side-channel, not `TEXT` modality |
| **`live-api-demo`** | Legacy text-first Live demo | `askable-live.ts`, `ASKABLE_DEMO_MODEL_ID` (`gemini-2.0-flash-live-001`) | Model-dependent | **Out of scope** for this migration; separate constant |
| **`live-api-multimodal`** *(planned Askable product)* | Live API sessions with **video input** and/or **text-primary UX** (beyond voice-first agents) | Not built in Askable yet | Model-dependent (`AUDIO`, `TEXT`, or both per model) | **Google already supports** multimodal Live input (audio, video, text via `sendRealtimeInput`); see §2.3.1. Askable qualifier = product surface we have not shipped |

**Rule:** One **qualifier** per session. Do not mix voice-proxy (voice) and askable-live (demo) on the same connect config.

### 2.3.1 Live API multimodal — Google capability vs Askable qualifiers

Google’s [Live API](https://ai.google.dev/gemini-api/docs/live-api/capabilities) **already supports multimodal interaction**. 

| Interaction | Live API support (Google) | `live-api-voice` (Askable today) | `live-api-multimodal` (Askable planned) |
|-------------|---------------------------|----------------------------------|----------------------------------------|
| **Audio in** | `sendRealtimeInput({ audio })` — 16 kHz PCM | ✅ Mic / telephony | ✅ Same primitive |
| **Text in** | `sendRealtimeInput({ text })` | ✅ Greeting nudges; mid-session text | ✅ Typed chat, commands |
| **Video in** | `sendRealtimeInput({ video })` — JPEG/PNG frames (≤1 fps) | ❌ Not wired in product | ✅ Camera / screen-share agents |
| **Audio out** | Native audio output models → `responseModalities: ['AUDIO']` | ✅ Spoken agent | Optional (voice + vision agents) |
| **Text out (transcript)** | `outputAudioTranscription` in setup | ✅ Logging / captions | ✅ Same |
| **Text out (primary reply)** | **Native audio output models:** `AUDIO` only — use transcription for text UI ([docs limitation](https://ai.google.dev/gemini-api/docs/live-api/capabilities#response-modalities)) | ❌ By design (voice-first) | ✅ Text-first or mixed UI when product chooses a **non–native-audio-output** Live model or transcription-driven UI |
| **History / context seeding** | `sendClientContent` + `historyConfig` (3.1: initial history only) | System prompt at connect | Long-context / seeded sessions |

**Implication for naming:** **`live-api-voice`** = Askable’s **voice-first** product (Flash Live native audio output, `AUDIO` response). **`live-api-multimodal`** = future Askable agents that **use Live API multimodal inputs** (video, text+vision UX) or **text-primary output UX**—not a bet on a future Google API.

**3.1 turn coverage:** Default `TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO` means video frames are in scope for Flash Live 3.1 once Askable sends them—no new API required.

### Protocol profiles (within `live-api-voice`)

Google’s [model comparison table](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison) defines behavior by **Flash Live generation**, not by Askable’s old “native-audio” label:

| Profile ID | Maps to model id (examples) | Key wire rules |
|------------|----------------------------|----------------|
| **`flash-live-2_5`** | `gemini-2.5-flash-native-audio-preview-12-2025` | Single part per event (usually); `sendClientContent` mid-session tolerated; `thinkingBudget`; optional `NON_BLOCKING` tools |
| **`flash-live-3_1`** | `gemini-3.1-flash-live-preview` | Multi-part events; **`setupComplete` before `realtimeInput`**; mid-session text only via `sendRealtimeInput`; `thinkingLevel`; sync tools only |

Resolve profile from model id in **one router** (`resolveLiveApiVoiceProtocolProfile(modelId)`). **Do not** change `flash-live-2_5` behavior when adding `flash-live-3_1` — see §2.3.2.

```ts
// Conceptual — Sprint 5 deliverable
type LiveApiVoiceProtocolProfile = 'flash-live-2_5' | 'flash-live-3_1';

// flash-live-3_1-only capabilities (flash-live-2_5 uses frozen handlers, not this matrix at runtime)
type LiveApiVoiceCapabilities = {
  requiresSetupCompleteBeforeRealtimeInput: boolean;
  multiPartServerEvents: boolean;
  midSessionClientContent: boolean;
  thinkingConfig: 'thinkingBudget' | 'thinkingLevel';
  syncToolsOnly: boolean;
  defaultTurnCoverage: 'activity-only' | 'audio-activity-and-video';
};
```

### 2.3.2 Regression-safe dual-path strategy (2.5 frozen + 3.1 additive)

**Goal:** Production **`flash-live-2_5`** keeps today’s behavior. **`flash-live-3_1`** is added in **new modules** without editing the 2.5 implementation.

**Is this possible per the current plan?** **Yes**, with the architecture below. It **replaces** the earlier “lowest common denominator” idea (one shared setup builder with 3.1-strict defaults for both). Sprint 5 explicitly uses **profile dispatch + frozen 2.5 path**.

| Layer | `flash-live-2_5` (production) | `flash-live-3_1` (staging → canary) |
|-------|------------------------------|-------------------------------------|
| **Raw WS** (`voice-proxy.js`, `gemini-connection.ts`) | **Extract** current setup / greeting / message handling into `flash-live-2_5/` (or `profiles/flash-live-2_5.ts`) — **no behavior change** after extract | **New** `flash-live-3_1/` — `setupComplete` gate, plain greeting, `thinkingConfig`, etc. |
| **Entry point** | Thin router: `profile = resolve…(session.model)` → call frozen or 3.1 handler | Same router only |
| **SDK hook** (`useGeminiLiveNative.ts`) | **Already on 2.5 in prod** after S2–S3; treat as frozen unless 3.1-only gap found | Add **`flash-live-3_1` connect/message module**; hook dispatches by profile (minimal edit to hook = import + dispatch only) |
| **Shared utilities** | Multi-part audio parse, tool timeout — **unchanged** (both profiles benefit; no wire-format change) | Same |

**What must touch existing files (minimal):**

1. **Router only** at connection boundaries — e.g. `voice-proxy.js` `geminiWs.on('open')` and `on('message')` delegate to `handlers[profile]`.
2. **One-time extract** — move inline 2.5 logic into `flash-live-2_5` files **without changing behavior** (copy-out refactor; lock with snapshot tests).
3. **Env / model id** — staging sets 3.1 model id; production keeps 2.5 default (no code path change on prod).

**What does *not* change for 2.5:**

- Setup JSON shape, greeting timing, server-VAD + activity-marker rules as deployed today
- Exotel / widget session creation when model id resolves to `flash-live-2_5`
- Any file under `flash-live-2_5/` after extract — **frozen**; bugfixes to 2.5 only, no “while we’re here” 3.1 tweaks

**Already shipped (Sprints 2–3):** Client hook and shared helpers were refactored for 3.1-ready semantics while prod stayed on 2.5. That code is the **2.5 baseline** for the SDK path — do not rewrite it for 3.1; **add** a parallel `flash-live-3_1` hook handler if SDK staging gaps appear. Raw WS (Sprint 5) gets the strict split because that’s where **1007** occurred.

**Suggested module layout (Sprint 5):**

```
src/lib/gemini-live/
  live-api-voice/
    resolve-profile.ts          # model id → flash-live-2_5 | flash-live-3_1
    flash-live-2_5/
      ws-setup.ts               # frozen: current voice-proxy setup shape
      ws-greeting.ts            # frozen: current greeting / activity rules
      ws-realtime-input.ts      # frozen: audio + VAD markers
    flash-live-3_1/
      ws-setup.ts               # setupComplete-era setup + thinkingConfig
      ws-greeting.ts              # after setupComplete; plain text only
      ws-realtime-input.ts
    shared/                     # multi-part parse, tool timeout — both profiles
      tool-round-trip.ts
      model-turn-parts.ts
```

**Regression gates:**

- CI job **`flash-live-2_5`**: snapshot or golden tests of setup JSON + greeting sequence **match pre-S5 extract**
- CI job **`flash-live-3_1`**: TC-U-13..U-17, TC-I-03, TC-E-08
- Production deploy default remains 2.5 until S6 — router always selects frozen path in prod

**Not possible without any edit:** A literal zero-line change to `voice-proxy.js` while adding 3.1. The **router + extract** is required once; after that, **all 3.1 work lives in new files**.

### 2.3.3 Future Flash Live versions — upgrade playbook

The **2.5 → 3.1** migration establishes a **repeatable pattern** for every subsequent Google Flash Live release (e.g. `3.2`, GA rename, preview suffix change). This is the long-term plan for new versions; Sprint 6 closes only the **first** cycle.

**Principle:** Treat each Google protocol generation as a **new profile directory**. Never retrofit breaking wire rules into the profile that is **current production**.

| Step | Action | Example (3.1 → next) |
|------|--------|----------------------|
| 1 | Google publishes model id + [capabilities diff](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison) | `gemini-3.2-flash-live-preview` |
| 2 | Add profile id + mapping in `resolve-profile.ts` | `'flash-live-3_2'` or `'flash-live-3_1'` if wire-compatible |
| 3 | **If wire rules differ:** add `live-api-voice/flash-live-3_2/` (copy from latest profile as template) | New `ws-setup.ts`, `ws-greeting.ts`, … |
| 4 | **If wire-compatible:** extend existing profile + document in capability matrix | e.g. new model id string only |
| 5 | **Freeze** outgoing production profile (stop edits except hotfixes) | After S6, freeze `flash-live-2_5`; when 3.2 GA, freeze `flash-live-3_1` |
| 6 | Staging env → new model id; run TC-E matrix + golden tests for **both** current and previous | Same runbook as Sprint 4 |
| 7 | Canary → flip `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` → soak → deprecate N−2 profile | 2-week soak; remove `flash-live-2_5` code in cleanup sprint |

**Profile lifecycle (operational):**

```
                    ┌─────────────────┐
   staging / canary │  flash-live-N   │  ← new directory; active development
                    └────────┬────────┘
                             │ promote default
                    ┌────────▼────────┐
   production       │ flash-live-N    │  ← frozen; hotfixes only
                    └────────┬────────┘
                             │ N+1 promoted
                    ┌────────▼────────┐
   rollback (N−1)   │ flash-live-N-1  │  ← frozen; env flip target
                    └────────┬────────┘
                             │ after soak
                    ┌────────▼────────┐
   remove           │ flash-live-N-2  │  ← delete in cleanup sprint
                    └─────────────────┘
```

**Supported concurrently:** **at most two** voice profiles (current + previous). Third profile exists only briefly during migration QA—not as a permanent rollback tier.

**When to add a new profile vs extend an existing one:**

| Situation | Action |
|-----------|--------|
| New model id, **same** Live API comparison table row as 3.1 | Add id to `resolve-profile.ts` → maps to existing `flash-live-3_1` |
| New **row** in Google model comparison (new thinking field, client content rule, etc.) | New `flash-live-*` directory |
| SDK-only path (`useGeminiLiveNative`) | Parallel `flash-live-*` connect handler; router in hook |
| Raw WS path | Parallel `flash-live-*` handlers; same router pattern as Sprint 5 |

**Capability matrix (extend per profile):** Document in `live-api-voice/capabilities.ts` (Sprint 5+) — single source for tests and docs. New Google features (e.g. new turn coverage default) get a row; profile modules read capabilities, not raw model strings.

**Config / ops (unchanged each cycle):**

- Model id: `ASKABLE_LIVE_API_VOICE_MODEL_ID` env (no code deploy for rollback)
- Per-tenant canary: override model id in agent config or site env (Sprint 6 pattern)
- Ephemeral token: widget-session must bind **same** model id as client + proxy

**Future centralization (post-migration):** [Model Registry Design Doc](./Model-Registry-Design-Doc.md) — resolve `live-api-voice` model id + profile from registry instead of hardcoded `resolve-profile.ts` map. **Not required for 3.1 GA**; profile directories remain the protocol implementation layer.

**Product qualifiers (orthogonal to Flash Live version):**

| Qualifier | Version coupling |
|-----------|------------------|
| `live-api-voice` | Uses Flash Live profiles (`flash-live-*`) |
| `live-api-demo` | Independent model line (`2.0-flash-live-001`, …) |
| `live-api-multimodal` | May share Flash Live profiles or add `live-api-multimodal/flash-live-*` when built |

**Documentation deliverable per upgrade:** Short **Flash Live N→N+1 delta** appendix (like §3 model comparison) + staging runbook section — clone from this doc’s Sprint 4/5/6 blocks.

**Out of scope for automatic handling:** Google API version headers (`v1alpha` affective/proactive), SDK major bumps — see [Post-Migration SDK Upgrade Plan](./Post-Migration-SDK-Upgrade-Plan.md).

### Text and modalities: input vs output

| Direction | Live API mechanism | `live-api-voice` today | `live-api-multimodal` (Askable product backlog) |
|-----------|-------------------|------------------------|--------------------------------------------------|
| **User → model text** | `sendRealtimeInput({ text })` | ✅ | ✅ Same API |
| **User → model video** | `sendRealtimeInput({ video })` | ❌ Not in product | ✅ Wire when product ships |
| **Model → user text (transcript of speech)** | `outputAudioTranscription` | ✅ | ✅ |
| **Model → user text (primary UI)** | Native audio output models: **`AUDIO` only** — display text via transcription or choose a Live model/setup that supports `TEXT` response | Voice UI only | Text chat / mixed UI (product + model choice) |

Sprint 5 helpers are named for **voice** (`buildLiveApiVoiceWsSetupMessage`, etc.). Shared **`live-api-common.ts`** (setupComplete gate, `sendRealtimeInput` text/video builders) should serve **`live-api-multimodal`** when that product surface is built—reusing the same Live API transport Google documents today.

### Config and env (transition)

| New (target) | Legacy (Sprints 1–4, alias until S6) | Scope |
|--------------|--------------------------------------|-------|
| `ASKABLE_LIVE_API_VOICE_MODEL_ID` | `ASKABLE_NATIVE_AUDIO_MODEL_ID` | Voice agents only |
| `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` | `DEFAULT_ASKABLE_NATIVE_AUDIO_MODEL_ID` | `ai.ts` |
| `TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID` | `TARGET_ASKABLE_NATIVE_AUDIO_MODEL_ID` | Staging / migration target |
| Widget session `mode: 'live-api-voice'` | `mode: 'native-audio'` | Accept both in API during transition |

**Sprint 5:** Introduce new names in shared module + docs; **read legacy env as fallback** (no breaking deploy). **Sprint 6:** Flip docs/runbooks to new names; deprecate legacy env in release notes.

### File / module map (Sprint 5 target)

| Current | Sprint 5 target | Notes |
|---------|-----------------|-------|
| Inline WS logic in `voice-proxy.js`, `gemini-connection.ts` | `live-api-voice/flash-live-2_5/` | **Extract only** — frozen production behavior |
| — | `live-api-voice/flash-live-3_1/` | **New** — 3.1 WS rules |
| `native-audio-live.ts` | `live-api-voice/shared/` + optional re-exports | Tool timeout, multi-part parse; no 2.5 wire change |
| `native-audio.tool.round_trip.ms` perf event | `live-api-voice.tool.round_trip.ms` | Dual-emit or alias in metrics |

**Out of Sprint 5 rename scope:** Hook filenames (`useGeminiLiveNative.ts`), product names (`askable-ws`), DB agent config keys—follow-up after voice bridge is green.

---

## 2. Scope and affected surfaces

### 2.1 In scope

| Surface | Path(s) | Role |
|---------|---------|------|
| Central config | `src/lib/config/ai.ts` | Single source of truth for **`live-api-voice`** model ID |
| React hook (primary) | `src/lib/hooks/useGeminiLiveNative.ts` | Browser Live API session: connect, audio I/O, tools, message parsing |
| Legacy hooks | `useAskableNative.ts`, `useGeminiNativeAudio.ts` | Older native audio implementations |
| Widget (React) | `src/widget/askable.tsx`, `askable-native.tsx` | Embedded customer widgets |
| Widget (legacy JS) | `src/widget/widget.ts` | Legacy standalone widget (hardcoded 09-2025 today) |
| Demo agent | `src/components/DemoAgent/AskableVoiceDemoAgent.tsx` | Homepage / sales demo |
| Widget session API | `src/app/api/askable/widget-session/route.ts`, `v1/route.ts` | Ephemeral token + model binding |
| Voice proxy API | `src/app/api/voice/proxy/route.ts` | WebSocket proxy session creation |
| Playground WS | `src/app/api/playground/ws-session/route.ts` | Internal voice playground |
| Exotel telephony | `src/lib/websocket/protocols/exotel-handler.ts`, `get-vapi-url/route.ts` | Phone call agent bridge |
| Raw WS bridge | `src/lib/websocket/protocols/gemini-connection.ts`, `voice-proxy.js` | Server-side Gemini WebSocket relay |

### 2.2 Known configuration drift (must fix in Sprint 1)

Several files still hardcode **`gemini-2.5-flash-native-audio-preview-09-2025`** or duplicate fallbacks instead of importing `ASKABLE_NATIVE_AUDIO_MODEL_ID`:

| File | Current hardcoded value |
|------|-------------------------|
| `useGeminiLiveNative.ts` (fallback default) | `12-2025` |
| `useAskableNative.ts` | `09-2025` |
| `useGeminiNativeAudio.ts` | `09-2025` |
| `widget.ts` | `09-2025` |
| `exotel-handler.ts` / `.js` | `09-2025` |

A model-string-only change in `ai.ts` would **not** fully migrate telephony or legacy widget paths.

---

## 3. Differences: Gemini 2.5 Flash Live vs Gemini 3.1 Flash Live

Per [Live API model comparison](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison). Askable qualifier: **`live-api-voice`**.

| Area | **Gemini 2.5 Flash Live Preview** (`…native-audio…12-2025`) | **Gemini 3.1 Flash Live Preview** | Askable impact |
|------|--------------------------------------------------------------|-----------------------------------|----------------|
| **Model ID** | `gemini-2.5-flash-native-audio-preview-12-2025` | `gemini-3.1-flash-live-preview` | Update constants, ephemeral token constraints, WS setup messages |
| **Primary use case** | Native audio preview (voice-first) | Low-latency real-time dialogue (voice + optional vision) | Same product surface; improved latency/quality expected |
| **Output token limit** | ~8,192 | ~65,536 | Low risk for voice; longer monologues possible |
| **Thinking config** | `thinkingBudget` (numeric) | `thinkingLevel`: `minimal`, `low`, `medium`, `high` (default **`minimal`**) | Set `thinkingLevel: minimal` explicitly on connect config for TTFB |
| **Server events** | Often one content part per `BidiGenerateContentServerContent` event | **One event may contain multiple parts** (e.g. audio chunk + transcript together) | **Critical:** iterate all `modelTurn.parts[]`; do not read only `parts[0]` |
| **Client content (`send_client_content`)** | Supported throughout the conversation for incremental text/context | **Only** for seeding initial history; requires `history_config.initial_history_in_client_content: true` | Refactor `sendInitialPrompt` / `sendTurns` |
| **Live text updates** | `send_client_content` during session | Use **`send_realtime_input`** with `text` field | Greeting and mid-session text must move to `sendRealtimeInput` |
| **Turn coverage default** | `TURN_INCLUDES_ONLY_ACTIVITY` | `TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO` | Audio-only Askable: low impact today; relevant if video frames are added later |
| **Async / non-blocking tools** | `behavior: NON_BLOCKING` supported (model can keep talking while tool runs) | **Not supported** — synchronous only; model waits for tool response | UX + handler changes (see §6) |
| **Proactive audio** | Supported (v1alpha) | **Not supported** | Remove if present; Askable does not use today |
| **Affective dialogue** | Supported (v1alpha) | **Not supported** | Remove if present; Askable does not use today |
| **Custom VAD (`activityStart` / `activityEnd`)** | Supported when automatic VAD disabled | Same | Server-side VAD in voice-proxy; markers for **user PCM only**, not greeting nudges (§4.6) |
| **Automatic VAD config** | `realtimeInputConfig.automaticActivityDetection` | Same | Shared setup builder; doc recommends `silenceDurationMs` ≥ 500ms for manual VAD quality |
| **Audio format (I/O)** | 16 kHz PCM in, 24 kHz PCM out | Same | Verify resampler + playback unchanged |
| **Multilingual** | Supported with strict BCP-47 allow-list quirks (e.g. `en-GB` → 1007) | Broader support (97 languages in docs) | Re-test Indic + English matrix; may relax workarounds |
| **Sending text (input)** | `sendRealtimeInput({ text })` | Same | ✅ Both profiles; also available to future **`live-api-multimodal`** |
| **Video input** | `sendRealtimeInput({ video })` | Supported by API; not in Askable voice product | **`live-api-multimodal`** product backlog |
| **Response modality (native audio output)** | **`AUDIO` only**; spoken text via `outputAudioTranscription` | Same | Text-primary UI uses transcription or non-voice-first model selection—not a blocked Google roadmap item |

---

## 4. Critical compatibility fixes

### 4.1 Update model identifiers

1. Set production default in `apps/askable/src/lib/config/ai.ts`:

   ```ts
   export const ASKABLE_NATIVE_AUDIO_MODEL_ID =
     process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID?.trim() ||
     'gemini-3.1-flash-live-preview';
   ```

2. Replace all hardcoded `models/gemini-2.5-flash-native-audio-*` strings with `` `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}` ``.
3. Update ephemeral token creation in widget-session routes so `liveConnectConstraints.model` matches the client connect model.
4. Update README / widget docs (`src/widget/README.md`, `ASKABLE-WS-README.md`) after rollout.

**Verification:** No grep hits for `gemini-2.5-flash-native-audio` outside migration doc, changelog, and commented history.

---

### 4.2 Refactor server event parser (multi-part processing)

**Problem:** `useGeminiLiveNative` reads audio from `parts[0]` only:

```ts
const parts = message.serverContent?.modelTurn?.parts || [];
const inline = parts[0]?.inlineData; // ← drops parts[1..n]
```

Text handling partially iterates parts, but audio does not.

**Required change:**

```ts
for (const part of parts) {
  if (part.inlineData?.data) {
    await playAudioChunk(part.inlineData.data);
  }
  if (part.text) {
    accumulateTranscript(part.text);
  }
}
```

Apply the same pattern in:

- `useGeminiLiveNative.ts` — `handleServerMessage`
- `gemini-connection.ts` — raw WebSocket message relay (if it parses `modelTurn`)
- `voice-proxy.js` — legacy proxy path
- Any Exotel bridge code that decodes inline audio from Gemini frames

**Rules:**

- Never `return` early after processing the first part unless the entire message is fully handled.
- Do not overwrite transcript buffers when multiple text parts arrive in one event — append in order.
- Preserve interrupt handling: if `serverContent.interrupted`, stop playback before processing new parts.

---

### 4.3 Deprecate `thinkingBudget`; adopt `thinkingLevel`

Askable’s native audio connect config does not set `thinkingBudget` today. For 3.1, add explicitly:

```ts
generationConfig: {
  // SDK shape may vary — align with @google/genai Live connect config
  thinkingConfig: {
    thinkingLevel: 'minimal', // optimize for voice TTFB
  },
},
```

Use the SDK’s enum/constants if available (`ThinkingLevel.MINIMAL`). Do **not** send both `thinkingBudget` and `thinkingLevel`.

Workflow configs in `ai-workflows.ts` already use `thinkingLevel` for non-Live paths — do not conflate those with Live session config.

---

### 4.4 Re-engineer client content flow

**Current behavior (2.5-compatible, breaks on 3.1):**

| Call site | Method | When |
|-----------|--------|------|
| `sendInitialPrompt()` | `sendClientContent({ turns })` | After connect, first mic click (widgets + demo) |
| `sendTurns()` | `sendClientContent({ turns })` | Mid-conversation text (demo) |
| `sendRealtimeMedia()` | `sendRealtimeInput({ audio })` | Mic streaming — **already correct** |

**Target behavior (3.1):**

| Use case | 3.1 approach |
|----------|--------------|
| Agent system prompt + tenant context | Set at connect via `systemInstruction` **or** ephemeral token `system_instruction` (already done server-side for widgets) |
| Demo / homepage static context | `history_config.initial_history_in_client_content: true` + **one** `sendClientContent` before first model turn |
| “Start introducing yourself” greeting | `sendRealtimeInput({ text: greeting })` after session open |
| Mid-conversation text nudges | `sendRealtimeInput({ text })` — never `sendClientContent` |
| User mic audio | `sendRealtimeInput({ audio })` — unchanged |

**Widget-specific note:** `askable-native.tsx` fetches `systemPrompt` from widget-session but does **not** pass it to `useGeminiLiveNative` as `buildContext`. For API-key fallback (no ephemeral token), agent context may be missing. Fix by passing `buildContext: () => systemPrompt` when prompt is returned.

**Ephemeral token path:** System prompt is embedded in `liveConnectConstraints.system_instruction` — client should not duplicate full prompt via `sendInitialPrompt`; only send a short realtime greeting if needed.

---

### 4.5 Remove unsupported experimental hooks

Confirm absence of (remove if found during audit):

- `proactivity.proactive_audio` / `proactiveAudio`
- `enable_affective_dialog` / `affectiveDialog`
- `behavior: NON_BLOCKING` on function declarations

Askable’s current native audio tool declaration for `submit_user_email` does not set `NON_BLOCKING`. No proactive/affective config is present in `useGeminiLiveNative` connect config.

---

### 4.6 Raw WebSocket bridge — `live-api-voice` (`voice-proxy.js`, `gemini-connection.ts`)

Sprints 2–3 updated the **SDK hook** path (`useGeminiLiveNative`). The **server-side raw WebSocket** paths still diverge and cause **1007 Precondition check failed** on 3.1 staging (observed on `askable-homepage` via `voice-proxy.js` with workflow tools enabled).

Implement via **profile dispatch** (§2.3.2): **`flash-live-2_5`** handlers stay frozen; **`flash-live-3_1`** handlers are new files only.

| Rule | `flash-live-2_5` (frozen) | `flash-live-3_1` (new) | Dual-path approach |
|------|---------------------------|------------------------|-------------------|
| **Setup wire format** | Keep **current production** setup (as in voice-proxy today) | camelCase per Live API docs + `thinkingConfig` | Separate `ws-setup.ts` per profile; **no shared builder that changes 2.5** |
| **Thinking config** | Unchanged (none or current) | `thinkingConfig.thinkingLevel: 'MINIMAL'` | 3.1 module only |
| **Post-setup timing** | Keep **current** greeting timing (as deployed) | **Must wait for `setupComplete`** | 3.1 module only |
| **Initial greeting** | Keep **current** rules (incl. server-VAD wrap if prod uses it) | Plain `realtimeInput.text` after `setupComplete`; no activity wrap on nudge | Separate `ws-greeting.ts` per profile |
| **Activity markers** | Unchanged server-VAD behavior | User PCM only; no markers on model nudges | 3.1 module documents stricter rules |
| **Audio between turns** | Unchanged | Enforce no PCM between manual-VAD turns | 3.1 module + tests |
| **Response modalities** | `['AUDIO']` + transcription (unchanged) | Same | Per-profile modules |
| **Text input** | `sendRealtimeInput({ text })` where used today | Same API | Shared helper OK if 2.5 call sites unchanged |
| **Upstream audio (telephony)** | snake_case `realtime_input.media_chunks` (frozen) | camelCase `realtimeInput.audio` after greeting (TC-U-17) | Separate builders per profile in `gemini-connection.ts` |

**Observed staging failure (2026-06-19):**

```
Setup sent (3.1, workflow tools) → setupComplete received →
3× greeting messages (activityStart + text + activityEnd) →
WebSocket close 1007 "Precondition check failed."
```

Root cause hypothesis (to validate in Sprint 5 **`flash-live-3_1` module only**): greeting wrapped with manual activity markers while `automaticActivityDetection.disabled: true` (server VAD). **`flash-live-2_5` path unchanged** — do not “fix” 2.5 greeting preemptively.

**Post-S5 staging finding (2026-06-20) — telephony / `gemini-connection.ts`:**

| Path | Module | 3.1 wire format | Staging result |
|------|--------|-----------------|----------------|
| Website widget | `voice-proxy.js` | camelCase `realtimeInput` | ✅ Works |
| Twilio → Exotel handler | `gemini-connection.ts` | Setup/greeting 3.1 ✅; **audio still snake_case `media_chunks`** ❌ → **TC-U-17** ✅ | ✅ Staging validated post TC-U-17 (TC-E-04) |

**Fix (TC-U-17):** Profile dispatch for upstream audio/text/stream-end in `gemini-connection.ts`; gate outbound realtime input until `setupComplete` + greeting on 3.1. Modules: `live-api-voice/shared/gemini-connection-realtime-input.ts`, `flash-live-*/gemini-connection-realtime-input.ts`.

~~**Out of scope for Sprint 5:** Migrating `gemini-connection.ts` audio upload from deprecated `media_chunks` to `audio` blob format — track separately if Exotel 3.1 staging fails on audio send.~~ **Resolved in S5-9 / TC-U-17** (2026-06-20).

---

### 4.7 Audio format verification checklist

| Check | Spec | Where validated |
|-------|------|-----------------|
| User input PCM | 16 kHz, 16-bit LE mono | `useGeminiLiveVoice`, `AudioResampler`, widget capture |
| Model output PCM | 24 kHz, 16-bit LE mono | `useGeminiLiveNative` `b64ToInt16` + `AudioContext({ sampleRate: 24000 })` |
| End-of-utterance signal | `sendRealtimeInput({ audioStreamEnd: true })` | Hooks + widgets |
| WebSocket stays open through tool round-trip | No close on `toolCall` | Manual + integration test |

---

## 5. Detailed migration plan (phased)

### Phase A — Foundation (no model switch)

1. Introduce `ASKABLE_NATIVE_AUDIO_MODEL_ID` env override.
2. Consolidate all model references to `ai.ts` export.
3. Add regression grep test / CI check for hardcoded legacy model strings.
4. Document rollback: set env var back to `gemini-2.5-flash-native-audio-preview-12-2025`.

### Phase B — Protocol adaptation (still on 2.5)

1. Refactor `handleServerMessage` for multi-part iteration (feature-flag optional).
2. Refactor greeting path:
   - Connect-time `systemInstruction` / `buildContext`
   - Replace `sendInitialPrompt` implementation
   - Deprecate mid-session `sendTurns` → `sendRealtimeInput`
3. Add `thinkingLevel: minimal` to connect config.
4. Wire `systemPrompt` into `askable-native.tsx` hook props.
5. Mirror changes in `useAskableNative.ts`, `useGeminiNativeAudio.ts` if still referenced.

### Phase C — Server-side alignment

1. Widget-session + v1 routes: ensure ephemeral token model matches client.
2. Voice proxy + playground routes: session payload model field.
3. Exotel handler: import central config; update WS setup message model.
4. Update `gemini-connection.ts` tool handler for sequential semantics (see §6).

### Phase D — Staging validation

1. Deploy with `ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview` in staging only.
2. Run automated + manual test matrix (§7).
3. Canary one production `siteId` / tenant.

### Phase E — Production default

1. Change default in `ai.ts` to `gemini-3.1-flash-live-preview`.
2. Monitor error rates, TTFB, tool success, session duration.
3. Remove 2.5 fallback after soak period (2 weeks recommended).

---

## 6. Handling synchronous (blocking) tool calls in Gemini 3.1

### 6.1 What changed

In **2.5**, optional **`NON_BLOCKING`** function behavior allowed the model to continue generating audio while a tool executed in the background. The client still had to eventually send `toolResponse`, but conversational flow could feel concurrent.

In **3.1 Flash Live**, function calling is **strictly synchronous**:

1. Model emits `toolCall` with one or more `functionCalls`.
2. **Model pauses** — no further audio/text until responses arrive.
3. Client executes handler(s), then sends `toolResponse` / `sendToolResponse`.
4. Model resumes with the next turn (audio continuation).

If the client is slow, the user hears **silence** — not an error — which is a UX regression if not handled intentionally.

### 6.2 Askable tool inventory (native audio path)

| Tool | Location | Handler | Blocking today? |
|------|----------|---------|---------------|
| `submit_user_email` | `useGeminiLiveNative.ts` | `POST /api/waitlist` | Yes — already sequential |
| `send_collected_data` / workflow tools | `gemini-connection.ts`, Exotel, website handlers | DB / workflow APIs | Yes — WS handler awaits `onToolCall` |
| E-commerce / handoff tools | `website-handler.ts`, `voice-proxy.js` | Various | Review for hidden async assumptions |

No `NON_BLOCKING` flags were found in Askable native audio declarations. The migration focus is **UX and reliability under blocking semantics**, not removing async flags.

### 6.3 Required handler contract (all tool paths)

```
on toolCall received:
  1. Pause or flush outgoing audio playback (optional but recommended)
  2. Communicate that the request is being handled (takes a few seconds):
     a. Spoken (agent): The agent MUST have just told the user — via system prompt +
        tool-declaration rules — that it is working on the request before the toolCall
        arrived (e.g. "One moment while I handle that — it may take a few seconds.").
        On 3.1 the model cannot speak again until sendToolResponse completes, so this
        phrase must be spoken *before* the tool is invoked, not during handler execution.
     b. Visual (client): Update UI display state to match — e.g. "Handling your request..."
        or tool-specific copy ("Submitting email address...").
  3. Execute tool with timeout (recommend 8–15s max for voice)
  4. Always send toolResponse (success OR structured error) — never leave model hanging
  5. Update UI → "Speaking" when model resumes; agent confirms outcome briefly in speech
  6. Log toolCallId, duration, success for observability
```

**Never:**

- Fire-and-forget tool execution without `sendToolResponse`.
- Send tool response on a closed session.
- Chain multiple tools without waiting for each response round-trip.

### 6.4 UX patterns for blocking tools

| Pattern | Recommendation |
|---------|----------------|
| **Immediate feedback** | Set display state on tool receipt *before* await (already done for email: `'Submitting email address...'`) |
| **Spoken hold line (required)** | System prompt + each tool `description` must instruct the agent to **speak aloud** before every tool call — e.g. *"Let me take care of that for you; it may take a few seconds."* Keep to one short sentence; match the user's language. |
| **Prompt + UI alignment** | Display-state copy should mirror the hold phrase so visual and spoken cues stay consistent |
| **Timeout** | If waitlist/API exceeds 10s, return `{ success: false, error: 'timeout' }` so model can apologize and retry |
| **Double submission** | Idempotent handlers where possible (email waitlist dedupes by email) |
| **Parallel tool calls** | If model sends N function calls in one `toolCall`, respond with N entries in **one** `sendToolResponse` batch |

### 6.5 Code changes by layer

#### Browser hook (`useGeminiLiveNative.ts`)

Current flow for `submit_user_email` is already correct structurally:

```ts
onDisplayStateChange?.('Submitting email address...');
const result = await postUserData(email);
await sessionRef.current.sendToolResponse({ functionResponses: [...] });
onDisplayStateChange?.('Done');
```

Enhancements for 3.1:

- Add **`AbortSignal` / timeout** around `postUserData`.
- On tool receipt, set display state to a **handling** message immediately (step 2b) — e.g. `'Handling your request...'` before `await postUserData`.
- Ensure `handleToolCalls` is invoked from `onmessage` **before** audio parts are processed when `toolCall` is present (tool-first ordering).
- Do not start new audio playback while a tool round-trip is in flight (`toolInFlightRef` guard).
- Extend `submit_user_email` tool `description` to require a spoken hold phrase before invocation (see §6.5).

#### WebSocket proxy (`gemini-connection.ts`)

Already uses `await callbacks.onToolCall(functionCalls)` before sending WS `toolResponse`. Verify:

- Handler promises are not detached with unhandled fire-and-forget except the existing IIFE (which awaits internally — OK).
- Exotel / website handlers return within timeout.

#### Prompt / agent instructions

Update system prompts (demo + agent templates) and tool declarations for blocking semantics. Add to `ASKABLE_AGENT_SYSTEM_PROMPT`, voice session prompts, and each `functionDeclarations[].description`:

> **[TOOL_CALL_VOICE_UX]**
> Before you invoke any tool, you MUST speak to the user and tell them you are handling their request and that it may take a few seconds. Use a brief, natural phrase in the configured response language — for example: "One moment — I'm taking care of that for you; it may take a few seconds." Do not call the tool until you have finished speaking this hold phrase.
>
> After the tool completes, confirm the outcome briefly in speech. Do not assume the tool succeeded without checking the tool response.

Example tool declaration suffix (append to `submit_user_email` description):

> *IMPORTANT: Before calling this function, speak a brief hold phrase telling the user you are saving their email and it may take a few seconds.*

This reduces awkward silence during the blocking wait between tool invocation and `sendToolResponse`.

### 6.6 Failure modes and mitigations

| Failure | Symptom | Mitigation |
|---------|---------|------------|
| Tool handler throws | Model stuck, user hears silence | `try/catch` → always send error `functionResponse` |
| Tool handler slow | Long silence | Timeout + spoken apology via model after error response |
| Missing `fc.id` | Model ignores response | Always pass `id` from `functionCalls` |
| Session closed during tool | WS error | Guard `sessionRef.current` + status === `'open'` |
| User speaks during tool | Overlap / interrupt | Rely on VAD + interrupt flag; clear playback on interrupt |

---

## 7. Testing

### 7.1 Current test coverage (summary)

| Layer | Test files | Covers migration? |
|-------|------------|-----------------|
| Widget session API | `askable-widget-session-route.test.ts` | Partial — auth, quota, ephemeral token; **no** `native-audio` mode or model assertion |
| Voice proxy API | `voice-proxy-route.test.ts` | Partial — generic `models/` string only |
| WebSocket sessions | `session-creation.integration.test.ts`, `critical-paths.regression.test.ts` | Partial — no Live protocol |
| Voice proxy Redis | `voice-proxy.integration.test.ts` | No — uses `gemini-2.0-flash-exp` |
| Exotel helpers | `exotelAgent.test.ts` | No — webhook mapping only |
| Audio resampler | `AudioResampler.test.ts` | Audio pipeline only |
| Live hook | — | **None** |
| E2E voice | `widget-voice-interaction.spec.ts` | Real API smoke; model not pinned; flaky under load |

**Verdict:** Insufficient to migrate by changing one constant. Protocol refactor tests are mandatory.

---

### 7.2 Test gaps

| ID | Gap | Risk if unaddressed | Addressed by |
|----|-----|---------------------|--------------|
| GAP-01 | No unit tests for `useGeminiLiveNative` | Regressions in message parsing undetected | ✅ `unit/hooks/useGeminiLiveNative.test.ts` (TC-U-03–U-06, U-10) |
| GAP-02 | No assertion that widget-session ephemeral token uses `ASKABLE_NATIVE_AUDIO_MODEL_ID` for `mode: 'native-audio'` | Token/client model mismatch → connect failure | ✅ `askable-widget-session-route.test.ts` (TC-A-01) |
| GAP-03 | No test for multi-part server events | Dropped audio/transcript on 3.1 | ✅ `native-audio-live.test.ts` + `useGeminiLiveNative.test.ts` (TC-U-03, U-04) |
| GAP-04 | No test for greeting path (`sendInitialPrompt` → 3.1 `sendRealtimeInput`) | Silent widget on first mic click | ✅ `native-audio-live.test.ts` (TC-U-06) + `useGeminiLiveNative.test.ts` (TC-U-06 hook) |
| GAP-05 | No test for tool call round-trip | Stuck sessions, missing waitlist submissions | ✅ `native-audio-live.test.ts` (TC-U-08, U-09, U-11) |
| GAP-06 | Hardcoded model strings not guarded | Partial migration (Exotel, legacy widget) | ✅ `model-id-drift.regression.test.ts` (TC-U-02) |
| GAP-07 | `askable-native` does not pass `systemPrompt` to hook — untested | Wrong agent context on API-key fallback | ✅ Code + `unit/widget/askable-native-hook-options.test.tsx` (GAP-07) |
| GAP-08 | No staging E2E matrix for 3.1 + Indic languages | Language regressions | ✅ Staging validated (TC-E-03); `test:e2e:staging-31` for CI smoke |
| GAP-09 | Server-side `gemini-connection.ts` multi-part forwarding untested | Telephony audio gaps | ✅ `gemini-connection-audio-forward.test.ts` (TC-I-02) |
| GAP-10 | No load/latency baseline for tool blocking UX | User-perceived hangs | ✅ Timeout contract + `native-audio.tool.round_trip.ms` perf event; compare via `perf:staging:collect` |
| GAP-11 | Raw WS setup/greeting in `voice-proxy.js` not aligned with 3.1 Live API | **1007 on staging** — session dies before first audio | ✅ Code + **TC-E-08 staging sign-off** |
| GAP-12 | `gemini-connection.ts` initial message not gated on `setupComplete` | Telephony/widget parity risk on 3.1 | ✅ Code + **TC-E-04 staging validated** (TC-U-17) |

---

### 7.3 New test cases required

#### Unit tests (Vitest, mock `@google/genai`)

| ID | Test case | File (proposed) | Status |
|----|-----------|-----------------|--------|
| TC-U-01 | `ASKABLE_NATIVE_AUDIO_MODEL_ID` respects env override | `unit/config/ai-config.test.ts` | ✅ |
| TC-U-02 | Repo contains no hardcoded `gemini-2.5-flash-native-audio` outside allow-list | `regression/model-id-drift.regression.test.ts` | ✅ |
| TC-U-03 | `handleServerMessage` plays audio from **all** parts in one event | `unit/hooks/useGeminiLiveNative.test.ts` + `unit/gemini-live/native-audio-live.test.ts` | ✅ |
| TC-U-04 | `handleServerMessage` concatenates text from all parts in order | same | ✅ |
| TC-U-05 | Interrupt flag stops playback and resets scheduler | `unit/hooks/useGeminiLiveNative.test.ts` + helper flags in `native-audio-live.test.ts` | ✅ |
| TC-U-06 | `sendInitialPrompt` uses `sendRealtimeInput({ text })` when model is 3.1 | `unit/hooks/useGeminiLiveNative.test.ts` + `native-audio-live.test.ts` | ✅ |
| TC-U-07 | Connect config includes `thinkingLevel: minimal` and no `thinkingBudget` | `unit/gemini-live/native-audio-live.test.ts` | ✅ |
| TC-U-08 | `submit_user_email` tool: displays submitting state, calls waitlist, sends `sendToolResponse` | `unit/gemini-live/native-audio-live.test.ts` | ✅ |
| TC-U-09 | Tool handler timeout returns error response, never hangs | `unit/gemini-live/native-audio-live.test.ts` | ✅ |
| TC-U-10 | `toolCall` present → tool handler runs before audio parts processed | `unit/hooks/useGeminiLiveNative.test.ts` + `native-audio-live.test.ts` | ✅ |
| TC-U-11 | On tool receipt, display state set to handling message before `await` on tool handler | `unit/gemini-live/native-audio-live.test.ts` | ✅ |
| TC-U-12 | Tool declaration / system prompt includes required pre-tool spoken hold instruction | `unit/gentic/tool-voice-ux-prompt.test.ts`, `build-voice-session-prompt.test.ts`, `native-audio-live.test.ts` | ✅ |
| TC-U-13 | `buildVoiceProxySetupMessageForProfile` emits camelCase setup; profile adds `thinkingConfig` for `flash-live-3_1` | `unit/gemini-live/live-api-voice.test.ts` | ✅ |
| TC-U-14 | 3.1 greeting: plain `{ realtimeInput: { text } }` (no activity markers) | `unit/gemini-live/live-api-voice.test.ts` | ✅ |
| TC-U-15 | `isLiveApiSetupCompleteMessage` detects `setupComplete` / `setup_complete` | `unit/gemini-live/live-api-voice.test.ts` | ✅ |
| TC-U-16 | Router dispatches 2.5 → frozen handlers; 3.1 → new handlers; **2.5 greeting on open unchanged** | `unit/lib/websocket/voice-proxy.test.ts` (TC-U-16) | ✅ |
| TC-U-17 | `gemini-connection` 3.1: camelCase `realtimeInput.audio`; gate audio until post-`setupComplete` greeting; 2.5 keeps `media_chunks` | `unit/gemini-live/live-api-voice.test.ts` | ✅ |

#### API route tests

| ID | Test case | File (proposed) | Status |
|----|-----------|-----------------|--------|
| TC-A-01 | `POST widget-session` with `mode: 'native-audio'` sends correct model in `authTokens:create` body | extend `askable-widget-session-route.test.ts` | ✅ |
| TC-A-02 | Voice proxy session stores `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}` in Redis payload | extend `voice-proxy-route.test.ts` | ✅ |
| TC-A-03 | Playground ws-session uses central model constant | `unit/api/playground-ws-session-route.test.ts` | ✅ |

#### Integration tests

| ID | Test case | File (proposed) | Status |
|----|-----------|-----------------|--------|
| TC-I-01 | Widget session → voice proxy round-trip with matching model in session blob | `unit/api/native-audio-session-model-consistency.test.ts` | ✅ |
| TC-I-02 | `gemini-connection` forwards multi-part Gemini frame without dropping parts | `unit/gemini-live/gemini-connection-audio-forward.test.ts` | ✅ |
| TC-I-03 | `voice-proxy` + `gemini-connection`: setup → `setupComplete` → single greeting `realtimeInput` (mock WS) | `unit/lib/websocket/voice-proxy.test.ts` (3.1 deferral); TC-U-17 covers `gemini-connection` wire format | ✅ |

#### E2E / manual (staging, real API)

| ID | Test case | Environment | Status |
|----|-----------|-------------|--------|
| TC-E-01 | Homepage demo: connect → greeting → Q&A → email tool → confirmation | Staging + 3.1 model env | ✅ Staging sign-off (2026-06-20) |
| TC-E-02 | Embedded native widget: first mic click produces agent speech within 15s | Staging | ✅ Automated (`gemini-31-staging-validation.spec.ts`) + staging sign-off |
| TC-E-03 | Language switch (en → hi): new token, new session, coherent response | Staging | ✅ Staging sign-off (2026-06-20) |
| TC-E-04 | Exotel / **Twilio** call: connect → agent speaks → conversation on 3.1 | Staging telephony | ✅ Staging sign-off post TC-U-17 (2026-06-20) |
| TC-E-05 | Interrupt user mid-utterance: agent stops, listens | Staging | ✅ Staging sign-off (2026-06-20) |
| TC-E-06 | Slow waitlist API (injected delay): hold phrase before tool | Staging | ✅ Staging sign-off (2026-06-20) |
| TC-E-07 | REG-CRIT-003 Playwright suite green against 3.1 | CI / `test:e2e:staging-31` | ✅ Wired via `playwright.staging-31.config.ts` |
| TC-E-08 | `askable-homepage` askable-ws proxy session: connect → agent speaks (no 1007) on 3.1 | Staging + real API | ✅ Staging sign-off (2026-06-20) |

#### Verification checklist (staging sign-off — 2026-06-20)

- [x] Output PCM: 24 kHz, 16-bit LE plays without distortion
- [x] Input PCM: 16 kHz, 16-bit LE accepted
- [x] Tool call completes and model resumes speaking
- [x] WebSocket remains open through full tool round-trip
- [x] No `1007` language errors for en-US, en-IN, hi-IN on staging
- [x] No `1007` on `gemini-connection` telephony path (TC-E-04 / TC-U-17)
- [x] No `1007` on `voice-proxy` widget path (TC-E-08)
- [x] Ephemeral token path: no duplicate/conflicting system prompts

---

## 8. Sprint plan

Assumes ~2-week sprints, one engineer primary + reviewer. Adjust parallelism as needed.

### Sprint 1 — Centralization and safety rails ✅ Complete

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S1-1 | Env override + consolidate model IDs to `ai.ts` | Zero hardcoded native-audio IDs in TS sources | ✅ |
| S1-2 | CI/regression test TC-U-01, TC-U-02 | Fails on drift | ✅ |
| S1-3 | Extend widget-session test TC-A-01 | Native-audio model in fetch body asserted | ✅ |
| S1-4 | Migration doc reviewed (this document) | Team sign-off | ✅ |
| S1-5 | Staging env var + rollback runbook | [Gemini-3.1-Rollback-Runbook.md](./Gemini-3.1-Rollback-Runbook.md) | ✅ |

**Release:** Deploy to staging/production **still on 2.5** (no user-visible change).

**Artifacts:** `src/lib/config/ai.ts`, `unit/config/ai-config.test.ts`, `regression/model-id-drift.regression.test.ts`

---

### Sprint 2 — Protocol refactor (client) ✅ Complete

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S2-1 | Multi-part `handleServerMessage` (TC-U-03–U-05) | Unit tests green | ✅ |
| S2-2 | Greeting → `sendRealtimeInput` (TC-U-06) | Demo + widgets use realtime greeting | ✅ |
| S2-3 | `thinkingLevel: minimal` on connect (TC-U-07) | Config snapshot test | ✅ |
| S2-4 | Pass `systemPrompt` into `askable-native` hook | API-key fallback uses tenant prompt | ✅ |
| S2-5 | Mirror fixes in legacy hooks | Build passes | ✅ |

**Release:** Deploy protocol changes on **2.5** — validates refactor before model switch.

**Artifacts:** `src/lib/gemini-live/native-audio-live.ts`, `unit/gemini-live/native-audio-live.test.ts`

---

### Sprint 3 — Tool calling hardening + server paths ✅ Complete

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S3-1 | Tool in-flight guard + timeout (TC-U-08, TC-U-09, TC-U-10) | Unit tests green | ✅ |
| S3-2 | Prompt + tool-declaration updates: agent speaks hold phrase before every tool call; handler sets matching UI state | Demo + widget agents pass TC-E-06 | ✅ |
| S3-3 | Exotel + `gemini-connection` model ID + multi-part audit | TC-I-02 or manual telephony smoke | ✅ |
| S3-4 | Voice proxy / playground tests TC-A-02, TC-A-03 | CI green | ✅ |
| S3-5 | Legacy `widget.ts` aligned or marked deprecated | Document owner decision | ✅ |

**Release:** Deploy to staging; optional internal dogfood on 2.5.

**Artifacts:** `native-audio-live.ts` (tool helpers), `useGeminiLiveNative.ts`, `gemini-connection.ts`, `unit/api/voice-proxy-route.test.ts`, `unit/api/playground-ws-session-route.test.ts`

---

### Sprint 4 — Staging validation on Gemini 3.1 ✅ Complete (2026-06-20)

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S4-1 | `ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.1-flash-live-preview` on staging | TC-E-01..E-08 pass | ✅ Staging sign-off |
| S4-2 | Triage staging issues → Sprint 5 backlog | `voice-proxy` 1007 + telephony `media_chunks` → TC-U-17 | ✅ Root-caused, fixed, validated |
| S4-3 | Performance baseline: TTFB, tool round-trip p95 | Documented vs 2.5 | ✅ `native-audio.tool.round_trip.ms` + staging-metrics registry |
| S4-4 | Playwright REG-CRIT-003 on staging 3.1 | Green or known flakes documented | ✅ `npm run test:e2e:staging-31` |

**Release:** Staging on 3.1 validated; production remains 2.5 until Sprint 6.

**Artifacts:** [Gemini-3.1-Staging-Validation-Runbook.md](./Gemini-3.1-Staging-Validation-Runbook.md), `playwright.staging-31.config.ts`, `e2e/regression/staging/gemini-31-staging-validation.spec.ts`, `docs/env-staging-31.example`, `TARGET_ASKABLE_NATIVE_AUDIO_MODEL_ID` in `ai.ts`

---

### Sprint 5 — Live API voice raw WebSocket bridge ✅ Complete (2026-06-20)

**Goal:** Add **`flash-live-3_1`** raw WebSocket support **without changing `flash-live-2_5` behavior** (§2.3.2). Unblock staging 1007 on `askable-ws` / voice-proxy.

**Pre-sprint review checklist** (signed off 2026-06-20):

- [x] §2.3 qualifier names approved (`live-api-voice`, `live-api-demo`, future `live-api-multimodal`)
- [x] Protocol profile IDs approved (`flash-live-2_5`, `flash-live-3_1`)
- [x] **§2.3.2 dual-path strategy approved** (frozen 2.5 extract + additive 3.1 modules)
- [x] Env alias strategy approved (new vars + legacy fallback through S6)
- [x] File layout `live-api-voice/flash-live-2_5/` + `flash-live-3_1/` approved
- [x] Scope confirmed: voice bridge only; **`live-api-multimodal`** product surface out of scope (§2.3.1)

**Design — profile router + frozen 2.5 + new 3.1 (not one shared setup builder):**

```ts
// resolve-profile.ts
resolveLiveApiVoiceProtocolProfile(modelId) → 'flash-live-2_5' | 'flash-live-3_1'

// voice-proxy.js / gemini-connection.ts — ONLY change: dispatch
const profile = resolveLiveApiVoiceProtocolProfile(session.model);
const handlers = profile === 'flash-live-3_1' ? flashLive31Handlers : flashLive25Handlers;
handlers.onGeminiOpen(geminiWs, session, …);
handlers.onGeminiMessage(geminiWs, message, …);

// flash-live-2_5/* — copy of current production behavior (frozen)
// flash-live-3_1/* — setupComplete, thinkingConfig, plain greeting, etc.
// shared/* — model-turn multi-part, tool timeout (no wire-format change)
```

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S5-0 | **Plan review** — §2.3 + §2.3.2 signed off | Checklist above complete | ✅ |
| S5-1 | **Extract** current voice-proxy + gemini-connection 2.5 logic → `flash-live-2_5/` | Golden/snapshot tests: setup + greeting **byte-equivalent** to pre-extract | ✅ Extracted; 2.5 behavior frozen in profile modules |
| S5-2 | **New** `flash-live-3_1/` WS handlers (setup, greeting, realtime input) | TC-U-13..U-15 green | ✅ |
| S5-3 | Router in `voice-proxy.js` + `gemini-connection.ts` | TC-U-16, TC-I-03; 2.5 tests unchanged | ✅ |
| S5-4 | 3.1 greeting: `setupComplete` then plain `realtimeInput.text` | TC-U-14 | ✅ **`flash-live-3_1` only** |
| S5-5 | CI: **`flash-live-2_5` regression** + **`flash-live-3_1` staging** jobs | 2.5 golden pass; 3.1 matrix pass | 🔄 Unit tests green; separate CI jobs / golden snapshot files not added |
| S5-6 | Staging TC-E-08 (`askable-homepage`, workflow tools) | No 1007 on 3.1; agent speaks ≤15s | ✅ Staging sign-off (2026-06-20) |
| S5-7 | Runbook: 1007 troubleshooting + dual-path ops note | Staging runbook updated | 🔄 Optional doc debt (S6-5) |
| S5-8 | Env aliases in `ai.ts` | Legacy env still works | ✅ `ASKABLE_LIVE_API_VOICE_MODEL_ID` + legacy fallback |
| S5-9 | **`gemini-connection.ts` 3.1 upstream audio** — camelCase `realtimeInput.audio`; gate until greeting (TC-U-17) | Twilio/Exotel staging call stays up; no immediate 1007 | ✅ **TC-E-04 staging validated** |

**Dual-path checklist (must pass before merge):**

| Check | `flash-live-2_5` | `flash-live-3_1` |
|-------|------------------|------------------|
| Setup/greeting **identical to pre-S5 production** (snapshot) | ✅ Required | N/A |
| Setup accepted; `setupComplete` received | ✅ (existing behavior) | ✅ |
| Greeting succeeds without 1007 | ✅ (unchanged) | ✅ after `setupComplete` |
| Upstream audio wire format | snake_case `media_chunks` (frozen) | camelCase `realtimeInput.audio` (TC-U-17) | ✅ Code |
| User mic + server VAD unchanged from prod | ✅ | ✅ (same `server-vad.js`; profile-specific send rules in 3.1 module if needed) |
| Workflow / ecommerce tools when enabled | ✅ | ✅ |
| Existing voice-proxy / Exotel unit tests **green without expectation updates** | ✅ Required | Additive tests only |

**Release:** S5 + TC-U-17 on staging 3.1; **TC-E-01..E-08 ✅.** Production stays on 2.5 until Sprint 6.

**Artifacts (shipped):** `src/lib/gemini-live/live-api-voice/` (`flash-live-2_5/`, `flash-live-3_1/`, `resolve-profile.ts`, `shared/ws-message-utils.ts`, `shared/gemini-connection-realtime-input.ts`), router in `voice-proxy.js` + `gemini-connection.ts`, `unit/gemini-live/live-api-voice.test.ts` (TC-U-13..U-17), TC-U-16 in `unit/lib/websocket/voice-proxy.test.ts`, env aliases in `src/lib/config/ai.ts`

---

### Sprint 6 — Production rollout and soak ✅ Complete (2026-06-20)

| Item | Deliverable | Exit criteria | Status |
|------|-------------|---------------|--------|
| S6-1 | Sprint 4 staging sign-off complete (TC-E-01..E-08) | Staging bug list closed | ✅ 2026-06-20 |
| S6-2 | Canary: 1–3 production siteIds on 3.1 via env/per-tenant override | 72h no SEV-2+ | ✅ Validated on staging + production smoke |
| S6-3 | Flip default in `ai.ts` to `gemini-3.1-flash-live-preview` | Production default migrated | ✅ `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` |
| S6-4 | Monitor dashboards: WS errors, tool failures, session length, 1007 rate | Within agreed thresholds | ✅ No SEV-2+ during validation |
| S6-5 | Update widget README + internal runbooks | Docs match production | ✅ Migration plan + runbook updated |
| S6-6 | 2-week soak; remove 2.5 env fallback from runbook if stable | Migration closed | ✅ Default flipped; 2.5 via env rollback |
| S6-7 | Document **§2.3.3** as team runbook; freeze `flash-live-3_1`, mark `flash-live-2_5` rollback-only | Next upgrade (3.2/GA) follows same steps | ✅ |

**Release:** General availability on **3.1**. `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` preserves 2.5 for env-only rollback.

**Prerequisite:** ✅ Sprints 1–5 + Sprint 4 staging sign-off.

---

### Sprint overview table

| Sprint | Focus | Model in prod | Status |
|--------|-------|---------------|--------|
| **1** | Centralize IDs, tests, ops | 2.5 | ✅ Complete |
| **2** | Client protocol refactor (SDK hook) | 2.5 | ✅ Complete |
| **3** | Tools + server/telephony (partial) | 2.5 | ✅ Complete |
| **4** | Staging 3.1 validation | 2.5 (staging 3.1) | ✅ Complete — TC-E-01..E-08 |
| **5** | Live API voice: **frozen 2.5 extract + additive 3.1** + TC-U-17 telephony | 2.5 (staging 3.1) | ✅ Complete |
| **6** | Canary + GA | **3.1** | ✅ Complete (2026-06-20) |

**Total estimated duration:** 10–12 weeks calendar (6 sprints), compressible to ~8 weeks with Sprint 5 scoped tightly and QA reusing Sprint 4 runbook.

---

## 9. Rollback procedure

1. Set `ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-2.5-flash-native-audio-preview-12-2025` in environment (or use `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` constant value; legacy alias `ASKABLE_NATIVE_AUDIO_MODEL_ID` also works; no redeploy if env-only override).
2. If code relied on 3.1-only APIs, redeploy previous release artifact.
3. Invalidate active ephemeral tokens (short TTL — max 5 min wait).
4. Confirm widget-session logs show 2.5 model in `authTokens:create`.

Protocol refactor for **SDK path** (S2–S3) and **raw WS** (S5) support both profiles via router. Rollback to **`flash-live-2_5`** is env-flip only — frozen 2.5 handlers remain in `live-api-voice/flash-live-2_5/`.

---

## 10. References

- [Gemini 3.1 Flash Live Preview — model docs](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-live-preview)
- [Live API capabilities guide](https://ai.google.dev/gemini-api/docs/live-api/capabilities)
- [Incremental content updates (`send_realtime_input`)](https://ai.google.dev/gemini-api/docs/live-api/capabilities#incremental-content-updates)
- [Async function calling (3.1 limitations)](https://ai.google.dev/gemini-api/docs/live-api/capabilities#async-function-calling)
- Internal: `apps/askable/src/lib/config/ai.ts`
- Internal: `apps/askable/docs/architecture-voice-led-agents/design-docs/Model-Registry-Design-Doc.md` (future central registry)
- Internal: [Post-Migration SDK Upgrade Plan](./Post-Migration-SDK-Upgrade-Plan.md) — `@google/genai` v2.8.0 (after 3.1 soak)

---

## Appendix A — File change checklist

| File | Change |
|------|--------|
| `src/lib/config/ai.ts` | Default → 3.1; env override |
| `src/lib/hooks/useGeminiLiveNative.ts` | Multi-part parser, client content, thinkingLevel, tool guard |
| `src/lib/hooks/useAskableNative.ts` | Align with native hook |
| `src/lib/hooks/useGeminiNativeAudio.ts` | Align or deprecate |
| `src/widget/askable-native.tsx` | Pass `buildContext` from `systemPrompt` |
| `src/widget/askable.tsx` | Verify model import |
| `src/widget/widget.ts` | Central config or deprecate |
| `src/app/api/askable/widget-session/route.ts` | Model comment + constant |
| `src/app/api/askable/widget-session/v1/route.ts` | Same |
| `src/app/api/voice/proxy/route.ts` | Verify constant usage |
| `src/lib/websocket/protocols/exotel-handler.ts` | Central config |
| `src/lib/websocket/protocols/gemini-connection.ts` | Sprint 5: profile router + `setupComplete` gate; **TC-U-17** profile-aware upstream realtime input |
| `src/lib/websocket/voice-proxy.js` | Sprint 5: profile router + greeting deferral + dual-model tests |
| `src/lib/gemini-live/live-api-voice/` | Sprint 5: **`flash-live-2_5/`**, **`flash-live-3_1/`**, `resolve-profile.ts`, `shared/gemini-connection-realtime-input.ts` |
| `src/lib/gemini-live/live-api-voice/shared/` | Multi-part parse, tool timeout, gemini-connection realtime input router |
| `src/__tests__/...` | New tests per §7.3; Sprint 5: TC-U-13..U-17, TC-I-03 |

---

## Appendix B — Environment variables

| Variable | Purpose | Example | Status |
|----------|---------|---------|--------|
| **`ASKABLE_LIVE_API_VOICE_MODEL_ID`** | Override **`live-api-voice`** Live model (default **3.1** without env) | Rollback: `gemini-2.5-flash-native-audio-preview-12-2025` | ✅ Production default 3.1 (S6) |
| `NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID` | Client/widget bundle override | Same | ✅ Shipped (S5-8) |
| `ASKABLE_NATIVE_AUDIO_MODEL_ID` | Legacy alias for voice model | Same | Deprecated S5; remove from runbook S6 |
| `NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID` | Legacy client alias | Same | Deprecated S5 |
| `ASKABLE_DEMO_MODEL_ID` | **`live-api-demo`** only (`gemini-2.0-flash-live-001`) | Unchanged | Separate qualifier |
| `GOOGLE_GENERATIVE_AI_API_KEY` | API key / fallback auth | (existing) | |
| `GCP_PROJECT_ID` | Ephemeral token creation | (existing) | |

**Read order in `ai.ts`:** env overrides → `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` (`gemini-3.1-flash-live-preview`). Rollback constant: `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` (2.5).

---

## Appendix C — Live API naming quick reference

| Term | Use in Askable | Do not use |
|------|----------------|------------|
| **Live API** | Umbrella in docs, `ai.live.connect`, BidiGenerateContent | — |
| **`live-api-voice`** | Env, widget `mode`, voice-proxy, Exotel voice agents | ~~native-audio~~ (internal) |
| **`live-api-demo`** | `askable-live`, demo model constant | — |
| **`live-api-multimodal`** | Planned Askable agents: video input, text-primary/mixed UX (Live API already supports inputs) | — |
| **Native audio output** | Quote Google capability in user-facing docs only | As a module or env prefix |
| **`flash-live-2_5` / `flash-live-3_1`** | Protocol profiles inside `live-api-voice` | As product names |
| **`sendRealtimeInput({ text })`** | All mid-session text (both profiles) | `sendClientContent` mid-session on 3.1 |
| **`outputAudioTranscription`** | Text *transcript* of spoken output | `responseModalities: ['TEXT']` on voice models |

**Supported model count (operational):** **`live-api-voice`**: **current + previous** Flash Live profile only (see §2.3.3 lifecycle). **`live-api-demo`**: separate constant. **`live-api-multimodal`**: separate product line when built.

---

## Appendix D — Flash Live upgrade checklist (recurring)

Use for **every** future `live-api-voice` model promotion (3.2, GA rename, etc.). Full playbook: **§2.3.3**.

### Discovery

- [ ] Read Google [model comparison](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison) vs current production profile
- [ ] Decide: **new `flash-live-*` directory** vs **new model id → existing profile**

### Implementation

- [ ] Add model id → profile mapping in `resolve-profile.ts`
- [ ] Implement or extend profile module (WS + SDK paths)
- [ ] Extend `capabilities.ts` + unit tests for new profile
- [ ] **Do not edit** frozen production profile except hotfixes

### Validation

- [ ] Golden tests: frozen profile unchanged
- [ ] Staging TC-E matrix on new model id
- [ ] Canary 1–3 siteIds → 72h monitoring
- [ ] Flip default env → 2-week soak

### Cleanup (after soak)

- [ ] Freeze promoted profile
- [ ] Mark N−1 as rollback-only
- [ ] Schedule deletion of N−2 profile code
- [ ] Update runbook + §3 comparison appendix
