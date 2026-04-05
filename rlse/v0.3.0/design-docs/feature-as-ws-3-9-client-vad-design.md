## Design: AS-WS-3-9 — Client-Side Voice Activity Detection for Askable WS

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** ✅ **Complete (v0.3.0)** (widget roadmap: **`AS-WIDGET-3-9`**)

---

## Summary

**Feature ID:** `AS-WS-3-9` — Client-Side VAD (Voice Activity Detection)

This design introduces **voice activity detection (VAD)** for Askable’s web widget and WS pipeline so that user speech start/end can be detected earlier and more reliably, reducing perceived latency and improving barge‑in behavior for web agents.  
The primary decision is to:
- Run a **complete client-side VAD** in the user’s browser, tightly coupled to the audio capture and encoding pipeline, and  
- Add a **light-weight server-side VAD** in `askable-ws-server` that performs coarse speech/silence detection for abuse protection and legacy clients.  

Both behaviors are controlled via a **feature flag + agent-level configuration**, with **client-side VAD enabled by default** and server-side VAD opt‑in per agent/tenant.  
We compare **building an in‑house VAD vs adopting an existing browser‑friendly VAD library**, and we also outline when server‑side VAD (on `askable-ws-server` just before Gemini) is useful as a *complement* rather than a replacement for client‑side VAD.

---

## Considerations

- **User experience and latency**
  - Today, the widget streams raw audio frames over WS to `askable-ws-server`, which proxies to Gemini Multimodal Live.
  - Turn boundaries (when the user stops talking) are inferred mostly by upstream model behavior and coarse timers; this can:
    - Add ~100–500ms of extra silence before the agent responds.
    - Make barge‑in (user interrupting the agent) less snappy because the system is not sure when the new utterance started.
  - Browser‑side VAD that can gate streaming and emit explicit `speech_start` / `speech_end` events should:
    - Reduce silence padding before responses.
    - Allow the widget UI to visually reflect when the user is “actively speaking”.

- **Where to run VAD**
  - **Option A — User client/browser (primary target for AS-WS-3-9)**
    - Pros:
      - Lowest possible latency: VAD happens at capture time, before network.
      - Can avoid sending long stretches of silence to WS/Gemini, reducing bandwidth and cost.
      - Enables richer UX (local visualizations, microphone state, level meters) even when WS is slow or temporarily disconnected.
    - Cons:
      - Runs on end‑user hardware; must be CPU‑ and memory‑light and robust across browsers/devices.
      - Harder to centrally tune across all tenants; thresholds must be configurable but safe by default.
  - **Option B — Askable WS server (secondary, complementary)**
    - Pros:
      - Centralized tuning and rollout; more uniform behavior across clients.
      - Can add server‑side safety/guardrail VAD to catch pathological client behavior (e.g. misconfigured client spamming silence/noise).
    - Cons:
      - Later in the pipeline (after network) so cannot reduce perceived latency as effectively.
      - Needs careful performance work to avoid adding CPU bottlenecks at scale.

- **Build vs use an existing VAD**
  - **Build minimal in‑house VAD**
    - Simple energy/zero‑crossing based detector in JS/TS or WebAudio Worklet.
    - Very small footprint, easy to reason about, can be tuned per tenant.
    - Limited robustness in noisy acoustic environments vs learned VAD models.
  - **Use an existing VAD library**
    - E.g. WebAssembly‑based or JS‑based VADs trained on large speech corpora.
    - Better noise robustness and language‑agnostic behavior, but:
      - Larger bundle size and potential CPU spikes on low‑end devices.
      - Must be checked for licensing, offline constraints, and CSP compatibility.

- **Multi‑tenant behavior and configuration**
  - VAD behavior should be **tenant/agent‑configurable** (through existing agent/tenant config mechanisms) with:
    - Sensitivity levels (e.g. low/medium/high).
    - Minimum speech duration for a “phrase”.
    - Optional per‑agent overrides (e.g. more aggressive VAD for short FAQ agents, more relaxed for storytelling flows).
  - Defaults should be **safe and conservative**:
    - Err on the side of not cutting off words prematurely.
    - Provide clear metrics/logging so WS server can detect misbehavior.

