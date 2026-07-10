# askable-ws-multi — WebSocket protocol

Server-proxied Live API multimodal widget (`live-api-multimodal` qualifier).

**Feature overview:** [Live-API-Multimodal-README.md](../../docs/architecture-voice-led-agents/Live-API-Multimodal-README.md) — architecture, local dev, configuration, testing.

## Session creation

`POST /api/playground/ws-session`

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

Response includes `qualifier: "live-api-multimodal"`, `mode: "live-api-text"`, and `wsUrl`.

Voice-only sessions remain unchanged (`qualifier: "live-api-voice"`, `askable-ws` widget).

## Client → server messages

| Type | Payload | Notes |
|------|---------|-------|
| `text` | `{ type, text, turnId? }` | Multimodal sessions only |
| `audio` | `{ type, audio }` | Voice sub-mode (Phase 2+) |
| `audioStreamEnd` | `{ type }` | End of utterance |

## Server → client messages

| Type | Payload | Notes |
|------|---------|-------|
| `text_delta` | `{ type, text, turnId, traceCorrelationId?, inputModality? }` | Streaming assistant reply (from `outputAudioTranscription`) |
| `text` | `{ type, text, turnId, traceCorrelationId?, inputModality? }` | Turn complete |
| `workflow_status` | `{ type, workflowId, status, message?, progress? }` | Workflow execution updates |
| `audio` | `{ type, data, mimeType }` | Suppressed when `textModeSuppressAudio` (default true) |

## Model

- Default: `gemini-3.1-flash-live-preview`
- Env: `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`

## Theming

Widget supports Gentic dashboard theme presets via CSS variables on `.shell[data-awm-theme]`.

| Theme id | Matches `@repo/themes` | Spacing |
|----------|----------------------|---------|
| `shadcn` | Shadcn | dense |
| `material` | Material 2 | standard |
| `dashboard` | Dashboard (default) | compact |
| `modern` | Gradient Modern (`gradient` alias) | compact |
| `custom` | Dashboard base + operator CSS | standard |

### Embed attributes

```html
<script
  src="/askable-ws-multi.js"
  data-widget="askable-ws-multi"
  data-site-id="your-site-id"
  data-theme="dashboard"
  data-custom-css=".shell .header-title { letter-spacing: 0.02em; }"
></script>
```

### React / playground props

```tsx
<AskableWSMultiWidget
  themeId="dashboard"
  customCss="/* optional when themeId=custom */"
  customThemeVars={{ '--awm-primary': '#7c3aed' }}
/>
```

Tokens live in `@repo/lib/widget/askable-ws-multi-themes`. CMS defaults: `src/cms/askable-ws-multi-widget.ts`.

## Mode switch

Text ↔ voice requires a **new WS session** with the appropriate qualifier (`live-api-multimodal` vs `live-api-voice`).

## Observability (Phase 5)

- **Turn envelope** — outbound WS events may include `channelType`, `turnId`, `traceCorrelationId`, and `inputModality` for correlation across text, attachments, and workflow status.
- **Perf events** — when `ASKABLE_PERF_INSTRUMENTATION=1`, voice-proxy emits `multimodal.text.first_token.ms`, `multimodal.attachment.upload.ms`, and `multimodal.video.frame.fps`.
- **Session replay** — operators can inspect a session timeline (metadata + turns, no raw media):
  - Askable: `GET /api/askable/admin/sessions/{sessionId}/replay?agentId=...`
  - Dashboard BFF: `GET /api/gentic/admin/sessions/{sessionId}/replay?agentId=...`

## Phase roadmap

| Phase | Features | Status |
|-------|----------|--------|
| 1 | Text in/out, qualifier routing, workflow status stub | ✅ |
| 2 | Attachments (image, audio file, video file), widget UI | ✅ |
| 3 | Live camera + screen share (≤1 fps) | ✅ |
| 4 | Dashboard operator playground embed | ✅ |
| 5 | Turn envelopes, perf events, session replay API | ✅ |

See [Live-API-Multimodal-README.md](../../docs/architecture-voice-led-agents/Live-API-Multimodal-README.md) and [Live-API-Multimodal-Implementation-Plan.md](../../docs/architecture-voice-led-agents/design-docs/Live-API-Multimodal-Implementation-Plan.md).
