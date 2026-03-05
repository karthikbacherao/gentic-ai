# Exotel call: unified timeline (get-vapi-url → agent speaking)

This document describes the **end-to-end path of one voice call**: from the moment Exotel requests the WebSocket URL (get-vapi-url) until the **first agent audio** is sent back to the caller. It helps debug latency and understand where time is spent.

- **T0** = get-vapi-url request received. All “Elapsed” values are from T0.
- **Timestamps** in this doc are **IST** (server log time).
- The timeline below reflects a **warm** WebSocket server (no cold-start). For **cold vs warm** behaviour, see the dedicated section.

---

## Phase 1: get-vapi-url (API)

Exotel calls `GET /api/exotel/get-vapi-url` with call params (From, To, CallSid, etc.) to obtain the WSS URL it will connect to. This runs on the **Next.js** app (e.g. askable.gentic.in).

| # | Timestamp (IST) | Elapsed | Event |
|---|-----------------|---------|--------|
| 1 | 08:42:17.999 | **0 ms** | **T0** – [exotel-vapi-url] VAPI URL request received |
| 2 | 08:42:18.314 | 315 ms | [phone-utils] Agent ID found for phone number |
| 3 | 08:42:19.667 | 1,668 ms | [exotel-vapi-url] Agent configuration retrieved |
| 4 | 08:42:19.668 | 1,669 ms | [exotel-vapi-url] Creating session directly |
| 5 | 08:42:19.971 | 1,972 ms | [exotel-vapi-url] Sample rate stored in session |
| 6 | 08:42:19.972 | **1,973 ms** | **get-vapi-url response sent** – Session created, WSS URL generated |
| 7 | 08:42:20.589 | 2,590 ms | [phone-utils] Call SID to phone mapping stored *(background)* |

**What’s happening**

- **Steps 1–2:** Request hits the API; we resolve which agent (siteId) to use from the caller’s phone number (Redis lookup: `exotel:phone:agent:{from}`). ~315 ms here is typically Redis/network.
- **Steps 3–4:** We load **agent config** from the database (`getAgentConfigBySiteId`). This is usually the **slowest part** of get-vapi-url (~1.35 s in this trace) due to DB/Prisma.
- **Steps 4–6:** We build the session (system prompt, model, sample rate, handoff config), **store the session in Redis** (so the WebSocket server can look it up), and return the WSS URL (e.g. `wss://askable-ws.gentic.in/api/voice/ws/{sessionId}/{callSid}/{from}`). Exotel will connect to this URL; it may strip query params, so we store `sampleRate` in the session.
- **Step 7:** Call SID → phone mapping is written to Redis in the **background** (fire-and-forget). It does not block the response; the log can appear ~600 ms later.

| Rank | Operation | Estimated time | Notes |
|------|-----------|----------------|--------|
| 1 | **Agent config (DB)** – `getAgentConfigBySiteId(siteId)` | **~1,350 ms** | Step 2→3 (18.314 → 19.667). Prisma/DB round-trip; often the dominant cost. |
| 2 | **Session build + Redis write** – `buildFullSystemPrompt`, `storeSession` | **~300 ms** | Step 4→5 (19.668 → 19.971). Prompt build + one Redis `set` for session. |
| 3 | **Phone → agent lookup (Redis)** – `getAgentIdFromPhoneNumber(from)` | **~315 ms** | Step 1→2 (17.999 → 18.314). Single Redis read. |

**Why these are slow and how to improve (Phase 1)**

- **Agent config (DB) – ~1,350 ms (too slow)**
  - **Why it’s this high:** This is a single Prisma query, but ~1.35 s suggests either (a) the database is in a different region/zone, (b) connection pool warm‑up / TLS handshake on first use, or (c) a heavy query (large row, joins, or missing index). For an in‑zone DB read you should expect **5–10 ms**, and even with some overhead it should be **≪ 300 ms**.
  - **How to speed up:**
    - Ensure the DB instance is in the **same GCP region/zone** as the Next.js service.
    - Verify `getAgentConfigBySiteId` is backed by an **index on `siteId`** and only selects needed columns (avoid `SELECT *` on very wide rows like long prompts).
    - Keep a **small, in‑memory or Redis cache** of agent configs keyed by `siteId` (e.g. 30–120 s TTL), so most calls are cache hits instead of DB reads.
    - Warm the Prisma client and connection pool at startup so the first call does not pay pool/TLS setup cost.