- **Interaction with Gemini Multimodal Live**
  - Gemini can already handle incremental audio; however:
    - Better VAD reduces “ragged” turn boundaries and may lead to better model behavior and more natural conversational pacing.
    - We must respect any Gemini‑side expectations (e.g. explicit “stop sending audio” semantic; consult up‑to‑date Gemini docs during implementation).
  - The WS server should remain capable of streaming full audio when VAD is disabled, to maintain backward compatibility.

- **Security, privacy, and CSP**
  - VAD must run **entirely in the browser** using already‑captured audio (no extra third‑party calls).
  - No additional tracking endpoints should be introduced.
  - If we adopt an external VAD library, it must be bundled in our script (no remote script loads that violate CSP or increase supply‑chain risk).

---

## Feature Flag and Configuration Model

### Global feature flag

- Introduce a **runtime feature flag** (e.g. `ASKABLE_VAD_ENABLED`) evaluated in both:
  - The **widget configuration/bootstrap** path (for client-side VAD), and
  - The **WS server config** (for server-side VAD awareness).
- Behavior:
  - When the flag is **off**:
    - Client and server must behave exactly as today (no VAD logic, no extra metadata).
    - All VAD modules are bypassed; existing audio streaming path remains unchanged.
  - When the flag is **on**:
    - Per-agent configuration decides which VAD modes are active (see below).

### Agent-level configuration (per tenant/agent)

- Extend the agent/tenant configuration shape (e.g. `AgentConfig.configuration`) with a **VAD config** block, conceptually:

```text
vadConfig: {
  mode: 'client' | 'server' | 'both' | 'off';
  client?: {
    enabled?: boolean;           // convenience for toggling at agent level
    sensitivity?: 'low' | 'medium' | 'high';
    minSpeechMs?: number;        // minimum duration to treat as speech
    maxSilenceMs?: number;       // silence before auto speech_end
  };
  server?: {
    enabled?: boolean;           // convenience for toggling at agent level
    coarseOnly?: boolean;        // do not attempt fine-grained VAD
    maxContinuousSpeechMs?: number;
    maxNoisySilenceMs?: number;  // detect long noisy silence / bad mic
  };
}
```

- **Defaults (when `vadConfig` is missing or partial):**
  - `mode`: defaults to `'client'`.
  - `client.enabled`: treated as `true` when `mode` is `'client'` or `'both'`.
  - `server.enabled`: treated as `true` only when `mode` is `'server'` or `'both'`.
  - Sensitivity and timing values:
    - Default to **conservative** thresholds chosen in implementation (e.g. `sensitivity='medium'`).

### Effective behavior matrix

Given global `ASKABLE_VAD_ENABLED` and per-agent `vadConfig.mode`:

```text
+--------------------------+--------------------------+--------------------------------------------+
| ASKABLE_VAD_ENABLED      | vadConfig.mode          | Effective behavior                          |
+--------------------------+--------------------------+--------------------------------------------+
| false                    | any                      | VAD fully disabled; legacy behavior only.  |
| true                     | 'off'                    | VAD disabled for this agent only.          |
| true                     | 'client' (default)       | Client-side VAD only; server is VAD-aware  |
|                          |                          | for metadata but does no own VAD.          |
| true                     | 'server'                 | Server-side coarse VAD only; client sends  |
|                          |                          | full audio (no gating by VAD).             |
| true                     | 'both'                   | Client-side VAD drives UX + streaming;     |
|                          |                          | server-side coarse VAD provides secondary  |
|                          |                          | checks and metrics.                         |
+--------------------------+--------------------------+--------------------------------------------+
```

