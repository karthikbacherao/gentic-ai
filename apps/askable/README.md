# Askable Voice AI Application

A comprehensive voice AI platform supporting web widgets and telephony integration.

## Overview

Askable provides multiple ways to integrate voice AI into your applications:

1. **Web Widgets** - Browser-based voice interactions
2. **Telephony Integration** - Phone call support via Exotel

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

