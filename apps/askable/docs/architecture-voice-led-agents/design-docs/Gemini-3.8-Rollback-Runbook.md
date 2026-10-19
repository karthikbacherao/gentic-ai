# Gemini 3.8 Live — Rollback Runbook

Quick ops reference for reverting Live voice / multimodal from **`gemini-3.8-live`** to **`gemini-3.1-flash-live-preview`** during the [3.8 migration](./Gemini-3.8-Live-Migration-Plan.md).

Related: [Migration Plan](./Gemini-3.8-Live-Migration-Plan.md) · [Staging Validation Runbook](./Gemini-3.8-Staging-Validation-Runbook.md)

## Environment variables

| Variable | Purpose |
|----------|---------|
| `ASKABLE_LIVE_API_VOICE_MODEL_ID` | Server-side voice Live model (API routes, WS server, Exotel) |
| `NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID` | Client/widget bundle override (rebuild if baked at build time) |
| `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` | Multimodal Live model |
| `NEXT_PUBLIC_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` | Multimodal client labels |
| `ASKABLE_NATIVE_AUDIO_MODEL_ID` | Legacy alias — prefer `ASKABLE_LIVE_API_VOICE_MODEL_ID` |

Constant in code: `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` → `gemini-3.1-flash-live-preview` (after Sprint 4 GA).

## Rollback to 3.1 (fastest)

1. Set on **staging or production**:

   ```bash
   ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.1-flash-live-preview
   NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.1-flash-live-preview
   ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.1-flash-live-preview
   ```

2. Redeploy or restart services that read env at boot:
   - Next.js app (widget-session, voice proxy routes)
   - WebSocket server (`askable-ws` / `ws-server`)

3. Wait up to **5 minutes** for existing ephemeral tokens to expire.

4. Verify logs show `models/gemini-3.1-flash-live-preview` in `authTokens:create` / voice-proxy session create.

No code revert required if Sprint 1–2 dual-profile dispatch remains in place (`flash-live-3_1` handlers frozen).

## Rollback after bad code deploy

1. Roll back to the previous deployment artifact.
2. Keep env pinned to `gemini-3.1-flash-live-preview` until stable.

## Verify

- [ ] Homepage demo connects and speaks
- [ ] Embedded widget: mic → agent response ≤15s
- [ ] Multimodal / `askable-ws-multi` (if used): session opens on 3.1
- [ ] Widget-session log: correct model in ephemeral token
- [ ] No spike in WebSocket close code **1007**
- [ ] Telephony (Exotel/Twilio) two-turn smoke if in scope

## Forward to 3.8 (canary)

```bash
ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.8-live
```

Use per-environment or per-tenant canary before changing the default in `src/lib/config/ai.ts`.

Staging validation: [Gemini-3.8-Staging-Validation-Runbook.md](./Gemini-3.8-Staging-Validation-Runbook.md)

## Contacts / docs

- Migration plan: [Gemini-3.8-Live-Migration-Plan.md](./Gemini-3.8-Live-Migration-Plan.md)
- Config: `apps/askable/src/lib/config/ai.ts`
- Profiles: `apps/askable/src/lib/gemini-live/live-api-voice/`