- **Design default for v0.3.0:** set `ASKABLE_VAD_ENABLED=true` in environments where VAD is being rolled out, with:
  - `vadConfig.mode` omitted or set to `'client'` for **most agents**.
  - `mode='both'` reserved for higher‑value tenants where we want extra server‑side observability.

---

## Connection and Data Flow (ASCII Diagram)

The following diagram shows the end‑to‑end connection and data flow, with client‑side VAD integrated into the existing Askable widget → WS server → Gemini pipeline.

```text
                     +--------------------------------------------+
                     |              User Browser                  |
                     |  (Askable Widget + Client-Side VAD)        |
                     +--------------------------------------------+
                                      |
                                      | 1. User clicks mic / starts speaking
                                      v
                         +-----------------------------+
                         |  Audio Capture (WebAudio)   |
                         |  - getUserMedia             |
                         |  - MediaStream / AudioNode  |
                         +-----------------------------+
                                      |
                                      | raw PCM frames
                                      v
                        +------------------------------+
                        |  Client-Side VAD Module      |
                        |  - Frame buffering           |
                        |  - Energy / model-based VAD  |
                        |  - Thresholds, hangover      |
                        +------------------------------+
                         |            |             |
          speech_start --+            |            +-- speech_end
                         |            |                events to UI
                         v            |
              +-----------------------+-------------------------+
              |   Audio Streaming & Encoding Pipeline          |
              |   - Only send frames when VAD == "speech"      |
              |   - Attach VAD markers in WS messages          |
              +-----------------------+-------------------------+
                                      |
                                      | WebSocket (browser ↔ askable-ws-server)
                                      v
                     +--------------------------------------------+
                     |           Askable WS Server                |
                     |          (askable-ws-server)               |
                     +--------------------------------------------+
                                      |
                     +--------------------------------------------+
                     |  WS Protocol Handler (Website Path)        |
                     |  - Receives audio frames + VAD markers     |
                     |  - Light-weight coarse server-side VAD     |
                     |    (enabled per-agent)                     |
                     |  - Session & tenant/agent context          |
                     +--------------------------------------------+
                                      |
                                      |  Gemini WS (Multimodal Live)
                                      v
                     +--------------------------------------------+
                     |      Gemini Multimodal Live (Upstream)    |
                     |  - Receives processed audio tokens        |
                     |  - Emits model responses / audio          |
                     +--------------------------------------------+
                                      |
                                      | WS messages back
                                      v
                     +--------------------------------------------+
                     |   Askable WS → Browser via WS             |
                     |   - Partial / final responses             |
                     +--------------------------------------------+
                                      |
                                      v
                     +--------------------------------------------+
                     | Askable Widget UI & Audio Playback        |
                     | - Update UI based on VAD & agent speech   |
                     | - Allow barge-in on new speech_start      |
                     +--------------------------------------------+
```

Key points:
- **Client-side VAD** sits **between audio capture and WS streaming**, directly controlling which frames are sent.
- VAD emits **events** (e.g. `speech_start`, `speech_end`, `speech_active`) that:
  - Power UI states (mic on/off, “Listening…”, waveform animation).
  - Gate WS messages (avoid sending pure silence).
- Askable WS server remains primarily a **VAD‑aware router** (can log VAD boundaries, enforce timeouts), while Gemini remains the model endpoint.

---

## Design Choice: Two VAD Types and Placement

### Placement in the Client Architecture