- **Session build + Redis write – ~300 ms**
  - **Why it’s this high:** `buildFullSystemPrompt` concatenates/expands a long prompt (~16k chars) and `storeSession` does a JSON serialize + Redis `SET`. The pure CPU work should be small; the main cost is likely **network RTT to Redis**. For a same‑region managed Redis (e.g. Upstash or Memorystore) you’d expect **single‑digit ms** for the `SET`, not hundreds.
  - **How to speed up:**
    - Keep the Redis instance in the **same region** as the app, and avoid cross‑region Upstash endpoints.
    - Reuse a **single Redis client** (already done here) and avoid per‑request client creation.
    - Optionally **precompute and cache** the enhanced system prompt with the agent config (e.g. store it in the agentConfig row or in Redis), so each call does less string work.

- **Phone → agent lookup (Redis) – ~315 ms (too slow)**
  - **Why it’s this high:** This should be a simple Redis `GET` on a small key, which should normally take **~5 ms** in the same zone. ~315 ms suggests cross‑region latency, cold DNS/TLS, transient network slowness, or that this log is also covering some extra overhead (e.g. logging/JSON).
  - **How to speed up:**
    - Ensure the **phone‑mapping Redis** endpoint is the same regional Upstash instance as other WS state (or at least same region as the app).
    - Consider **co‑locating** the phone mapping with agent config (e.g. same Redis DB or same app cache layer) to avoid extra network hops.
    - Cache the mapping in memory for a short TTL during high‑throughput periods (ATC calls from the same numbers).

**Phase 1 total:** **~1.97 s**

---

## Phase 2: Exotel connects to WebSocket server

Exotel receives the WSS URL and opens a WebSocket to the **standalone WS server** (e.g. askable-ws.gentic.in, often a separate process/port). The server looks up the session, routes to the Exotel protocol handler, and connects to Gemini.

| # | Timestamp (IST) | Elapsed | Event |
|---|-----------------|---------|--------|
| 8 | 08:42:20.617 | 2,618 ms | **WS GET received** (Exotel hits WSS URL; upgrade request) |
| 9 | 08:42:20.631 | 2,632 ms | [ws-server] WebSocket connection received, path parsed, query params |
| 10 | 08:42:20.632 | 2,633 ms | [ws-server] Looking up session |
| 11 | 08:42:20.953 | 2,954 ms | [ws-server] WebSocket connection established (setupTimeMs: 322) |
| 12 | 08:42:20.953 | 2,954 ms | [ws-server] Calling handleClientConnection; [voice-proxy] Client connected |
| 13 | 08:42:21.253 | 3,254 ms | [voice-proxy] Routing to Exotel handler |
| 14 | 08:42:21.254 | 3,255 ms | [exotel-protocol] Connection handler initialized; Session available, initializing Gemini |
| 15 | 08:42:21.254 | 3,255 ms | [exotel-protocol] Enabled tools; [gemini-connection] Creating WebSocket connection |
| 16 | 08:42:21.264 | 3,265 ms | [exotel-protocol] Message handler registered; [ws-server] handleClientConnection completed (totalTimeMs: 634) |
| 17 | 08:42:21.288 | 3,289 ms | [gemini-connection] WebSocket connection opened (GEMINI_CONNECTED) |
| 18 | 08:42:21.290 | 3,291 ms | [gemini-connection] Setup message sent (model, systemPrompt 16264 chars) |
| 19 | 08:42:21.291 | 3,292 ms | [exotel-protocol] RAW MESSAGE RECEIVED – message 1 (**start** event) |
| 20 | 08:42:21.292 | 3,293 ms | [exotel-protocol] EVENT SUMMARY (first 1 messages) |

**What’s happening**

