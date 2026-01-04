# Askable Voice AI Widget

A secure, client-side voice AI widget that connects directly to the Gemini Multimodal Live API using ephemeral tokens. Four widget implementations are available: a React-based widget using hooks (`askable.js`), a vanilla JS widget with native audio (`widget.js`), a simple vanilla JS widget with Live API (`askable-live.js`), and a WebSocket proxy widget with backend processing (`askable-ws.js`). Also includes telephony integration for phone call support via Exotel.

## Features

- **Secure**: API keys and system prompts are never exposed to the client
- **Isolated**: Uses Shadow DOM to prevent style conflicts
- **Quota Management**: Limits to 10 sessions per day per browser fingerprint (bypassable for localhost)
- **Origin Validation**: Validates requests against allowed domains from database
- **Voice Activity Detection**: Uses Gemini's built-in automatic activity detection
- **Four Widget Implementations**: React-based (hooks), Vanilla JS with Native Audio, Vanilla JS with Live API, and WebSocket Proxy with Backend Processing
- **Telephony Support**: Phone call integration via Exotel platform

## Widget Types

### 1. Askable Widget (`askable.js`) - Recommended for Production
- **Technology**: React + React Hooks
- **Hooks Used**: `useGeminiLiveNative`, `useGeminiLiveVoice`
- **Model**: Native Audio (`gemini-2.5-flash-native-audio-preview-09-2025`)
- **Size**: ~449KB (includes React)
- **Benefits**: Matches DemoAgent pattern exactly, uses proven hook implementations

### 2. Widget (`widget.js`) - Native Audio, Vanilla JS
- **Technology**: Vanilla JavaScript
- **Model**: Native Audio (`gemini-2.5-flash-native-audio-preview-09-2025`)
- **Size**: ~246KB (no React dependency)
- **Benefits**: Smaller bundle size, no React dependency, native audio model

### 3. Askable Live (`askable-live.js`) - Maximum Browser Compatibility
- **Technology**: Vanilla JavaScript (Plain JS)
- **Model**: Live API (`gemini-2.0-flash-live-001`)
- **Size**: ~242KB (no React dependency)
- **Benefits**: Maximum browser compatibility, simple implementation, uses basic Web Audio APIs

### 4. Askable WS (`askable-ws.js`) - Backend Processing with WebSocket Proxy
- **Technology**: React + React Hooks + WebSocket
- **Model**: Native Audio (`gemini-2.5-flash-native-audio-preview-12-2025`)
- **Size**: ~196KB (includes React, no @google/genai dependency)
- **Benefits**: All processing on backend, API keys and system prompts never exposed to client, maximum security
- **Documentation**: See [ASKABLE-WS-README.md](./ASKABLE-WS-README.md) for detailed architecture, setup, and API documentation

### 5. Telephony Integration (Exotel) - Phone Call Support
- **Technology**: WebSocket Server + Exotel Integration
- **Model**: Native Audio (`gemini-2.5-flash-native-audio-preview-12-2025`)
- **Use Case**: Handle phone calls through Exotel platform
- **Benefits**: Full telephony support, session management, call completion tracking
- **Documentation**: See [TELEPHONY-WSS-README.md](../../TELEPHONY-WSS-README.md) for Exotel integration, API endpoints, and configuration

## Architecture

### Security Flow

```
[ Browser ] -> (siteId + Fingerprint) -> [ Next.js API ]
[ Next.js ] -> (Site Prompt + Constraints) -> [ Google Auth API ]
[ Next.js ] <- (Ephemeral Token) <- [ Google Auth API ]
[ Browser ] <- (Token) <- [ Next.js ]
[ Browser ] -> (WS Connect + Audio) -> [ Gemini Live ]
```

### Key Security Features

1. **Ephemeral Tokens**: System prompt is "baked" into the token via `liveConnectConstraints` during server-to-server call
2. **Origin Validation**: Validates Origin header against allowed domains from agent configuration
3. **Quota Management**: Uses Redis (Upstash) to track sessions per browser fingerprint (10/day, bypassable for localhost)
4. **Browser Fingerprinting**: Combines canvas fingerprint, user agent, and screen properties

## Installation

### Build the Widgets

Build all widgets:

```bash
# Build React-based widget (askable.js)
npm run build:askable

# Build Vanilla JS widget with Native Audio (widget.js)
npm run build:widget

# Build Vanilla JS widget with Live API (askable-live.js)
npm run build:askable-live

# Build WebSocket proxy widget (askable-ws.js)
npm run widget-build:askable-ws
```

This will create:
- `public/askable.js` - React-based widget using hooks (Native Audio)
- `public/widget.js` - Vanilla JS widget (Native Audio)
- `public/askable-live.js` - Vanilla JS widget (Live API)
- `public/askable-ws.js` - WebSocket proxy widget (Backend Processing)

### Backend Setup

1. Ensure `GOOGLE_GENERATIVE_AI_API_KEY` is set in environment variables
2. Configure Redis/Upstash connection (already configured in `@repo/lib/redis`)
3. Ensure agent configuration exists in database with `systemPrompt` and `allowedDomains`
4. (Optional) Set `GCP_PROJECT_ID` for ephemeral token support
5. For `askable-ws.js`: Start WebSocket server (`npm run dev` or `npm start` - runs both Next.js and WebSocket server)

## Adding the Widget to Your Website

### Method 1: Simple Script Tag (Recommended)

Add this single line to your HTML, typically before the closing `</body>` tag:

```html
<!-- Askable Widget (React + Hooks) -->
<script 
  src="https://your-domain.com/askable.js" 
  data-site-id="your-agent-id-or-tenant-id"
></script>
```

Or for the vanilla JS widgets:

```html
<!-- Widget (Vanilla JS - Native Audio) -->
<script 
  src="https://your-domain.com/widget.js" 
  data-site-id="your-agent-id-or-tenant-id"
></script>

<!-- Askable Live (Vanilla JS - Live API, Maximum Compatibility) -->
<script 
  src="https://your-domain.com/askable-live.js" 
  data-site-id="your-agent-id-or-tenant-id"
></script>

<!-- Askable WS (WebSocket Proxy - Backend Processing) -->
<script 
  src="https://your-domain.com/askable-ws.js" 
  data-site-id="your-agent-id-or-tenant-id"
  data-widget-type="ws"
></script>
```

### Method 2: Advanced Configuration

For more control, add additional data attributes:

```html
<script 
  src="https://your-domain.com/askable.js" 
  data-site-id="your-agent-id"
  data-api-base-url="https://api.your-domain.com"
  data-position="bottom-right"
  data-language="en"
></script>
```

**Available Attributes:**
- `data-site-id` (required): Your agent ID or tenant ID
- `data-api-base-url` (optional): API endpoint URL (defaults to current origin)
- `data-position` (optional): Widget position - `bottom-right`, `bottom-left`, `top-right`, or `top-left` (default: `bottom-right`)
- `data-language` (optional): Language code - `en`, `hi`, `ta`, etc. (default: `en`)

### Method 3: Programmatic Initialization

For dynamic initialization or when you need more control:

```javascript
// Wait for script to load
window.addEventListener('load', () => {
  // Initialize Askable widget (React-based - Native Audio)
  const widget = window.initAskableWidget({
    siteId: 'your-agent-id',
    apiBaseUrl: 'https://api.your-domain.com', // Optional
    position: 'bottom-right', // Optional: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
    language: 'en' // Optional: language code
  });

  // Or initialize Widget (Vanilla JS - Native Audio)
  // const widget = window.initAskableWidget({ ... });

  // Or initialize Askable Live (Vanilla JS - Live API)
  // const widget = window.initAskableLiveWidget({ ... });

  // Or initialize Askable WS (WebSocket Proxy - Backend Processing)
  // const widget = window.initAskableWSWidget({ ... });

  // To destroy the widget later
  // widget.destroy();
});
```

### Method 4: CDN Integration

If hosting the widget on a CDN:

```html
<script 
  src="https://cdn.your-domain.com/askable.js" 
  data-site-id="your-agent-id"
></script>
```

### Complete HTML Example

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Website</title>
</head>
<body>
  <h1>Welcome to My Website</h1>
  <p>Your content here...</p>

  <!-- Add Askable Widget -->
  <script 
    src="https://your-domain.com/askable.js" 
    data-site-id="your-agent-id"
    data-position="bottom-right"
  ></script>
