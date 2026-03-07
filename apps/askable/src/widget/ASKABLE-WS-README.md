# Askable WebSocket Widget (askable-ws)

A secure WebSocket-based voice AI widget that processes audio on the backend, keeping API keys and system prompts hidden from the client.

## Architecture

```
[ CLIENT BROWSER ]          [ NEXT.JS BACKEND ]          [ GOOGLE GEMINI API ]
       |                            |                             |
  1. (WSS Connect) ---------------->|                             |
       |                            |  2. Verify Fingerprint      |
       |                            |  3. Fetch Key & Prompt      |
       |                            |                             |
       |                            |  4. (WSS Handshake) ------->|
       |                            |                             |
       |                            |  5. Send Setup Message ---->|
       |                            |     (Hidden Logic Here)     |
       |                            |                             |
  6. Stream PCM Audio (16kHz) ----->|  7. Forward to Google ----->|
       |                            |                             |
  9. Play PCM Audio (24kHz) <-------|  8. Forward to Client <-----|
```

## Features

- **Backend Processing**: All AI processing happens on the server
- **Secure**: API keys and system prompts never exposed to client
- **Audio Resampling**: Client-side resampling from browser audio (44.1kHz/48kHz) to 16kHz PCM
- **Real-time Streaming**: Low-latency audio streaming via WebSocket
- **Fingerprinting**: Browser fingerprinting for quota management
- **Domain Validation**: Origin whitelisting for security

## Setup

### 1. Install Dependencies

```bash
npm install
```

The widget requires the `ws` package for WebSocket support on the server.

### 2. Build the Widget

```bash
npm run widget-build:askable-ws
```

This creates `public/askable-ws.js`.

### 3. Start Custom Server

Since Next.js App Router doesn't support WebSocket upgrades directly, use the custom server:

```bash
node server.js
```

Or modify `package.json`:

```json
{
  "scripts": {
    "start": "node server.js"
  }
}
```

### 4. Environment Variables

Ensure these are set:

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key
ASKABLE_WIDGET_BYPASS_QUOTA=true  # For development
```

## Usage

### HTML Integration

```html
<script 
  src="https://your-domain.com/askable-ws.js" 
  data-site-id="your-agent-id"
  data-widget-type="ws"
  data-api-base-url="https://your-domain.com"
  data-auto-open="true"
  data-auto-open-delay="5000"
></script>
```

### JavaScript API

```javascript
const widget = window.initAskableWSWidget({
  siteId: 'your-agent-id',
  apiBaseUrl: 'https://your-domain.com',
  position: 'bottom-right',
  language: 'en',
  autoOpen: true,          // optional: auto-open after page load
  autoOpenDelayMs: 5000,   // optional: delay (ms) before auto-open
});
```

> **Note:** The current auto-open implementation is a simple, time-based trigger that
> programmatically starts the voice session (equivalent to a mic click) after the
> configured delay. Future versions may add **intent-based auto-open triggers**
> (e.g. scroll depth, exit intent, or user inactivity) as a follow-up enhancement.

### Widget UI from agent config

The widget loads **color** and **status texts** from the agent’s configuration. The `/api/voice/proxy` response includes a `widgetConfig` object built from the agent’s `configuration.widgetUi` (if present). You can set these in the agent’s `configuration` JSON in the database:

- **`widgetUi.color`** – Primary color for the mic button (hex, e.g. `#4facfe`).
- **`widgetUi.statusTexts`** – Labels for each state. Keys: `clickToSpeak`, `connecting`, `listening`, `speaking`, `connectionTimeout`, `submittingEmail`, `done`. Default for the idle state is **"Click to speak"**; others use the existing labels (e.g. "Connecting...", "Listening", "Speaking") if not overridden.

**Voice (Gemini prebuilt):** You can control which voice is used via agent `configuration`:

- **`voiceName`** (or **`voice.name`**) – Optional. When set, this exact Gemini prebuilt voice name (e.g. `Orus`, `Aoede`, `Puck`) is used and overrides any voice parameters.
- **`voiceParameters`** – Optional. When `voiceName` is not set, voice is chosen from these:
  - **`genderSuggestion`** – `"male"` → Orus, `"female"` → Aoede, `"neutral"` → Puck. If omitted, a gender-neutral voice (Puck) is used.
  - **`multilingual`** – When `true`, a voice suited for multiple languages (e.g. Aoede) is preferred when no gender is specified.
  - Other voice characteristics (e.g. tone, speaking rate) may be added to `voiceParameters` in the future.