- **Location in codebase (high level)**
  - **Client-side VAD (complete VAD)**
    - Add a **`VAD` utility/module** in the widget’s shared UI package (e.g. under `packages/ui` in the audio/recorder layer) so it can be reused by:
      - Embedded website widget.
      - Any future dashboard or demo apps that embed the same audio pipeline.
    - Integrate VAD into the **audio capture + encoder path** so that:
      - Raw audio frames are first fed into VAD.
      - Frames marked as “speech” are either:
        - Sent immediately to the WS server; or
        - Buffered into logical segments for potential phrase‑level features (future).
  - **Server-side VAD (light-weight coarse VAD)**
    - Introduce a small **VAD helper module** under the WS server code (e.g. `apps/askable/src/lib/websocket/vad-coarse.ts`) that:
      - Operates on down‑sampled audio envelopes or per‑frame energy values.
      - Classifies coarse states like `speech`, `silence`, `noisy_silence`, `unknown`.
      - Uses minimal CPU per connection so it can be safely enabled for selected tenants.
    - Integrate with the website WS protocol handler so that:
      - When **client-side VAD is enabled**, server VAD:
        - Primarily validates and logs coarse behavior (e.g. “too much continuous speech”, “mic noise only”).
      - When **client-side VAD is disabled** but server VAD is enabled:
        - Server VAD can gate frames to Gemini and generate `speech_start` / `speech_end` events for the upstream connection.

- **Event model**
  - **Client-side VAD**
    - Exposes `onSpeechStart`, `onSpeechEnd`, `onSpeechFrame`, `onSilenceFrame` callbacks.
    - Configuration interface to adjust:
      - **Sensitivity** (signal energy thresholds or library‑specific parameters).
      - **Hangover time** (how long to keep treating frames as “speech” after energy drops, to avoid cutting off trailing syllables).
      - **MinSpeechMs / MaxSilenceMs** for robust phrase segmentation.
    - The existing widget microphone controller subscribes to these events to:
      - Show UI state changes.
      - Control when WS messages are actually sent.
  - **Server-side VAD (coarse)**
    - Operates on streams already received by WS server and optionally annotated by client-side VAD.
    - Exposes a simpler signal into the protocol handler, e.g.:
      - `onCoarseSpeechStart`, `onCoarseSpeechEnd`, `onLongSilence`, `onNoisySilence`.
    - Uses `vadConfig.server` thresholds per agent to:
      - Trigger **timeouts** (e.g. hang up or end session on extreme long silence).
      - Raise **metrics and logs** for noisy or misbehaving clients.

- **Why primarily client-side (browser)**
  - The **most time‑critical VAD work** is deciding:
    - When to **start** sending audio (speech onset).
    - When to **stop** sending audio and allow Gemini to respond.
  - Doing this at the client:
    - Eliminates an entire network RTT worth of “extra silence” (which server‑side VAD cannot avoid).
    - Allows near‑instantaneous visual feedback to the user (“we are listening to you now”).
    - Keeps compute cost on the user’s device, which scales naturally with traffic.

- **Server-side VAD role (light-weight coarse VAD)**
  - The WS server implements **lightweight, coarse VAD** to:
    - Detect:
      - **User coarse speech** windows (approximate start/end, even without client metadata).
      - **Long noisy silence** (microphone is on but only noise is present).
      - **Pathological patterns** (constant speech with no pauses, or excessively long sessions).
    - Enforce:
      - Per-agent **maxContinuousSpeechMs** and **maxNoisySilenceMs** limits.
      - Session‑level **timeouts** independent of client behavior.
  - When both client and server VAD are enabled:
    - **Client-side VAD remains the source of truth** for UX and fine‑grained streaming.
    - Server-side VAD:
      - Acts as a **safety net** and observability layer.
      - Must not aggressively override client decisions except in clearly misbehaving cases (e.g. extremely long continuous speech).

---

## Build vs Use Existing Library (Client-Side VAD Options)

The table below summarizes the main options for implementing client‑side VAD.

