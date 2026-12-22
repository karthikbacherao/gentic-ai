# Askable Voice AI Application

Askable is the Gentic AI voice platform for websites and telephony. Teams deploy agents that answer, qualify leads, book time, and hand off to a human with conversation context.

**Live product:** [askable.gentic.in](https://askable.gentic.in/)

Local app: [http://localhost:3000](http://localhost:3000) (WebSocket server on port `3001`)

## What Askable does

Askable runs multilingual voice and text agents on customer sites and phone lines. The public site is the product and developer front door. The tenant console at `/askable` creates agents, attaches knowledge, compiles workflows, and tests sessions before deploy.

Copy lives in `src/cms/*`. Tenant data is keyed by `tenantId`.

| Surface | Route | Output |
|---------|-------|--------|
| Marketing site | `/` | Demo, pricing, industries, waitlist |
| Website widget | widget scripts | Embedded voice/text session |
| Telephony | Exotel / Twilio APIs | Inbound and outbound AI calls |
| Operator console | `/askable` | Agents, knowledge, workflows |
| Playground | `/askable/playground` | Live session test before deploy |
| Developer portal | `/developers` | Platform API, OpenAPI, MCP |

### Current state

The public site, widgets, telephony paths, and Phase 1 operator console are live. Knowledge graph grounding and a few session runtime pieces are still partial. Wave 4 polish has not started.

| Area | Status | Current state |
|------|--------|---------------|
| Live product | Complete | Public site and login are live at [askable.gentic.in](https://askable.gentic.in/). |
| Website + widget | Complete | Homepage voice demo, industry pages, and widget variants (`askable-ws`, native, live). |
| WebSocket runtime | Complete | JWT session proxy, Gemini Live bridge, and Redis session state. |
| Telephony | Complete | Exotel and Twilio call setup, summaries, and human handoff. |
| Operator console | Complete | `/askable` covers agents, knowledge ingest, workflows, playground, schedules, and settings. |
| Integrations | Partial | CRM, email, calendar, and telephony runners are in Phase 1. The integrations page is list/detail, not tile-first. |
| Knowledge ingest | Complete | Website crawl, file upload, and single-URL ingest with job status and re-ingest. |
| Knowledge graph | Partial | Hybrid retrieval and session-init queries work. Community detection, regional digests, and crawl-vs-enrichment status are pending. |
| Session context | Partial | AgentMem session-init and hierarchical prompts are wired. Conversation and query context builders are not started. |
| Workflows | Partial | Compile, register, run, and voice `start_workflow` tools work. Time and event triggers are not started. |
| Platform API | Complete | `/developers`, `/openapi.json`, and `/api/platform/*` serve extracted Gentic apps. |
| Wave 4 polish | Pending | Optional Phase 1 polish, including fuller regional digests, is not started. |

### Related docs

- [Platform overview](./Askable.md)
- [Architecture spec](./docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md)
- [Phase 1 build plan](./docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md)
- [Live API multimodal](./docs/architecture-voice-led-agents/Live-API-Multimodal-README.md)
- [Knowledge graph status](./docs/architecture-voice-led-agents/design-docs/Askable-Knowledge-Graph-Implementation-Status.md)
- [Knowledge service](../knowledge-source/README.md)
- [Widget README](./src/widget/README.md)
- [Telephony WebSocket integration](./TELEPHONY-WSS-README.md)
- [Platform API](./docs/platform/Gentic-Platform-API.md)

## Documentation

### Web Widgets
- **[Widget README](./src/widget/README.md)** - Complete guide for web widget implementations
  - Askable Widget (`askable.js`) - React-based with hooks
  - Widget (`widget.js`) - Vanilla JS with native audio
  - Askable Live (`askable-live.js`) - Maximum browser compatibility
  - Askable WS (`askable-ws.js`) - WebSocket proxy with backend processing

### Telephony Integration
- **[Telephony WebSocket Integration](./TELEPHONY-WSS-README.md)** - Exotel phone call integration
  - VAPI URL creation endpoint
  - Passthru applet for call completion
  - WebSocket server configuration
  - Exotel flow setup guide

### Additional Documentation
- **[Platform API](./docs/platform/Gentic-Platform-API.md)** - Tenant access tokens and platform services for extracted Gentic apps
- **[ASKABLE-WS-README.md](./src/widget/ASKABLE-WS-README.md)** - WebSocket widget detailed documentation
- **[EXOTEL_AUDIO_FIX_PLAN.md](./EXOTEL_AUDIO_FIX_PLAN.md)** - Exotel audio handling technical details
- **[TROUBLESHOOTING.md](./src/app/api/askable/TROUBLESHOOTING.md)** - API troubleshooting guide

## Quick Start

### Web Widgets

1. Build the widget:
   ```bash
   npm run build:askable  # or build:widget, build:askable-live, widget-build:askable-ws
   ```

2. Add to your HTML:
   ```html
   <script src="https://your-domain.com/askable.js" data-site-id="your-agent-id"></script>
   ```

See [Widget README](./src/widget/README.md) for detailed setup instructions.

### Telephony Integration

1. Configure Exotel flow with VAPI URL Applet:
   ```
   GET https://your-domain.com/api/exotel/get-vapi-url?From={From}&CallSid={CallSid}&siteId=your-agent-id
   ```

2. Add Voicebot Applet using the returned WSS URL

3. (Optional) Add Passthru Applet for call completion tracking

See [Telephony WebSocket Integration](./TELEPHONY-WSS-README.md) for complete setup guide.

## API Endpoints

### Web Widget APIs
- `POST /api/voice/proxy` - WebSocket proxy for askable-ws widget
- `POST /api/askable/widget-session` - Ephemeral token generation

### Telephony APIs
- `GET /api/exotel/get-vapi-url` - Create dynamic WebSocket URL for Exotel
- `POST/GET /api/exotel/passthru` - Store call completion details

## Environment Variables

### Required
- `GOOGLE_GENERATIVE_AI_API_KEY` - Google Gemini API key

### Optional
- `EXOTEL_DEFAULT_SITE_ID` - Default agent ID for Exotel calls
- `WS_PORT` - WebSocket server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `EXOTEL_NGROK_URL` or `NGROK_URL` - Ngrok URL for development

## Architecture

### Web Widgets
```
[ Browser ] -> [ Next.js API ] -> [ Google Gemini API ]
```

### Telephony
```
[ Exotel ] -> [ Next.js API ] -> [ WebSocket Server ] -> [ Google Gemini API ]
```

## Support

For issues or questions:
1. Check the relevant documentation
2. Review server logs
3. Verify environment variables
4. Check agent configuration in database

## Related Documentation

- [Widget README](./src/widget/README.md) - Web widget documentation
- [Telephony WebSocket Integration](./TELEPHONY-WSS-README.md) - Exotel integration guide
- [ASKABLE-WS-README.md](./src/widget/ASKABLE-WS-README.md) - WebSocket widget details