</body>
</html>
```

## Configuration

### Agent Configuration (Database)

The widget requires an agent to be configured in the database. Example SQL:

```sql
INSERT INTO "AskbAgent" (
  id,
  "tenantId",
  "userId",
  name,
  type,
  status,
  "knowledgeSourceIds",
  configuration,
  "createdAt",
  "updatedAt"
) VALUES (
  'your-agent-id', -- Use this ID in the widget
  'your-tenant-id',
  'your-user-id',
  'My Voice Agent',
  'qna',
  'active',
  ARRAY[]::TEXT[],
  '{
    "systemPrompt": "You are a helpful AI assistant for my company. Be friendly and professional.",
    "allowedDomains": ["example.com", "www.example.com", "*.example.com"]
  }'::jsonb,
  NOW(),
  NOW()
);
```

**Configuration Fields:**
- `systemPrompt`: The system instruction for the AI (required)
- `allowedDomains`: Array of allowed domains (optional, empty array allows all)

**Domain Patterns:**
- `example.com` - Exact match
- `*.example.com` - Wildcard subdomain
- `www.example.com` - Specific subdomain

### Environment Variables

**Required:**
- `GOOGLE_GENERATIVE_AI_API_KEY` - Your Google Generative AI API key

**Optional:**
- `GCP_PROJECT_ID` - Google Cloud Project ID (for ephemeral token support)
- `GOOGLE_CREDENTIALS` - Service account token (for ephemeral token support)
- `UPSTASH_REDIS_URL` - Redis URL for quota management
- `UPSTASH_REDIS_TOKEN` - Redis token for quota management
- `ASKABLE_WIDGET_BYPASS_QUOTA` - Set to `'true'` to enable quota bypass in non-production

## API Endpoints

### POST /api/voice/proxy (for askable-ws.js)

Establishes a WebSocket session for the askable-ws widget.

**Request:**
```json
{
  "siteId": "agent-id-or-tenant-id",
  "fingerprint": "browser-fingerprint-hash",
  "language": "en"
}
```

**Response (Success):**
```json
{
  "wsUrl": "ws://localhost:3001/api/voice/ws?sessionId=session_1234567890_abc123",
  "sessionId": "session_1234567890_abc123",
  "model": "models/gemini-2.5-flash-native-audio-preview-12-2025",
  "language": "en"
}
```

**Security Checks:**
- Validates Origin header against allowed domains
- Checks quota (10 sessions/day per fingerprint)
- Returns 403 if origin not allowed
- Returns 429 if quota exceeded
- Auto-bypasses quota for localhost in development

**Error Responses:**
- `400`: Missing siteId or fingerprint
- `403`: Origin not allowed
- `404`: Agent not found or inactive
- `429`: Daily quota exceeded
- `500`: Server error

**WebSocket Connection:**
After receiving the `wsUrl`, the client connects to the WebSocket server at the provided URL. The WebSocket server proxies audio between the client and Google Gemini API, keeping API keys and system prompts hidden on the server.

### POST /api/askable/widget-session

Creates an ephemeral token for the widget session (for askable.js, widget.js, askable-live.js, askable-native.js).

**Request:**
```json
{
  "siteId": "agent-id-or-tenant-id",
  "fingerprint": "browser-fingerprint-hash",
  "bypassQuota": false
}
```

**Response (Success):**
```json
{
  "token": "ephemeral-token-string",
  "expiresIn": 300,
  "systemPrompt": "System prompt (if using API key fallback)"
}
```

**Response (Ephemeral Token):**
```json
{
  "token": "ephemeral-token-string",
  "expiresIn": 300
}
```

**Security Checks:**
- Validates Origin header against allowed domains
- Checks quota (10 sessions/day per fingerprint)
- Returns 403 if origin not allowed
- Returns 429 if quota exceeded
- Auto-bypasses quota for localhost in development

**Error Responses:**
- `400`: Missing siteId or fingerprint
- `403`: Origin not allowed
- `404`: Agent not found or inactive
- `429`: Daily quota exceeded
- `500`: Server error

## Browser Fingerprinting

The widget generates a fingerprint using:
- User Agent string
- Canvas fingerprint (if available)
- Screen dimensions and color depth
- Timezone

This fingerprint is hashed and used for quota management. The same browser/device will generate the same fingerprint.

## Audio Configuration

### Input Audio
- **Sample Rate**: 16kHz
- **Channels**: Mono (1 channel)
- **Format**: PCM 16-bit
- **Features**: Echo cancellation, noise suppression

### Output Audio
- **Sample Rate**: 24kHz
- **Channels**: Mono
- **Format**: PCM 16-bit
- **Voice**: Orus (prebuilt voice)

### Voice Activity Detection
- Automatic activity detection enabled
- Configurable sensitivity settings

## Widget Comparison

### Comprehensive Comparison Table

| Feature | Askable (`askable.js`) | Widget (`widget.js`) | Askable Live (`askable-live.js`) | Askable WS (`askable-ws.js`) |
|---------|----------------------|---------------------|----------------------------------|------------------------------|
| **Technology** | React + React Hooks | Vanilla JavaScript | Vanilla JavaScript (Plain JS) | React + React Hooks + WebSocket |
| **Bundle Size** | ~449KB | ~246KB | ~242KB | ~196KB |
| **Dependencies** | React, React-DOM, @google/genai | @google/genai | @google/genai | React, React-DOM (no @google/genai) |
| **Model** | `gemini-2.5-flash-native-audio-preview-09-2025` | `gemini-2.5-flash-native-audio-preview-09-2025` | `gemini-2.0-flash-live-001` | `gemini-2.5-flash-native-audio-preview-12-2025` |
| **API Type** | Native Audio | Native Audio | Live API | Native Audio (via WebSocket Proxy) |
| **Processing** | Client-side | Client-side | Client-side | **Backend (Server-side)** |
| **API Key Exposure** | Ephemeral token to client | Ephemeral token to client | Ephemeral token to client | **Never exposed to client** |
| **System Prompt** | Sent to client (in token) | Sent to client (in token) | Sent to client (in token) | **Hidden on server** |
| **Connection** | Direct to Gemini | Direct to Gemini | Direct to Gemini | **Via backend WebSocket proxy** |
| **Hooks Used** | `useGeminiLiveNative`, `useGeminiLiveVoice` | Custom implementation | Custom implementation | Custom WebSocket implementation |
| **Pattern Match** | Matches DemoAgent exactly | Custom pattern | Simple, minimal pattern | Backend proxy pattern |
| **Audio Format** | `message.serverContent.modelTurn.parts[0].inlineData.data` | `message.serverContent.modelTurn.parts[0].inlineData.data` | `message.data` (base64) | WebSocket JSON messages |
| **Audio Buffering** | 4 chunks or 100ms window | Real-time | Real-time | Real-time (via WebSocket) |
| **Audio Resampling** | Client-side (via hooks) | Client-side | Client-side | Client-side (AudioWorklet to 16kHz) |
| **Browser Compatibility** | Modern browsers (ES6+) | Modern browsers (ES6+) | Maximum (basic Web Audio APIs) | Modern browsers (WebSocket, AudioWorklet) |
| **Advanced Features** | Full React ecosystem | Standard Web APIs | Minimal, basic APIs only | WebSocket, AudioWorklet |
| **Code Complexity** | Medium (React patterns) | Medium (Custom implementation) | Low (Simple, minimal) | Medium-High (WebSocket + AudioWorklet) |
| **Maintenance** | Easy (uses existing hooks) | Medium (custom code) | Easy (simple codebase) | Medium (backend + frontend) |
| **Security** | High (ephemeral tokens) | High (ephemeral tokens) | High (ephemeral tokens) | **Maximum (no client exposure)** |
| **Recommended For** | Production (proven hooks) | Lightweight deployments | Maximum browser compatibility | **Maximum security requirements** |
| **Use Case** | Production apps, React sites | Vanilla JS sites, smaller bundles | Legacy browsers, simple sites | Enterprise, high-security deployments |

### Quick Selection Guide

**Choose `askable.js` if:**
- You're building a React application
- You want proven, tested hook implementations
- You need to match the DemoAgent pattern exactly
- Bundle size is not a primary concern

**Choose `widget.js` if:**
- You want vanilla JavaScript (no React)
- You want native audio model benefits
- You need a smaller bundle size
- You're comfortable with custom implementations

**Choose `askable-live.js` if:**
- You need maximum browser compatibility
- You want the simplest implementation
- You're targeting older browsers
- You prefer basic Web Audio APIs
- You want minimal code complexity

**Choose `askable-ws.js` if:**
- You need maximum security (API keys never exposed)
- You want all processing on the backend
- You need to hide system prompts from clients
- You're building enterprise applications
- You want centralized control over AI interactions
- You're concerned about client-side API key leakage

> 📖 **For detailed documentation on askable-ws, see [ASKABLE-WS-README.md](./ASKABLE-WS-README.md)**

## Development

### Local Development

1. Start the Next.js dev server:
```bash
npm run dev
```

2. Build the widgets:
```bash
# Build React-based widget (Native Audio)
npm run build:askable