```text
+----------------------+----------------------------+----------------------------+
| Dimension            | Build In-House VAD         | Use Existing VAD Library   |
+----------------------+----------------------------+----------------------------+
| Approach             | Implement simple energy /  | Integrate a pre-built VAD  |
|                      | zero-crossing / spectral   | (JS/WASM model) designed   |
|                      | flux-based VAD in TS/JS    | for real-time speech.      |
|                      | using WebAudio / Worklets. |                            |
+----------------------+----------------------------+----------------------------+
| Bundle Size          | Very small (a few KB of    | Larger (100s of KB, poss.  |
|                      | code); no external models. | MB if model weights).      |
+----------------------+----------------------------+----------------------------+
| CPU Load             | Light; simple math over    | Higher; depends on model   |
|                      | 10–30ms frames.            | size and WASM perf.        |
+----------------------+----------------------------+----------------------------+
| Robustness in Noise  | Moderate; depends on hand- | Higher; trained on noisy   |
| & Varied Mics        | tuned thresholds and some  | data and optimized for     |
|                      | DSP heuristics.            | robustness.                |
+----------------------+----------------------------+----------------------------+
| Language Dependence  | Language-agnostic (energy- | Typically language-agnostic|
|                      | based) but may misclassify | but behavior depends on    |
|                      | certain non-speech sounds. | training data.             |
+----------------------+----------------------------+----------------------------+
| Tuning Flexibility   | Full control; thresholds   | Exposed parameters vary;   |
|                      | and hangover can be tuned  | may offer fewer hooks for  |
|                      | per tenant/agent.          | detailed tuning.           |
+----------------------+----------------------------+----------------------------+
| Maintenance          | Ongoing effort to improve  | Less DSP work but requires |
|                      | heuristics as real-world   | tracking upstream library   |
|                      | data accumulates.          | updates and security.      |
+----------------------+----------------------------+----------------------------+
| Licensing & CSP      | Internal code; no external | Must validate license,     |
|                      | dependencies; minimal CSP  | bundle legally, and avoid  |
|                      | impact.                    | remote script loads.       |
+----------------------+----------------------------+----------------------------+
| Debuggability        | Easy to instrument &       | Depends on library; may be |
|                      | reason about thresholds.   | more of a black box.       |
+----------------------+----------------------------+----------------------------+
| Time-to-Market       | Moderate; need to write,   | Potentially fast if we can |
|                      | tune, and test heuristics. | adopt a known-good library |
|                      |                            | that fits constraints.     |
+----------------------+----------------------------+----------------------------+
| Recommended For      | Initial rollout for        | Future enhancement when we |
| (AS-WS-3-9)          | v0.3.0: low bundle size,   | want maximum robustness in |
|                      | predictable behavior, easy | noisy environments, after  |
|                      | to ship quickly.           | validating perf & CSP.     |
+----------------------+----------------------------+----------------------------+
```

**Design decision for v0.3.0:**
- Start with a **minimal, in‑house VAD implementation**:
  - Lightweight, energy‑based detector with configurable thresholds and hangover.
  - Encapsulated in a dedicated module with a clear interface so we can **swap in a model‑based library** later if needed.
- During or after rollout, gather:
  - Metrics on “false starts” (detected speech where user was silent) and “early cuts” (speech truncated).
  - Performance data on CPU usage and frame throughput.
  - If we see systematic noise issues, we can evaluate an existing library behind the same VAD interface.

---

## Client-Side VAD vs Server-Side VAD (Askable WS) — Pros and Cons

The table below compares implementing VAD on the **user client/browser** vs on the **Askable WS server** just before sending the packet stream to Gemini.