If neither `voiceName` nor `voiceParameters` is set, the voice defaults by language: Orus for English, Aoede for non-English.

The status area uses a **liquid glass** style: translucent background, backdrop blur, and a light border so it stays readable on both light and dark pages.

## Technical Details

### Audio Format

- **Input**: Browser microphone (44.1kHz or 48kHz)
- **Resampled**: 16-bit PCM, 16kHz, Mono (client-side via AudioWorklet)
- **Output**: 16-bit PCM, 24kHz, Mono (from Gemini)

### WebSocket Protocol

#### Client → Server Messages

```json
{
  "type": "audio",
  "audio": "base64_encoded_pcm_data"
}
```

```json
{
  "type": "audioStreamEnd"
}
```

#### Server → Client Messages

```json
{
  "type": "audio",
  "data": "base64_encoded_pcm_data",
  "mimeType": "audio/pcm"
}
```

```json
{
  "type": "interrupted",
  "stopAudio": true
}
```

```json
{
  "type": "text",
  "text": "transcribed text"
}
```

### Security

1. **Fingerprinting**: Browser fingerprint generated from:
   - User Agent
   - Canvas fingerprint
   - Screen resolution
   - Color depth
   - Timezone

2. **Domain Validation**: Origin header validated against `allowedDomains` in agent config

3. **Quota Management**: Redis-based quota (10 sessions/day per fingerprint)

4. **API Key Protection**: API key never sent to client, only used server-side

## API Endpoints

### POST /api/voice/proxy

Establishes a WebSocket session.

**Request:**
```json
{
  "siteId": "agent-id",
  "fingerprint": "browser-fingerprint",
  "language": "en"
}
```

**Response:**
```json
{
  "wsUrl": "ws://localhost:3000/api/voice/ws?sessionId=...",
  "sessionId": "session_1234567890_abc123",
  "model": "models/gemini-2.5-flash-native-audio-preview-12-2025",
  "language": "en"
}
```

### WebSocket /api/voice/ws?sessionId=...

The WebSocket connection for audio streaming. Requires a valid `sessionId` from the proxy endpoint.

## Development

### Local Testing

1. Start the custom server:
   ```bash
   node server.js
   ```

2. Build the widget:
   ```bash
   npm run widget-build:askable-ws
   ```

3. Test in browser:
   ```html
   <script src="http://localhost:3000/askable-ws.js" data-site-id="test-agent"></script>
   ```

### Troubleshooting

**WebSocket connection fails:**
- Ensure custom server is running (`node server.js`)
- Check that session was created via `/api/voice/proxy`
- Verify `sessionId` in WebSocket URL

**Audio not playing:**
- Check browser console for errors
- Verify AudioContext is resumed (requires user gesture)
- Check that audio chunks are being received

**Resampling issues:**
- AudioWorklet requires HTTPS (or localhost)
- Fallback to ScriptProcessorNode may be needed for older browsers

## Differences from askable-native

| Feature | askable-native | askable-ws |
|---------|---------------|------------|
| Processing | Client-side (Gemini SDK) | Server-side (WebSocket proxy) |
| API Key | Ephemeral token to client | Never exposed |
| System Prompt | Sent to client | Hidden on server |
| WebSocket | Direct to Gemini | Via backend proxy |
| Security | Token-based | Session-based with fingerprint |

## Production Considerations

1. **Session Storage**: Current implementation uses in-memory Map. For production, use Redis:
   ```typescript
   // In voice-proxy.ts
   import redis from '@/lib/redis';
   await redis.set(`session:${sessionId}`, JSON.stringify(info), { ex: 3600 });
   ```

2. **WebSocket Server**: Consider using a dedicated WebSocket server (e.g., Socket.io, ws server) for better scalability

3. **Error Handling**: Add retry logic and better error messages

4. **Monitoring**: Add logging and metrics for WebSocket connections

5. **CORS**: Ensure proper CORS headers for WebSocket connections