# Build Vanilla JS widget (Native Audio)
npm run build:widget

# Build Vanilla JS widget (Live API)
npm run build:askable-live

# Build WebSocket proxy widget
npm run widget-build:askable-ws
```

3. Widgets will be available at:
   - `http://localhost:3000/askable.js`
   - `http://localhost:3000/widget.js`
   - `http://localhost:3000/askable-live.js`
   - `http://localhost:3000/askable-ws.js`

**Note:** For `askable-ws.js`, ensure both Next.js and WebSocket servers are running (`npm run dev` or `npm start`).

### Testing

Use the test page at `/widget/test` to test both widgets:

1. Navigate to `http://localhost:3000/widget/test`
2. Select widget type from dropdown
3. Enter your agent ID
4. Click "Initialize Widget"
5. Test the voice interaction

### Creating a Test Agent

Run this SQL to create a test agent:

```sql
INSERT INTO "AskbAgent" (
  id,
  "tenantId",
  "userId",
  name,
  type,
  status,
  "knowledgeSourceIds",
  configuration,
  "createdAt",
  "updatedAt"
) VALUES (
  'test-widget-agent-001',
  'test-tenant-001',
  'test-user-001',
  'Test Widget Agent',
  'qna',
  'active',
  ARRAY[]::TEXT[],
  '{
    "systemPrompt": "You are a helpful AI assistant for Askable. Respond concisely and professionally.",
    "allowedDomains": ["localhost", "127.0.0.1", "localhost:3000", "localhost:8080"]
  }'::jsonb,
  NOW(),
  NOW()
);
```

