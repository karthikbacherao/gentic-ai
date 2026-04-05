# Exotel telephony: 24 kHz support with minimal resampling (future release)

**Status:** Planned — implement in a future release.  
**Scope:** WebSocket Exotel (telephony) path in Askable, not the browser widget (`askable-ws` / website protocol).

Related context: `exotel-call-timeline.md`.

---

## Policy: default sample rate

When `sample-rate` / `sampleRate` is **absent**, keep the existing default: **8000 Hz**. Do **not** change `get-vapi-url`, `ws-server.js`, `voice-proxy.js`, or `handleExotelConnection` defaults to 24000.

Callers that want 24 kHz must pass **`sample-rate=24000`** (or equivalent) and configure **Exotel** for the matching PCM rate. Session storage already persists `sampleRate` from `get-vapi-url` for cases where the WebSocket URL loses query parameters.

---

## Goals (when 24 kHz is negotiated)

1. **Uplink (Exotel → Gemini):** If `finalSampleRate === 24000`, send PCM to Gemini at **24 kHz** with matching `audio/pcm;rate=24000` — **no** downsample to 16 kHz. (Today, code may still target 16 kHz for Gemini even at 24 kHz Exotel.)
2. **Downlink (Gemini → Exotel buffer → wire):** Internal pipeline uses a **24 kHz** buffer before converting to Exotel’s rate. When Exotel’s target is **24000**, **`resampleAudio24kToTarget`** should **not** run `resample(24000 → 24000)` — return the base64 PCM **unchanged** when `targetSampleRate === 24000`.
3. **Telemetry:** Any log or metric that assumes **8 kHz** byte rate for queue duration (e.g. `8000 * 2`) should use **`finalSampleRate`** so 16 kHz / 24 kHz calls are not misreported.

---

## Background

- Valid Exotel rates: **8000, 16000, 24000** (session, WS server, `handleExotelConnection`).
- **Default when unspecified:** **8000** — unchanged by this work.
- **24 kHz pain point:** Uplink historically forced **16 kHz** into Gemini even when Exotel sent **24 kHz**, causing unnecessary downsampling. Gemini accepts **16 kHz and 24 kHz**.
- **Downlink:** `resampleAudio24kToTarget` converts **24 kHz** buffer PCM to Exotel’s rate; when that rate is **24 kHz**, identity resampling is wasteful and can be skipped.

---

## Changes to implement

### 1. Gemini uplink — passthrough at 16 kHz and 24 kHz; upsample only from 8 kHz

**File:** `apps/askable/src/lib/websocket/protocols/exotel-handler.ts` (incoming Exotel audio → `geminiConnection.sendAudio`).

- Set **`geminiTargetRate = finalSampleRate === 8000 ? 16000 : finalSampleRate`** (8 kHz Exotel → 16 kHz for Gemini; 16 kHz and 24 kHz Exotel → same rate as Exotel).
- If `finalSampleRate === geminiTargetRate` → pass `audioPayload` through unchanged.
- If `finalSampleRate === 8000` → keep **`resampleAudio8kTo16k`** (or equivalent) to 16 kHz.
- Else → fallback for unexpected rates (should not occur if validation is strict).

- **`sendAudio(geminiAudio, geminiTargetRate)`** so MIME `rate=` matches the payload.

This **minimizes resampling** on the uplink for 24 kHz calls and avoids spurious **down**sampling.

### 2. `resampleAudio24kToTarget` — no-op when target is 24 kHz

**File:** same `exotel-handler.ts`.

- After normalizing to an even byte length (existing odd-byte handling), if **`targetSampleRate === 24000`**, **`return base64Audio`** (input is already 24 kHz PCM aligned with the buffer).
- Document in the function JSDoc that **24 kHz → 24 kHz** is a pass-through.

This avoids redundant **identity** resampling on the downlink when Exotel is at 24 kHz.

### 3. Optional — downlink 16 kHz Gemini output when Exotel is 24 kHz

When Exotel is **24 kHz** but Gemini returns **16 kHz** audio (MIME `rate=16000`), the handler may **upsample 16 → 24 kHz** for the internal buffer (simple interpolation). That upsample exists so the buffer stays 24 kHz before `resampleAudio24kToTarget`. A future optimization is to feed **16 kHz** through a path that **resamples once** to 24 kHz Exotel wire format, or to negotiate Gemini output at **24 kHz** when the session is 24 kHz — **out of scope** unless product asks for it; listing here for completeness.

### 4. Telemetry — dynamic sample rate in logs

**File:** `exotel-handler.ts` (search for hardcoded **8000** in duration / queue-size calculations tied to Exotel output).

- Replace fixed **8000** with **`finalSampleRate`** (or the effective output rate) where the log is meant to describe **current** stream rate.

---

## External / operations (24 kHz)

- **Exotel** stream / Voicebot must use **PCM at 24 kHz** when the WebSocket URL includes **`sample-rate=24000`** (or stored session rate). Mismatch between carrier configuration and negotiated rate will sound wrong.

---

## Testing checklist

1. **8 kHz default:** Request `get-vapi-url` **without** `sample-rate` → session and behavior still reflect **8000** default (existing tests).
2. **24 kHz explicit:** `sample-rate=24000` end-to-end → logs show `finalSampleRate: 24000`, uplink does not downsample Exotel 24 kHz to 16 kHz for Gemini, downlink does not identity-resample 24→24 in `resampleAudio24kToTarget`.
3. **16 kHz and 8 kHz explicit:** `16000` and `8000` still behave as today (8 k → 16 k for Gemini on uplink).

---

## Rollback

Revert only the commits that touch **exotel-handler.ts** (and any tests added for 24 kHz passthrough). Default **8000** behavior is unaffected if those defaults were never changed.

---

## References

- `handleExotelConnection`, `finalSampleRate`, incoming audio → `geminiConnection.sendAudio`.
- `resampleAudio24kToTarget`.
- `apps/askable/src/lib/websocket/protocols/gemini-connection.ts` — `sendAudio` / `mime_type: audio/pcm;rate=…`.