```text
+--------------------------+-----------------------------------------+------------------------------------------+
| Dimension                | Client-Side VAD (Browser)              | Server-Side VAD (Askable WS Server)      |
+--------------------------+-----------------------------------------+------------------------------------------+
| Latency & Responsiveness| Best: detects speech start/end where   | Worse: only sees audio after network hop;|
|                          | audio is captured; avoids extra        | cannot remove the initial capture → WS   |
|                          | network-induced silence.               | latency from user perspective.           |
+--------------------------+-----------------------------------------+------------------------------------------+
| Bandwidth & Cost        | Can skip streaming pure silence,       | Still receives full audio from client;   |
|                          | reducing bytes over WS and into        | can choose not to forward silence to     |
|                          | Gemini.                                | Gemini but bandwidth from client→WS      |
|                          |                                       | remains high.                            |
+--------------------------+-----------------------------------------+------------------------------------------+
| UX Integration          | Directly powers UI feedback (mic       | No direct access to browser UI; can only |
|                          | state, “Listening…”, waveform) and     | influence turn boundaries and logging.   |
|                          | barge-in behavior.                     |                                          |
+--------------------------+-----------------------------------------+------------------------------------------+
| Consistency Across      | Behavior depends on browser, device,   | Central place for tuning; behavior       |
| Tenants & Devices       | and library version in widget bundle.   | consistent across all clients once audio |
|                          | Config can be normalized per tenant,   | reaches WS.                              |
|                          | but hardware variation remains.        |                                          |
+--------------------------+-----------------------------------------+------------------------------------------+
| Compute Location &      | Uses end-user CPU; scales naturally    | Uses WS server CPU; requires capacity    |
| Scalability             | with traffic (each client pays own CPU)| planning and profiling to avoid CPU      |
|                          | cost.                                  | bottlenecks at scale.                    |
+--------------------------+-----------------------------------------+------------------------------------------+
| Robustness to Mis-      | Misconfigured VAD can under-stream or  | Can provide a “second opinion” on audio  |
| configuration           | over-stream audio from one client.     | streams, catching extreme cases (e.g.    |
|                          |                                       | constant noise) and enforcing global     |
|                          |                                       | policies.                                |
+--------------------------+-----------------------------------------+------------------------------------------+
| Failure Modes           | If VAD fails, widget can fall back to  | If server VAD fails, we can still pass   |
|                          | streaming all audio or disable VAD for| through client VAD output or raw audio;  |
|                          | that session; impact is localized.    | impact is more centralized but easier to |
|                          |                                       | roll back.                               |
+--------------------------+-----------------------------------------+------------------------------------------+
| Observability & Tuning  | Harder to centrally log raw frames;    | Easier to collect metrics and logs at    |
|                          | can log VAD events via WS metadata.   | WS layer for all tenants (e.g. speech/   |
|                          |                                       | silence durations, VAD decisions).       |
+--------------------------+-----------------------------------------+------------------------------------------+
| Security & Privacy      | No extra data leaves device beyond     | Sees audio only after it has already     |
|                          | what we already send; no new endpoints| left the client; does not meaningfully   |
|                          | or third-party calls.                 | change privacy model vs today.           |
+--------------------------+-----------------------------------------+------------------------------------------+
| Backward Compatibility  | Requires updated widget; old widgets   | Can be added without changing clients;   |
|                          | still function without VAD features.  | can interpret legacy streams uniformly.  |
+--------------------------+-----------------------------------------+------------------------------------------+
| Role in AS-WS-3-9       | **Primary** — feature is specifically  | **Complementary** — optional guardrail / |
|                          | about client-side VAD for better UX   | sanity checker and compatibility layer.  |
|                          | and latency.                          |                                          |
+--------------------------+-----------------------------------------+------------------------------------------+
```

### Combined Strategy (Recommended)

- **Short term (v0.3.0)**
  - Implement **client-side VAD as the primary mechanism** for:
    - Turn boundary detection (speech start/end).
    - Controlling which frames are sent to WS/Gemini.
    - Driving widget UX (mic state, waveform, barge‑in).
  - Add **lightweight VAD-awareness on the WS server**:
    - Accept VAD metadata in WS messages (e.g. flags or markers).
    - Log speech/silence durations per session for observability.
    - Optionally enforce max continuous speech durations or silence timeouts.

- **Future**
  - If we identify strong reasons (e.g. noisy call centers, particular tenants) to add server‑side VAD:
    - Implement an **optional server‑side VAD module** in `askable-ws-server` that:
      - Operates on incoming streams when the client either:
        - Does not support VAD, or
        - Is explicitly configured to delegate VAD to server.
      - Can down‑sample and process audio with minimal CPU overhead or use a server‑side model if we can afford it.
    - Keep the same **logical contract**:
      - The WS server emits clear `speech_start`/`speech_end` events toward Gemini and downstream logic.
      - The client remains responsible for UI feedback, even if turn boundaries are resolved on the server.

