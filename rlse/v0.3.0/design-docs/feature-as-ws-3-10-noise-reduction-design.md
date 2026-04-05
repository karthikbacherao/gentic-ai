## Design: AS-WS-3-10 — Server-Side Noise Reduction for Askable WS

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** ✅ **Complete (v0.3.0)** (widget roadmap: **`AS-WIDGET-3-10`**)

---

## Summary

**Feature ID:** `AS-WS-3-10` — Server-Side Noise Cancellation/Reduction (RNN)

This design introduces **server-side noise reduction** for Askable’s WS pipeline so that background noise is reduced on the **Askable WS server** before audio is proxied to Gemini, improving recognition quality and robustness, especially for clients that do not support local noise reduction.  
We implement a **lightweight RNN-based denoising stage** on `askable-ws-server`, using existing open-source libraries or bindings, and keep its CPU and latency footprint controlled via down-sampling, simple buffering, and conservative configuration defaults.  
Noise reduction is **configurable per agent/tenant and globally feature-flagged**, and is designed to work **alongside AS-WS-3-9’s VAD** (which primarily runs on the client) without breaking existing clients or exceeding v0.3.0 performance budgets.

---

## Considerations

- **User experience and recognition quality**
  - Today, the widget (and other WS clients) may send relatively raw microphone audio (beyond browser or device built-ins) over WS to `askable-ws-server`, which forwards to Gemini.
  - In noisy environments (shops, call centers, open offices), upstream recognition quality degrades due to:
    - Constant background hum or fan noise.
    - Intermittent noise (other voices, keyboard, traffic).
  - A server-side noise reduction pass that:
    - Suppresses stationary/background noise, and
    - Preserves speech intelligibility
    should reduce recognizer confusion and improve user-perceived quality.

- **Where to run noise reduction**
  - **Primary location — Askable WS server (target for AS-WS-3-10)**
    - Pros:
      - Central point to **improve audio quality** for all WS clients (including older widgets and telephony bridges) without requiring client updates.
      - Uniform, tenant-configurable behavior that can be tuned and rolled back centrally.
    - Cons and mitigations:
      - Denoising consumes CPU on the WS server:
        - We mitigate by using a **small RNN model**, down-sampling to 16 kHz mono, and limiting frame sizes.
        - We gate enablement behind **agent-level config** and a global feature flag so only selected agents use it.
      - Adds some processing latency:
        - We target **frame-by-frame, streaming denoising** with small internal buffers (e.g. 20–40 ms) to keep end-to-end latency within acceptable limits for real-time conversation.
  - **Client/browser side**
    - Out of scope for AS-WS-3-10; any client-side NR is considered independent (e.g. OS or browser built-ins). This feature assumes some clients may be noisy and compensates on the server.

- **Build vs use an existing noise reduction library (server-side)**
  - **Build basic in-house denoiser**
    - Implement spectral subtraction / Wiener-like filters with Node-compatible DSP (e.g. FFT-based).
    - Easy to reason about, but:
      - Limited robustness in highly variable noise or telephony-like environments.
      - More engineering needed to avoid artifacts (musical noise, speech distortion), plus ongoing maintenance.
  - **Use an existing RNN-based / ML denoiser (preferred, subject to constraints)**
    - Use a **small RNN denoiser** integrated via:
      - Native bindings (e.g. C/C++ or Rust addon exposing RNNoise-like APIs) or
      - A Node-compatible WASM runtime.
    - Pros:
      - Better performance in real-world noisy environments.
      - Already tuned for speech vs noise separation, especially for voice-band signals.
    - Cons:
      - Requires packaging model weights and possibly native modules or WASM binaries.
      - Must be validated for license, CPU usage, and operational complexity (deploying native/WASM artifacts).

