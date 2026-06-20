# Gemini Native Audio Model — Rollback Runbook

Quick ops reference for reverting the native-audio Live model during the [3.1 migration](./Gemini-3.1-Flash-Live-Migration-Plan.md).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `ASKABLE_NATIVE_AUDIO_MODEL_ID` | Server-side override (API routes, WS server, Exotel) |
| `NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID` | Client/widget bundle override (requires rebuild if only this is set at build time) |

## Rollback to 2.5 (fastest)

1. Set on **staging or production**:
   ```bash
   ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-2.5-flash-native-audio-preview-12-2025
   ```
2. Redeploy or restart services that read env at boot:
   - Next.js app (widget-session, voice proxy)
   - WebSocket server (`ws-server.js`)
3. Wait up to **5 minutes** for existing ephemeral tokens to expire.
4. Verify logs show `models/gemini-2.5-flash-native-audio-preview-12-2025` in `authTokens:create` for `mode: native-audio`.

No code revert required if Sprint 2+ protocol changes remain backward compatible with 2.5.

## Rollback after code deploy

If a bad release must be reverted:

1. Roll back to the previous deployment artifact.
2. Keep `ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-2.5-flash-native-audio-preview-12-2025` until stable.

## Verify

- [ ] Homepage demo connects and speaks
- [ ] Embedded native widget: mic → agent response
- [ ] Widget-session log: correct model in ephemeral token request
- [ ] No spike in WebSocket close code 1007 (language / model errors)

## Forward to 3.1 (canary)

```bash
ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview
```

Use per-environment or per-tenant canary before changing the default in `src/lib/config/ai.ts`.

Staging validation: [Gemini-3.1-Staging-Validation-Runbook.md](./Gemini-3.1-Staging-Validation-Runbook.md)

## Contacts / docs

- Migration plan: [Gemini-3.1-Flash-Live-Migration-Plan.md](./Gemini-3.1-Flash-Live-Migration-Plan.md)
- Config: `apps/askable/src/lib/config/ai.ts`