---

## Server-side VAD adapter: options, interface, and switching

While client-side VAD remains primary for latency and UX, we will add a lightweight, optional server-side VAD behind a clean adapter so it can be enabled per agent when needed (abuse protection, legacy clients, noisy environments).

### Library options (indicative) vs in-built

- **In-built coarse VAD (energy/zero-crossing)**
  - Size: negligible (pure TS/JS).
  - CPU: very low.
  - Robustness: basic; works for coarse speech/silence windows and long/noisy silence.
  - Use when: minimal overhead is critical; as a default safety net.

- **Silero VAD (PyTorch/ONNX family; server-side)**
  - What: ML-based voice activity detector known for robust speech detection.
  - Integration patterns:
    - ONNX Runtime (Node native addon or WASM) with a Silero ONNX-exported model.
    - Python microservice (not preferred here) if Node integration is heavy.
  - Indicative sizes:
    - ONNX Runtime (node addon): multi‑MB.
    - Silero VAD model: ~1–5 MB (varies by export/quantization).
  - CPU/latency: higher than in-built; robust and language-agnostic.
  - Use when: you need more accurate VAD than energy-based, for specific tenants.

- **WebRTC VAD (C library bindings)**
  - What: Classic VAD used in WebRTC stacks; rule-based with multiple aggressiveness levels.
  - Sizes: native lib ~100–300 KB; Node addon package often ~200 KB–1 MB.
  - CPU: very low to low; good real-time characteristics.
  - Robustness: better than trivial energy detectors; not ML but well‑tuned for telephony speech.
  - Use when: you want a mature, low‑latency VAD with small footprint and no large ML runtimes.

Recommendation: default to **in-built coarse VAD** for general server-side safety; offer **WebRTC VAD** as a low-latency upgrade; reserve **Silero VAD (ONNX)** for select tenants that demand maximum detection quality and can tolerate extra CPU/memory.

### Config surface (server-side VAD)

Add to `vadConfig` (server subsection already introduced above):

```text
vadConfig: {
  mode: 'client' | 'server' | 'both' | 'off';
  server?: {
    enabled?: boolean;                 // enable server-side VAD
    backend?: 'builtin' | 'webrtc' | 'silero';
    aggressiveness?: 0 | 1 | 2 | 3;    // e.g., for WebRTC VAD
    minSpeechMs?: number;
    maxSilenceMs?: number;
    maxContinuousSpeechMs?: number;    // for guardrails/timeouts
    maxNoisySilenceMs?: number;
    maxCpuPerFrameMs?: number;         // soft budget per frame
  };
}
```

Defaults:
- `server.enabled = false` unless `mode` is `'server'` or `'both'`.
- `server.backend = 'builtin'` when enabled but unspecified.
- Conservative timing thresholds and CPU budget by default.

### TypeScript adapter interface (server-side VAD)

```ts
// apps/askable/src/lib/audio/vad/serverVad.ts
export interface ServerVadConfig {
  backend: 'builtin' | 'webrtc' | 'silero';
  aggressiveness?: 0 | 1 | 2 | 3;   // for WebRTC-style VAD
  minSpeechMs?: number;
  maxSilenceMs?: number;
  maxContinuousSpeechMs?: number;
  maxNoisySilenceMs?: number;
  maxCpuPerFrameMs?: number;
}

export type VadDecision = 'speech' | 'silence' | 'noisy_silence' | 'unknown';

export interface ServerVad {
  initialize(): Promise<void>;       // load models/binaries if needed
  processFrame(input: Float32Array): VadDecision; // 16 kHz mono, 10–20 ms
  reset?(): void;
  dispose?(): void;
}

export interface ServerVadFactory {
  create(config: ServerVadConfig): Promise<ServerVad>;
}
```