- **Steps 8–10:** The WS server accepts the HTTP upgrade, parses path (sessionId, callSid, from), and **looks up the session in Redis** (same key as stored in Phase 1). The **322 ms** “setupTimeMs” is mainly this Redis lookup plus any connection/parsing overhead.
- **Steps 11–13:** `handleClientConnection` runs (voice-proxy). It detects protocol `exotel`, requires the Exotel handler (JS wrapper), and routes to it. In a **warm** run the handler is already loaded; in a **cold** run the first time here triggers TypeScript module loading (see Cold vs warm boot).
- **Steps 14–16:** The Exotel handler initializes (session, sample rate, tools), then **opens a WebSocket to Gemini** (generativelanguage.googleapis.com). The handler registers the message listener and returns; “handleClientConnection completed” (634 ms from WS established) means the Exotel connection is ready to receive Exotel messages.
- **Steps 17–18:** Gemini’s WebSocket opens quickly (~24 ms); we send the **setup** message (model, system prompt, voice, tools). After this, Gemini is ready for realtime input.
- **Steps 19–20:** Exotel sends its first message: **start** (stream_sid, call_sid, media_format, etc.). We log it and continue; media chunks will follow.

| Rank | Operation | Estimated time | Notes |
|------|-----------|----------------|--------|
| 1 | **Session lookup (Redis)** – `getSession(sessionId)` on WS server | **~320 ms** | Step 9→11 (20.632 → 20.953); “setupTimeMs: 322”. Single Redis read. |
| 2 | **Handler init + Gemini connect** – require handler, Exotel init, create Gemini WebSocket | **~310 ms** | Step 11→16 (20.953 → 21.264). Routing, handler setup, `new WebSocket` to Gemini (no TS load in warm run). |
| 3 | **Gemini WebSocket open** – TCP + TLS + handshake | **~24 ms** | Step 15→17 (21.254 → 21.288). Connection to generativelanguage.googleapis.com. |

**Why these are slow and how to improve (Phase 2)**

- **Session lookup (Redis) – ~320 ms (too slow)**
  - **Why it’s this high:** This is another single Redis `GET` (`getSession`). For a same‑region Redis you’d expect **~5 ms** or less, not 300+ ms. The “setupTimeMs: 322” suggests this window includes both the Redis round‑trip and some HTTP upgrade bookkeeping, but the dominant cost is still likely **network distance** to Redis.
  - **How to speed up:**
    - Put the WS server and Redis in the **same region/zone** and avoid public‑internet hops; if using Upstash, pick a region as close as possible to the WS runtime.
    - Consider **caching the session in memory** for a short time keyed by `sessionId`, since each call will hit `getSession` exactly once near call start.
    - Avoid doing any extra CPU‑heavy work in the same code path as `getSession` (e.g. large JSON parsing or expensive logging) so this window is dominated purely by the Redis RTT.

- **Handler init + Gemini connect – ~310 ms**
  - **Why it’s this high:** This includes routing to the Exotel handler, checking session fields, enabling tools, and creating the Gemini WebSocket. The code path is doing a fair amount of logging and configuration assembly before actually issuing the outbound TCP connect. 300 ms here is acceptable but could be reduced.
  - **How to speed up:**
    - **Trim logging** in this hot path (or lower log level in production) so JSON serialization doesn’t become noticeable at scale.
    - Lazily initialize or memoize any heavy structures (e.g. tools arrays) that don’t change per call, instead of recomputing them fully each time.
    - Ensure DNS for `generativelanguage.googleapis.com` is cached and your runtime has **good egress** to Google APIs from the same region.

- **Gemini WebSocket open – ~24 ms**
  - **Why it’s this high:** This is already very fast for a TLS WebSocket handshake to an external service and is well within expectations.
  - **How to speed up:** There’s little practical gain here. Just keep the Gemini API in a nearby region and avoid unnecessary proxies that add latency.

**Phase 2 total (URL response → Exotel start event):** **~1.32 s** (19.972 → 21.292)

---

## Phase 3: Exotel media → Gemini; Gemini → first agent audio to Exotel

Exotel sends **media** events (base64 audio). We resample if needed, send audio to Gemini, and when Gemini replies with **modelTurn** containing audio, we down-sample to Exotel’s format and send chunks to Exotel. The **first** such chunk to Exotel is “agent starts speaking.”

| # | Timestamp (IST) | Elapsed | Event |
|---|-----------------|---------|--------|
| 21 | 08:42:21.451 – 21.633 | ~3.45–3.63 s | [exotel-protocol] Audio processing, EVENT SUMMARY (first 5–7 messages: start + media) |
| 22 | 08:42:22.635 | 4,636 ms | [exotel-protocol] Audio sent to Gemini successfully (message 50) |
| 23 | 08:42:22.642 – 22.645 | ~4.64 s | [gemini-connection] Audio sent to Gemini (batch of chunks) |
| 24 | 08:42:22.646 | **4,647 ms** | **[exotel-protocol] SENDING AUDIO CHUNK TO EXOTEL** – chunk 2, sequenceNumber 1, 3200 bytes |
| 25 | 08:42:22.646 | **4,647 ms** | **[exotel-protocol] Audio chunk sent successfully** → **agent first audio to caller** |
| 26 | 08:42:22.647 | 4,648 ms | [gemini-connection] Parsing message structure; Processing parts (modelTurn, inlineData audio) |