- **Interaction with VAD (AS-WS-3-9)**
  - VAD primarily runs on the client (per AS-WS-3-9), while **server-side NR**:
    - Receives whatever audio the client sends (possibly already VAD-gated).
    - Cleans it **before** forwarding to Gemini.
  - Ordering on the server path:
    - **Preferred path:** Client capture + VAD → WS → server-side NR (AS-WS-3-10) → Gemini.
  - We must:
    - Preserve client-side VAD semantics (speech_start/speech_end) even when NR is applied on the server.
    - Allow AS-WS-3-10 to be disabled per agent even if client-side VAD is enabled, and vice versa.

- **Multi-tenant configuration**
  - Noise reduction parameters should be configurable per agent/tenant on the server, for example:
    - On/off and algorithm choice (RNN vs disabled).
    - Aggressiveness profile (`low`/`medium`/`high`).
    - Whether to prefer “speech preservation” over maximum noise suppression.
  - Defaults must be **safe and conservative** to:
    - Avoid distorting speech across a wide variety of microphones and channels.
    - Allow easy rollback if a tenant reports issues (by flipping config to disable NR).

- **Performance, CPU, and latency**
  - Target:
    - Per-frame processing overhead low enough to keep **end-to-end WS latency** within real-time budgets.
    - Basic reference: 10–30 ms frames processed well under real-time on WS hosts provisioned for voice workloads.
  - We must:
    - Support **feature flag + agent-level disablement** so only selected agents pay NR cost.
    - Allow **bypassing NR** quickly for debugging or incident response.

- **Security and privacy**
  - Noise reduction runs **entirely on Askable WS servers**, using audio already being proxied to Gemini.
  - Libraries/models must be:
    - Self-hosted; no external cloud calls from the WS server.
    - Carefully vetted for licensing and supply-chain risk (e.g. vendored RNNoise model, audited bindings).

---

## Feature Flag and Configuration Model

Noise reduction uses a similar control surface to AS-WS-3-9 VAD, but **is applied on the server** and can be rolled out independently per agent.

### Global feature flag

- Introduce a **runtime feature flag** (conceptually `ASKABLE_SERVER_NOISE_REDUCTION_ENABLED`) that:
  - When **false**:
    - Disables all **server-side** noise reduction behavior (no denoising, no extra NR CPU).
    - Audio path behaves as today (server simply forwards audio to Gemini).
  - When **true**:
    - Enables server-side noise reduction per-agent based on configuration.

### Agent-level configuration (per tenant/agent)

- Extend agent configuration with a **server noise reduction config** block, conceptually:

```text
serverNoiseReductionConfig: {
  enabled?: boolean;                 // default false; opt-in per agent
  algorithm?: 'rnn';                 // v0.3.0: RNN-only; DSP fallback is "disabled"
  profile?: 'low' | 'medium' | 'high'; // aggressiveness vs speech preservation
  preserveBrightness?: boolean;      // bias toward clearer consonants vs max NR
  maxCpuPerFrameMs?: number;         // soft budget for NR per frame
}
```

- **Defaults (when `serverNoiseReductionConfig` is missing):**
  - `enabled`: defaults to `false` even when the global flag is on; agents must **opt in**.
  - `algorithm`: defaults to `'rnn'` when NR is enabled and the RNN backend is available.
  - `profile`: defaults to `'low'` or `'medium'` (exact default to be chosen in implementation) to avoid over-aggressive suppression.
  - `maxCpuPerFrameMs`: default soft budget derived from WS sizing (e.g. a small fraction of frame duration).

### Effective behavior matrix

```text
+------------------------------------------+-------------------------------+---------------------------------------------+
| ASKABLE_SERVER_NOISE_REDUCTION_ENABLED   | serverNoiseReductionConfig    | Effective behavior                           |
+------------------------------------------+-------------------------------+---------------------------------------------+
| false                                    | any                           | Server-side NR fully disabled.              |
| true                                     | missing or enabled=false      | No server NR; WS forwards raw client audio. |
| true                                     | enabled=true                  | Server-side RNN NR enabled with specified   |
|                                          |                               | profile and CPU budget.                     |
+------------------------------------------+-------------------------------+---------------------------------------------+
```