### Module layout (server-side VAD)

```text
apps/askable/src/lib/audio/vad/
  serverVad.ts             // Interfaces + backend selection
  builtinVad.ts            // Energy/zero-crossing coarse VAD
  webrtcVad.ts             // WebRTC VAD binding wrapper
  sileroVad.ts             // Silero (ONNX) VAD wrapper (optional)
  utils.ts                 // Framing, thresholds, hysteresis/hangover
```

### Backend selection logic (priority)
1. If `vadConfig.server.enabled !== true` → bypass server VAD.
2. Else:
   - If `backend='webrtc'` and binding loads → use WebRTC VAD.
   - Else if `backend='silero'` and ONNX runtime + model load → use Silero.
   - Else → use `builtin` coarse VAD.

If `mode='both'`, server VAD runs as a secondary safety/observability layer and must not aggressively override client VAD except for extreme guardrails (e.g., maxContinuousSpeechMs).

### Integration point in WS path
- On session start:
  - Resolve effective `vadConfig.server`.
  - If enabled, create `ServerVad` via factory and `initialize()`.
- For each audio frame:
  - Ensure 16 kHz mono `Float32Array`.
  - Call `processFrame`; use decisions to:
    - Log metrics (speech/silence/noisy_silence durations),
    - Enforce guardrails (timeouts, extreme continuous speech),
    - Optionally gate forwarding to Gemini only if client-side VAD is absent.

### Performance targets
- Frame: 10–20 ms @ 16 kHz mono.
- CPU:
  - Built-in, WebRTC VAD: << 1 ms/frame typical on WS hosts.
  - Silero (ONNX): higher; ensure within `maxCpuPerFrameMs`. Load model once per process; reuse across sessions.

---

## Design Choice and Rationale (Summary)

- **Primary VAD location:** Client/browser, inside the Askable widget audio capture pipeline, with VAD events controlling:
  - When audio frames are sent to `askable-ws-server`.
  - How the widget indicates listening/processing states and supports barge‑in.
- **Two VAD types:**
  - **Client-side VAD (complete):** Fine‑grained speech start/end detection, UX integration, and gating of audio frames before they leave the browser.
  - **Server-side VAD (pluggable backends):** Low‑cost, approximate detection by default (in-built), with optional upgrades (WebRTC VAD or Silero/ONNX) for tenants needing higher robustness; used for abuse detection, timeouts, and observability and, where clients lack VAD, for coarse gating.
- **Feature flag + agent config:**
  - Global `ASKABLE_VAD_ENABLED` controls whether VAD is active at all.
  - Per-agent `vadConfig.mode` (`'client' | 'server' | 'both' | 'off'`) and nested settings determine which VAD paths are enabled.
  - **Default:** `vadConfig.mode='client'` (client-side VAD enabled by default), with server-side VAD opt‑in per agent.
- **Implementation for v0.3.0:** Start with:
  - A **minimal, in‑house client-side VAD**, implemented as a small, configurable module under shared UI/audio utilities.
  - A **coarse, low‑overhead server-side VAD helper** integrated into the WS website protocol handler, behind the same feature flag and per-agent config.
- **Why this design:** It:
  - Maximizes **user‑perceived responsiveness** by acting where audio is captured.
  - Adds **server-side safety and observability** without turning WS into a heavy DSP engine.
  - Keeps **bundle size and CPU cost controlled** while leaving space to upgrade both client- and server-side VAD in future versions.
- **Why this design:** It:
  - Maximizes **user‑perceived responsiveness** by acting where audio is captured.
  - Keeps **bundle size and CPU cost controlled** for v0.3.0 while leaving space to upgrade to more sophisticated VAD later.
  - Respects the existing WS/Gemini integration while making the pipeline richer and more tunable for multi‑tenant, multi‑device scenarios.

