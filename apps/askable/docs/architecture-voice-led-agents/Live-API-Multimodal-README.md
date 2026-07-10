# Live API Multimodal (`askable-ws-multi`)

**Status:** Phases 0–5 complete  
**Qualifier:** `live-api-multimodal`  
**Model:** `gemini-3.1-flash-live-preview` (override via `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`)

Server-proxied Gemini 3.1 Flash Live sessions for **text-primary multimodal** agents: chat, voice sub-mode, file attachments, live camera/screen share, workflow status streaming, and operator observability. Customer voice (`askable-ws` / `live-api-voice`) is unchanged.

---

## What this is

| Surface | Role |
|---------|------|
| **voice-proxy** | WebSocket bridge; routes `live-api-multimodal` vs `live-api-voice` |
| **askable-ws-multi** | New embeddable widget (panel + chat layouts) |
| **Dashboard `/playground`** | Operator preview via dashboard BFF + widget embed |
| **Askable `/playground/[agentId]`** | Local multimodal testing surface |

**In scope:** Dashboard-configured agents, server-side WS only, operator/playground surfaces.  
**Out of scope:** Client-direct Live API (`useGeminiLiveNative`, `askable-native`), customer-site embed rollout, telephony, full B9 orchestration.

---

## Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    Dash[Dashboard /playground]
    AskPlay[Askable playground]
    Widget[askable-ws-multi.js]
  end

  subgraph dashboard [Dashboard BFF]
    WsBFF[POST /api/gentic/admin/playground/ws-session]
    ReplayBFF[GET /api/gentic/admin/sessions/id/replay]
  end

  subgraph askable [Askable]
    WsSession[POST /api/playground/ws-session]
    ReplayAPI[GET /api/askable/admin/sessions/id/replay]
    Proxy[voice-proxy.js]
    Handlers[chat / attachment / video / workflow handlers]
    Gemini[Gemini 3.1 Flash Live]
  end

  Dash --> WsBFF
  Dash --> ReplayBFF
  AskPlay --> WsSession
  Widget --> WsSession
  WsBFF -->|internal token| WsSession
  ReplayBFF -->|internal token| ReplayAPI
  WsSession --> Proxy
  Proxy --> Handlers --> Gemini
  Proxy --> ReplayAPI
```

**Session rule:** One qualifier per WebSocket session. Text/multimodal uses `live-api-multimodal`; voice-only uses `live-api-voice`. Switching text ↔ voice in the widget opens a **new** session.

---

## Capabilities

| Phase | Feature | Notes |
|-------|---------|-------|
| 1 | Text in / transcript out over WS | `text`, `text_delta`; tools reuse voice-proxy handlers |
| 2 | Attachments + workflow status | Image, audio file, video file (20 MB cap); WM status stream |
| 3 | Live camera + screen share | JPEG frames, server throttle ≤1 fps; one stream at a time |
| 4 | Dashboard operator embed | BFF ws-session; REST playground chat removed |
| 5 | Observability | Turn envelopes, perf events, session replay API |

---

## Repository layout

| Area | Path |
|------|------|
| Widget UI | `apps/askable/src/widget/askable-ws-multi*.tsx` |
| Widget bundle | `apps/askable/public/askable-ws-multi.js` |
| WS bridge | `apps/askable/src/lib/websocket/voice-proxy.js` |
| Protocol handlers | `apps/askable/src/lib/websocket/protocols/` |
| Live API profile | `apps/askable/src/lib/gemini-live/live-api-multimodal/` |
| Shared hook | `packages/lib/src/hooks/useAskableWsMulti.ts` |
| Session mint helper | `packages/lib/src/widget/askable-ws-multi-session-mint.ts` |
| Dashboard embed | `apps/dashboard/src/components/operator/PlaygroundWsMultiEmbed.tsx` |
| Dashboard BFF | `apps/dashboard/src/app/api/gentic/admin/playground/ws-session/` |
| Observability | `apps/askable/src/lib/multimodal/` |
| CMS defaults | `apps/askable/src/cms/askable-ws-multi-widget.ts` |

---

## Local development

### 1. Start Askable (Next + voice-proxy)

```bash
cd apps/askable
npm run dev
```

- Next.js: `http://localhost:3000`
- WebSocket / voice-proxy: `ws://localhost:3001` (via `ws-server.js`)

Restart the WS process after any `voice-proxy.js` or protocol handler change.

### 2. Build the widget (required after widget source edits)

```bash
cd apps/askable
npm run widget-build:askable-ws-multi
```

### 3. Test on Askable playground

Open `/playground/[agentId]` — multimodal panel uses `askable-ws-multi`.

### 4. Test on Dashboard operator playground

```bash
cd apps/dashboard
npm run dev
```

Set env (dashboard **and** askable):

```bash
ASKABLE_INTERNAL_SERVICE_TOKEN=<shared-secret>
ASKABLE_BASE_URL=http://localhost:3000
NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL=http://localhost:3000
GENTIC_PLAYGROUND_WS_MULTI=true   # optional; CMS default is on
```