**What’s happening**

- **Step 21:** We receive **start** and several **media** messages; audio is buffered/resampled and sent to Gemini. EVENT SUMMARY logs show message counts (start=1, media=4, 5, 6, 7…).
- **Steps 22–23:** Many media messages have been sent to Gemini (e.g. message 50). Gemini is processing the stream and will eventually send a **serverContent** with **modelTurn.parts** containing **inlineData** (audio).
- **Steps 24–25:** We receive Gemini’s first audio (24 kHz PCM from the model). We downsample to 16 kHz for Exotel, chunk to Exotel’s requirements (e.g. 3200 bytes, 100 ms), and send the **first chunk to Exotel**. That is the moment the **agent starts speaking** from the caller’s perspective.
- **Step 26:** The same Gemini message is parsed (modelTurn, parts with mimeType/data); this log can appear in the same millisecond as the send.

| Rank | Operation | Estimated time | Notes |
|------|-----------|----------------|--------|
| 1 | **Gemini model (audio → first reply)** – process stream, run model, return first audio | **~1.0–1.2 s** | Bulk of 21.292 → 22.635. Time from Exotel start + early media until Gemini sends first `modelTurn` with audio. Model and network dependent. |
| 2 | **Exotel media → us → Gemini** – receive ~50 media messages, resample/buffer, send to Gemini | **~150–250 ms** | Overlap with above. Network + our processing; Exotel sends at ~20 ms/chunk, we forward; some time is “wait for enough audio” before model responds. |
| 3 | **Gemini response → Exotel** – parse modelTurn, downsample 24k→16k, chunk, send first chunk to Exotel | **~11 ms** | Step 22→24 (22.635 → 22.646). In-process; small. |

**Why these are slow and how to improve (Phase 3)**

- **Gemini model (audio → first reply) – ~1.0–1.2 s**
  - **Why it’s this high:** This span covers the model **listening, detecting end of user’s first phrase, running the native‑audio model, and streaming back the first audio**. For a realtime model this 1.0–1.2 s is reasonable: part of it is **network latency** to Google and back, and part is the **model’s inference time** and internal VAD/segmenting.
  - **How to speed up:**
    - Ensure you are using the **lowest‑latency Gemini region** available from your GCP region and a realtime‑optimised model (which you already are with native audio preview).
    - Tweak **silence / activity detection** so the model doesn’t wait for excessive silence before responding (shorter end‑of‑speech thresholds can reduce first‑token latency at the cost of occasionally cutting users off).
    - Keep prompts as **lean as possible**: very long system prompts can slightly increase model latency.

- **Exotel media → us → Gemini – ~150–250 ms**
  - **Why it’s this high:** Exotel sends 16 kHz PCM chunks at a fixed rate (e.g. 100 ms of audio per message). We must **receive, optionally resample, buffer, and forward** enough audio for Gemini to act. Part of this time is unavoidable “user speaking time,” but extra delay can come from network hops and per‑chunk processing.
  - **How to speed up:**
    - Avoid heavy logging on **every media message** (especially large JSON dumps); keep per‑chunk logs at `debug`/`trace` and disabled in production.
    - Keep Exotel, WS server, and Gemini‑calling backend **in the same or nearby regions** to reduce RTT on each hop.
    - Make sure resampling paths are efficient and only engaged when necessary (in this trace, 16k→16k is already “no resampling needed,” which is ideal).

- **Gemini response → Exotel – ~11 ms**
  - **Why it’s this high:** This is already very small and is dominated by in‑process work: parsing one Gemini message, downsampling 24 kHz → 16 kHz, slicing into a 3200‑byte chunk, and sending over the open WebSocket to Exotel.
  - **How to speed up:** There’s no meaningful gain to chase here; just avoid unnecessary synchronous logging or heavy JSON serialization on this path.

**Phase 3 (Exotel start → first agent audio to Exotel):** **~1.35 s** (21.292 → 22.646)