---

## Connection and Data Flow (ASCII Diagram)

The following diagram shows the connection and data flow with **server-side RNN noise reduction** and client-side VAD combined.

```text
                     +--------------------------------------------+
                     |              User Browser                  |
                     |     (Askable Widget + VAD only)            |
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
                        |  - Speech/silence decision   |
                        |  - Thresholds, hangover      |
                        +------------------------------+
                         |            |             |
          speech_start --+            |            +-- speech_end
                         |            |                events to UI
                         v            |
              +-----------------------+-------------------------+
              |   Audio Streaming & Encoding Pipeline          |
              |   - Encode raw speech frames                   |
              |   - Attach VAD metadata in WS messages        |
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
                     |  - Receives raw audio + VAD metadata       |
                     |  - If server NR enabled for agent:         |
                     |      → Down-sample & frame audio           |
                     |      → Run RNN denoiser frame-by-frame     |
                     |      → Stream denoised audio to Gemini     |
                     |  - Else: forward raw audio to Gemini       |
                     |  - Track basic NR metrics (per session)    |
                     +--------------------------------------------+
                                      |
                                      |  Gemini WS (Multimodal Live)
                                      v
                     +--------------------------------------------+
                     |      Gemini Multimodal Live (Upstream)    |
                     |  - Receives denoised / raw audio tokens   |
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
                     | - Uses VAD for UX & barge-in              |
                     | - Plays back agent audio                  |
                     +--------------------------------------------+
```

Key points:
- **Noise reduction** runs **only on the WS server**, after VAD-gated audio arrives from the client.
- The server can **enable or disable NR per agent** using `serverNoiseReductionConfig`.
- If NR is disabled (globally or for an agent), the path is identical to today (server simply forwards audio to Gemini).

---

## Implementation Options: Build vs Library (Server-Side RNN Noise Reduction)

```text
+----------------------+------------------------------+--------------------------------+
| Dimension            | Build In-House DSP NR        | Use Existing RNN-Based NR      |
+----------------------+------------------------------+--------------------------------+
| Approach             | Implement spectral-subtraction| Integrate a small speech       |
|                      | / Wiener-style NR with FFTs  | denoiser (e.g. RNNoise-like    |
|                      | in Node (native addon or JS).| model) via native or WASM API. |
+----------------------+------------------------------+--------------------------------+
| CPU Load             | Moderate; depends on FFT size| Typically optimized C/C++/Rust |
|                      | and quality; still significant| implementations; still must be |
|                      | tuning effort.               | budgeted per frame.            |
+----------------------+------------------------------+--------------------------------+
| Noise Robustness     | Good for stationary noise    | Better overall, especially for |
|                      | (fans, hum) but weaker for   | variable noise and competing   |
|                      | complex noise/voices.        | speech.                         |
+----------------------+------------------------------+--------------------------------+
| Engineering Effort   | High: design NR pipeline,    | Lower: reuse existing, battle- |
|                      | artifact handling, and tests.| tested NR logic; focus on glue.|
+----------------------+------------------------------+--------------------------------+
| Maintenance          | Ongoing DSP/NR expertise     | Track library/model updates;   |
|                      | required.                    | less custom DSP maintenance.   |
+----------------------+------------------------------+--------------------------------+
| Deployment           | Pure JS or native FFT code;  | Must package native module or  |
|                      | still need careful perf      | WASM binary; CI/CD must handle|
|                      | profiling.                   | building for target platforms. |
+----------------------+------------------------------+--------------------------------+
| Recommended For      | Fallback or where external   | **Primary choice for AS-WS-3-10** if a  |
| (AS-WS-3-10)         | libraries are disallowed.    | small, well-maintained library | 
|                      |                              | passes legal and perf review.  |
+----------------------+------------------------------+--------------------------------+
```