Then use `test-widget-agent-001` as your `siteId`.

## Security Considerations

1. **Never expose API keys**: The widget uses ephemeral tokens, not API keys
2. **Validate origins**: Always configure `allowedDomains` in agent configuration
3. **Monitor quota**: Check Redis for unusual activity
4. **HTTPS only**: Always serve widget scripts over HTTPS in production
5. **CORS**: The API endpoint handles CORS automatically
6. **Quota bypass**: Only works for localhost in development - production always enforces quota

## Troubleshooting

### Widget doesn't appear
- Check browser console for errors
- Verify `data-site-id` attribute is set
- Ensure script is loaded after DOM is ready
- Verify script file exists at the specified URL

### "Origin not allowed" error
- Check agent configuration has `allowedDomains` set
- Verify Origin header matches allowed domain pattern
- Check wildcard patterns (e.g., `*.example.com`)
- For localhost, ensure `localhost` or `127.0.0.1` is in allowedDomains

### "Daily quota exceeded" error
- Quota is 10 sessions per day per browser fingerprint
- Wait 24 hours or clear browser data to reset fingerprint
- Localhost automatically bypasses quota in development
- Check Redis connection if quota bypass isn't working

### Audio not working
- Check microphone permissions in browser
- Verify browser supports Web Audio API
- Check browser console for audio errors
- Ensure HTTPS (required for microphone access in most browsers)

### Script not loading
- Verify script file exists in `/public` folder
- Check file permissions
- Verify CDN/domain is accessible
- Check browser console for 404 errors
- Run build command: `npm run build:askable` or `npm run build:widget`

### React widget not working
- Ensure React is bundled (check bundle size ~449KB)
- Check for React errors in console
- Verify hooks are properly imported
- Check that `useGeminiLiveNative` hook is available

### Widget type selection
- **askable.js**: Use for React applications, production deployments
- **widget.js**: Use for vanilla JS with native audio model
- **askable-live.js**: Use for maximum browser compatibility, simple implementations
- **askable-ws.js**: Use for maximum security, backend processing, enterprise deployments

## API Reference

### Widget Initialization Functions

#### `window.initAskableWidget(config)` - Askable (React + Native Audio)

Initializes the React-based widget with native audio model.

**Parameters:**
```typescript
{
  siteId: string;              // Required: Agent ID or tenant ID
  apiBaseUrl?: string;          // Optional: API endpoint URL
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;            // Optional: Language code (en, hi, ta, etc.)
}
```

