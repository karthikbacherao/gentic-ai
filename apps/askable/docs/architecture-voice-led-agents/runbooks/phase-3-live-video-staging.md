# Phase 3 — Live video staging validation (P3-T10)

Run after deploying multimodal sessions with `enableLiveVideo` to staging.

## Sign-off status

| Environment | Date | Result | Notes |
|-------------|------|--------|-------|
| **Local dev playground** | 2026-07-10 | ✅ Passed | Screen share from separate window; agent describes visible content in text mode after voice-proxy restart |
| **Staging deploy** | — | ⏳ Optional | Repeat checklist below on staging URL before customer embed |

## Preconditions

- Agent uses `gemini-3.1-flash-live-preview` / `live-api-multimodal` qualifier
- Playground or embed has `enableLiveVideo={true}`
- Browser grants camera and/or screen permissions
- **Voice-proxy process restarted** after any `voice-proxy.js` or `video-stream-handler.ts` deploy

## Manual checklist

1. **Camera path**
   - Open playground ws-multi panel → click **Camera**
   - Confirm preview badge shows `Camera live`
   - Ask: “What do you see?” and verify text reply references the scene
2. **Screen share path**
   - Stop camera → click **Screen**
   - Confirm badge shows `Screen sharing`
   - Share a **separate window** (not the playground tab) with distinctive text
   - Wait 3–5 s, then ask the agent to describe or read on-screen content
3. **Throttle**
   - Server logs should show ≤1 `realtimeInput.video` per second (`📹 [VoiceProxy] Forwarding live video frame to Gemini`)
   - Client may show `Server throttling to 1 fps` only when bursts are dropped
4. **Mutual exclusion**
   - Start camera, then screen — camera preview must stop
5. **Regression**
   - Text send, attachment upload, and voice mode toggle still work

## Debug logging (troubleshooting)

**Camera shows "Permission denied" but screen share works**

- Askable previously sent `Permissions-Policy: camera=()` on all pages, which blocks `getUserMedia` while `getDisplayMedia` (screen) still works. Ensure `next.config.js` allows `camera=*` on playground routes and restart `npm run dev`.
- On macOS, also allow your browser under **System Settings → Privacy & Security → Camera**.
- Reset the site permission in the browser (lock icon → Camera → Allow).

**Browser** — enabled in development, or:

```js
localStorage.setItem('awmLiveVideoDebug', '1')
```

Look for `[awm-live-video]` in the console: `sent video_stream_start`, `server ack: video_stream_ack`, `sent video_frame`.

**Server** — look for `📹 [VoiceProxy]` lines: `Live video stream start`, `Forwarding live video frame to Gemini` with `geminiReady: true`.

## Automated gates (CI)

```bash
npm run test:unit -- src/__tests__/unit/media/video-frame-throttle.test.ts src/__tests__/unit/websocket/video-stream-handler.test.ts
npm run test:integration -- src/__tests__/integration/websocket/multimodal-live-video.integration.test.ts
PLAYWRIGHT_REUSE_SERVER=1 npx playwright test e2e/regression/features/live-api-multimodal-video.spec.ts --project=chromium
```

Sign-off: attach session id + screenshot of camera and screen replies in staging ticket.