### Library options and recommendations (server-side)

At a high level, we expect to choose from three integration patterns:

- **RNN denoiser via C/C++ or Rust bindings**
  - Bind to a compact RNN-based denoiser (for example, an RNNoise-style model) compiled as a native module and exposed to Node:
    - Pros:
      - Excellent runtime performance (native code).
      - Mature DSP and NR behavior.
    - Cons:
      - Requires building and shipping native artifacts for each platform (Linux containers, macOS dev).
      - CI/CD and deployment complexity increase (node-gyp / Rust toolchain).

- **RNN denoiser via WASM**
  - Compile an RNN denoiser to WebAssembly and invoke it from Node:
    - Pros:
      - Portable across platforms.
      - Easier to sandbox and update.
    - Cons:
      - Slight overhead vs native; must verify that per-frame latency stays within `maxCpuPerFrameMs`.

- **Hosted or framework-based NR services**
  - Some audio stacks include NR as part of a broader telephony or media pipeline; for AS-WS-3-10 we avoid external services and prefer **self-hosted RNN implementations** for privacy and control.

**Recommendation for v0.3.0:**
- Use a **self-hosted RNN-based denoiser** integrated either via:
  - Native bindings (for production WS hosts running Linux), or
  - WASM (for portability if native bindings prove too heavy to maintain).
- Start with:
  - **Down-sampled mono 16 kHz frames**.
  - Conservative `profile` (`low` or `medium`) and a strict `maxCpuPerFrameMs` budget.
- Keep a **clean abstraction layer** in the WS code (`serverNoiseReductionConfig` + NR adapter) so:
  - We can swap between native and WASM implementations.
  - We can disable NR entirely per agent with a single config flip.

#### Concrete options and indicative sizes

- RNNoise core (C) + Native Node binding
  - Native lib: ~100–300 KB; model: ~80–100 KB; NPM (with binaries): ~200 KB–1 MB.
  - Lowest per-frame latency; best fit for real-time WS.
  - Requires native build pipeline or prebuilt binaries that match our stack.

- RNNoise-style WASM for Node
  - WASM: ~150–400 KB; wrapper: tens of KB; NPM: ~200–600 KB.
  - Portable, simpler deployment; small perf overhead vs native.
  - Ensure single-process initialization and frame pooling.

- Generic ML runtimes (ONNX/TensorFlow)
  - Multi-MB runtime + model; outside “lightweight” scope for v0.3.0.

#### Selection (prioritizing speech latency)

- Primary backend: **Native RNNoise binding**.  
- Fallback backend: **WASM RNNoise** (portable; enables quick rollout where native is infeasible).

---

## Adapter interface, module layout, and switching

### Goals
- One stable interface across backends (Native vs WASM).
- Runtime selection via env/config; per-agent enablement.
- Initialize once; reuse across sessions; respect CPU budgets.

### TypeScript adapter interface (proposed)

```ts
// apps/askable/src/lib/audio/nr/serverNoiseReducer.ts
export type NrProfile = 'low' | 'medium' | 'high';

export interface ServerNoiseReductionConfig {
  enabled: boolean;
  algorithm: 'rnn';
  profile?: NrProfile;
  preserveBrightness?: boolean;
  maxCpuPerFrameMs?: number;
}

export interface NoiseReducer {
  initialize(): Promise<void>;
  processFrame(input: Float32Array): Float32Array; // 16 kHz mono, 10–20 ms
  createSessionState?(): unknown;
  reset?(): void;
  dispose?(): void;
}

export interface NoiseReducerFactory {
  create(config: ServerNoiseReductionConfig): Promise<NoiseReducer>;
}
```

### Module layout (proposed)