Open Gentic operator `/playground`, pick an agent — panel embed loads `askable-ws-multi.js` from Askable.

### 5. CLI harness (text smoke test)

```bash
cd apps/askable
npm run harness:ws-multimodal-text -- --siteId=<agent-id> --text="Hello"
npm run harness:ws-multimodal-p1-e01   # 3-turn sign-off
```

---

## Configuration

| Variable | App | Purpose |
|----------|-----|---------|
| `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` | askable | Override default 3.1 Flash Live model |
| `ASKABLE_INTERNAL_SERVICE_TOKEN` | askable + dashboard | Dashboard BFF → Askable internal auth |
| `ASKABLE_BASE_URL` | dashboard | Upstream Askable origin for BFF |
| `NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL` | dashboard | Widget script URL |
| `GENTIC_PLAYGROUND_WS_MULTI` | dashboard | Force-enable ws-multi embed |
| `ASKABLE_PERF_INSTRUMENTATION=1` | askable | Emit multimodal perf events |
| `WORKFLOW_MANAGER_REDIS_URL` | askable | WM completion stream (else HTTP poll) |
| `REDIS_URL` | askable | Session replay event store |

---

## Session creation

**Askable (public mint):**

```http
POST /api/playground/ws-session
```

```json
{
  "siteId": "agent-id",
  "fingerprint": "visitor-fp",
  "playground": {
    "widgetType": "askable-ws-multi",
    "mode": "live-api-text",
    "layout": "panel"
  }
}
```

**Dashboard (authenticated BFF):**

```http
POST /api/gentic/admin/playground/ws-session
```

Proxies to Askable with `X-Askable-Internal-Token` and tenant-scoped agent lookup.

Response includes `qualifier: "live-api-multimodal"`, `wsUrl`, and `sessionId`.

Protocol details (message types, theming, embed attributes):  
[`ASKABLE-WS-MULTI-README.md`](../../src/widget/ASKABLE-WS-MULTI-README.md)

---

## Observability

### Turn envelope (WS outbound)

Events may include `channelType`, `turnId`, `traceCorrelationId`, and `inputModality` for cross-event correlation (text, attachments, workflow).

### Perf events

When `ASKABLE_PERF_INSTRUMENTATION=1`:

- `multimodal.text.first_token.ms`
- `multimodal.attachment.upload.ms`
- `multimodal.video.frame.fps`

### Session replay

Operator timeline (metadata + turns; **no raw media**):

```http
GET /api/gentic/admin/sessions/{sessionId}/replay?agentId={agentId}
```

Dashboard BFF proxies to:

```http
GET /api/askable/admin/sessions/{sessionId}/replay?agentId={agentId}
```

Events are stored in Redis (`multimodal:replay:{sessionId}`) with `data` / `base64` / `bytes` redacted.

---

## Testing

```bash
# Askable — multimodal unit + integration
cd apps/askable
npm run test:unit:gemini-live
npx vitest run src/__tests__/integration/websocket/multimodal-*.integration.test.ts
npx vitest run src/__tests__/integration/observability/
npx vitest run src/__tests__/unit/multimodal src/__tests__/unit/workflow/workflow-status-bridge.test.ts

# Dashboard — BFF + feature flag
cd apps/dashboard
npm run test:unit

# E2E
cd apps/askable && npx playwright test e2e/regression/features/live-api-multimodal-ws-multi.spec.ts
cd apps/dashboard && npx playwright test e2e/playground-multimodal.spec.ts
```

Rebuild `askable-ws-multi.js` before dashboard E2E if widget sources changed.

---

## Frozen paths (do not modify for multimodal)

| Path | Reason |
|------|--------|
| `useGeminiLiveNative.ts`, `askable-native.tsx` | Client-direct Live API |
| `askable-ws` widget + `live-api-voice` | Production voice-only embed |
| `widget-session/route.ts` | Ephemeral-token path |
| `exotel-handler.ts` | Telephony |

---

## Related documentation

| Doc | Purpose |
|-----|---------|
| [Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md](./design-docs/Live-API-Multimodal-Text-Scope-Dashboard-and-WS.md) | Product scope, architecture, locked decisions |
| [Live-API-Multimodal-Implementation-Plan.md](./design-docs/Live-API-Multimodal-Implementation-Plan.md) | Per-phase task tables, test matrix, exit criteria |
| [ASKABLE-WS-MULTI-README.md](../../src/widget/ASKABLE-WS-MULTI-README.md) | WS protocol, theming, embed API |
| [phase-3-live-video-staging.md](./runbooks/phase-3-live-video-staging.md) | Live camera / screen share validation runbook |
| [Gemini-3.1-Flash-Live-Migration-Plan.md](./design-docs/Gemini-3.1-Flash-Live-Migration-Plan.md) | Parent voice migration context |

---

## Breaking changes (Phase 4)

- Removed dashboard REST `POST /api/gentic/admin/playground/chat` and `PlaygroundLiveChat`.
- Operator playground preview is **WS-only** via `askable-ws-multi`.