---

## Summary

| Segment | Start | End | Duration |
|--------|--------|-----|----------|
| get-vapi-url (request → response) | 08:42:17.999 | 08:42:19.972 | **1.97 s** |
| Exotel WS request → WS established | 08:42:20.617 | 08:42:20.953 | **0.34 s** (322 ms setup) |
| handleClientConnection (routing + Gemini connect) | 08:42:20.953 | 08:42:21.264 | **0.31 s** (634 ms total from WS established) |
| Gemini WS open + setup sent | 08:42:21.264 | 08:42:21.290 | **~26 ms** |
| Exotel start event received | 08:42:21.291 | — | — |
| Exotel media → Gemini (up to message 50) | 08:42:21.292 | 08:42:22.635 | **~1.34 s** |
| Gemini first audio → sent to Exotel | 08:42:22.635 | 08:42:22.646 | **~11 ms** |
| **T0 → agent first audio to Exotel** | 08:42:17.999 | **08:42:22.646** | **4.65 s** |

---

## Cold vs warm boot (WebSocket server)

The timeline above is from a **warm** run: the WS server process had already loaded the Exotel TypeScript path (via the JS wrapper and ts-node). The first Exotel connection in a **new** process (or after a deploy/restart) can be much slower.

### Warm boot (this document’s timeline)

- **When:** Same Node process has already handled at least one Exotel connection, so TypeScript modules (exotel-handler.ts, gemini-connection.ts, logger, agentConfig, session-storage, system-prompt, etc.) are already compiled and cached by ts-node.
- **Effect:** No extra delay between “Routing to Exotel handler” and “Connection handler initialized.” You see ~300 ms from “Client connected” to “Message handler registered” (session + Gemini connect only).
- **Typical T0 → agent speaking:** **~4.5–5.5 s** (as in this trace: **4.65 s**).

### Cold boot (first Exotel connection in the process)

- **When:** First time the WS server handles an Exotel connection in this process (e.g. first call after deploy, or scale-from-zero on Cloud Run/GCP).
- **What happens:** `voice-proxy.js` requires `exotel-handler.js`, which calls `loadTypeScriptModules()` and uses dynamic `import()` of `.ts` files (logger, agentConfig, session-storage, system-prompt, gemini-connection, exotel-handler). Those imports go through **ts-node**, which compiles TypeScript on the fly. The first run compiles a large dependency tree (including exotel-handler.ts and gemini-connection.ts).
- **Observed delay:** **~12–15 seconds** between log “📦 Loading TypeScript modules…” and “✅ TypeScript modules loaded successfully.” That delay happens **before** “Connection handler initialized” and thus **before** Gemini is connected or any Exotel messages are processed.
- **Typical T0 → agent speaking (cold):** **~15–20+ s** (get-vapi-url ~2 s + Exotel connect ~0.3 s + **~12–15 s** TS load + ~1.3 s to Gemini connect/setup + ~1.3 s to first agent audio).

### How to tell which you’re in

- **Warm:** No “Loading TypeScript modules” log on this connection, or it appears and completes in &lt; ~1 s (already cached).
- **Cold:** You see “📦 Loading TypeScript modules…” followed by a **long gap** (~12–15 s) then “✅ TypeScript modules loaded successfully.”

### Reducing cold-start delay (optional)

- **Precompile:** Build the Exotel path to plain JavaScript (e.g. `tsc` or bundler) and have the WS server require the `.js` build so ts-node is not used in production.
- **Eager load:** On WS server startup, call the same code path that loads the Exotel handler (or trigger one “dummy” connection) so modules are loaded before the first real call.
- **Keep a minimum instance:** On GCP/Cloud Run, use a minimum instance count &gt; 0 so at least one process stays warm and already has modules loaded.

---

## End-to-end (T0 → agent speaking)

- **This trace (warm):** **~4.65 s** from get-vapi-url request to first agent audio chunk sent to Exotel.
- **WS upgrade (GET 101)** in the access log for this call: **5.957 s** (measures the full upgrade and handler setup; can be a bit higher than the 4.65 s above due to when the log is emitted).
- **Cold boot:** Add **~12–15 s** once per process for TypeScript module loading; subsequent calls in the same process are warm.

*Source: server logs from get-vapi-url, ws-server, voice-proxy, exotel-protocol, gemini-connection. Timestamps IST.*