**Returns:**
- Widget instance with `destroy()` method

**Example:**
```javascript
const widget = window.initAskableWidget({
  siteId: 'my-agent-id',
  position: 'bottom-right',
  language: 'en'
});

// Later, destroy the widget
widget.destroy();
```

#### `window.initAskableWidget(config)` - Widget (Vanilla JS + Native Audio)

Same function name, but loads from `widget.js`. Same parameters and usage as above.

#### `window.initAskableLiveWidget(config)` - Askable Live (Vanilla JS + Live API)

Initializes the vanilla JS widget with Live API for maximum browser compatibility.

**Parameters:**
```typescript
{
  siteId: string;              // Required: Agent ID or tenant ID
  apiBaseUrl?: string;          // Optional: API endpoint URL
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;            // Optional: Language code (en, hi, ta, etc.)
}
```

**Returns:**
- Widget instance with `destroy()` method

**Example:**
```javascript
const widget = window.initAskableLiveWidget({
  siteId: 'my-agent-id',
  position: 'bottom-right',
  language: 'en'
});

// Later, destroy the widget
widget.destroy();
```

#### `window.initAskableWSWidget(config)` - Askable WS (WebSocket Proxy + Backend Processing)

Initializes the WebSocket proxy widget with backend processing for maximum security.

**Parameters:**
```typescript
{
  siteId: string;              // Required: Agent ID or tenant ID
  apiBaseUrl?: string;          // Optional: API endpoint URL
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;            // Optional: Language code (en, hi, ta, etc.)
}
```

**Returns:**
- Widget instance with `destroy()` method

**Example:**
```javascript
const widget = window.initAskableWSWidget({
  siteId: 'my-agent-id',
  position: 'bottom-right',
  language: 'en'
});

// Later, destroy the widget
widget.destroy();
```

**Note:** Requires WebSocket server to be running. The widget connects to `/api/voice/proxy` to establish a session, then connects to the WebSocket server for audio streaming.

## Best Practices

1. **Load widget asynchronously**: Place script tag before `</body>` for better page load performance
2. **Use CDN**: Host widget scripts on a CDN for faster loading
3. **Monitor errors**: Check browser console for widget errors
4. **Test thoroughly**: Test on different browsers and devices
5. **Configure domains**: Always set `allowedDomains` in production
6. **Use HTTPS**: Required for microphone access and security
7. **Choose right widget**: 
   - Use `askable.js` for production React apps (proven hooks)
   - Use `widget.js` for vanilla JS with native audio (smaller bundle)
   - Use `askable-live.js` for maximum browser compatibility (simple, minimal)
   - Use `askable-ws.js` for maximum security (backend processing, no API key exposure)
8. **Consider bundle size**: If bundle size matters, prefer `askable-ws.js` (~196KB), `widget.js` (~246KB), or `askable-live.js` (~242KB) over `askable.js` (~449KB)
9. **Browser support**: Use `askable-live.js` if you need to support older browsers
10. **Security requirements**: Use `askable-ws.js` if you need maximum security and want to keep API keys and system prompts completely hidden from clients

## Support

For issues or questions:
1. Check browser console for errors
2. Verify agent configuration in database
3. Test with the test page at `/widget/test`
4. Check server logs for API errors

## Related Documentation

- [ASKABLE-WS-README.md](./ASKABLE-WS-README.md) - WebSocket widget detailed documentation
- [TELEPHONY-WSS-README.md](../../TELEPHONY-WSS-README.md) - Telephony integration (Exotel) documentation
- [EXOTEL_AUDIO_FIX_PLAN.md](../../EXOTEL_AUDIO_FIX_PLAN.md) - Exotel audio handling technical details

## Changelog

### Recent Updates
- Added Telephony Integration (Exotel) for phone call support
- Added Askable WS widget (`askable-ws.js`) for backend processing and maximum security
- Added Askable Live widget (`askable-live.js`) for maximum browser compatibility
- Added React-based widget (`askable.js`) using hooks
- Added quota bypass for localhost in development
- Improved error handling and logging
- Added support for ephemeral tokens
- Added language selection support
- Improved audio playback handling
- Added comprehensive widget comparison table
- Added WebSocket proxy architecture for secure backend processing