```text
apps/askable/src/lib/audio/nr/
  serverNoiseReducer.ts     // Interfaces + backend selection (factory)
  nativeRnnoiseReducer.ts   // Native binding wrapper (preferred)
  wasmRnnoiseReducer.ts     // WASM wrapper (fallback)
  profiles.ts               // Map 'low'|'medium'|'high' to parameters
  utils.ts                  // Framing, down-sampling to 16 kHz, clamps
```

### Switching logic (priority)
1. If `ASKABLE_SERVER_NOISE_REDUCTION_ENABLED !== 'true'` → bypass NR.
2. If agent `serverNoiseReductionConfig.enabled !== true` → bypass NR.
3. Else:
   - If `ASKABLE_NR_BACKEND=native` and native loads → use Native.
   - Else if `ASKABLE_NR_BACKEND=wasm` or native fails → use WASM.
   - Else → log warning and bypass NR.

### Integration point (WS website path)
- On session start:
  - Resolve effective NR config (global flag + agent config).
  - Acquire `NoiseReducer` via factory; `initialize()` if needed.
- For each audio frame:
  - Convert to 16 kHz mono `Float32Array` (down-sample if needed).
  - Run `processFrame` and forward to Gemini.
  - If `processFrame` exceeds `maxCpuPerFrameMs` repeatedly, log and consider auto-disabling NR for the session.

### Profiles (indicative)
- `low`: minimal suppression; preserve consonant brightness; safest default.
- `medium`: balanced suppression vs quality; default when unspecified.
- `high`: aggressive suppression for very noisy cases; higher artifact risk.

### Performance targets
- Frame: 20 ms @ 16 kHz mono (320 samples).
- Native RNNoise: typically << 1 ms per frame; WASM slightly higher but within budget.
- Load model once per process; keep per-session state small.

---

## Combined Strategy and Rationale

- **Short term (v0.3.0)**
  - Implement **server-side RNN noise reduction** in `askable-ws-server`:
    - Add a small NR adapter module that:
      - Accepts 16 kHz mono frames.
      - Invokes the chosen RNN denoiser (native or WASM).
      - Respects `serverNoiseReductionConfig` (enabled, profile, CPU budget).
    - Integrate it in the **website WS path** (and optionally other WS paths) behind:
      - Global `ASKABLE_SERVER_NOISE_REDUCTION_ENABLED`, and
      - Per-agent `serverNoiseReductionConfig`.
  - Keep **client-side VAD** unchanged (AS-WS-3-9) and treat server NR as transparent to VAD semantics.

- **Future**
  - If needed, extend NR to:
    - Additional WS protocols (e.g. telephony bridges) with dedicated sizing and perf budgets.
    - Optional client-side NR as a separate feature, reusing some of the NR configuration concepts.

---

## Design Choice and Rationale (Summary)

- **Primary noise reduction location:** Askable WS server, placed in the WS audio pipeline **after client-side VAD** and before Gemini, so:
  - Existing clients (with or without VAD) can benefit from improved SNR.
  - We can enable or disable NR centrally per agent via `serverNoiseReductionConfig`.
- **Algorithms:** Prefer a **small, self-hosted RNN denoiser** accessed via a clean adapter, with:
  - Down-sampled 16 kHz mono audio.
  - Conservative default profiles to avoid noticeable artifacts.
  - A strict per-frame CPU budget (`maxCpuPerFrameMs`).
- **Control surface:**
  - Global `ASKABLE_SERVER_NOISE_REDUCTION_ENABLED` feature flag.
  - Per-agent `serverNoiseReductionConfig` (enabled, profile, algorithm).
  - NR is **opt-in per agent** even when the global flag is on, to control rollout.
- **Why this design:** It:
  - Improves recognition quality for noisy environments **without requiring widget changes**.
  - Keeps NR **lightweight and configurable**, aligning with v0.3.0’s performance goals.
  - Reuses the feature-flag + agent-level configuration pattern already established in AS-WS-3-9, making rollout and tenant-level tuning straightforward.

