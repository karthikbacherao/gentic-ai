/**
 * Custom Next.js Server with WebSocket Support
 * 
 * This server extends the default Next.js server to support WebSocket
 * connections for the voice proxy feature.
 * 
 * Usage:
 *   node server.js
 * 
 * Or modify package.json:
 *   "start": "node server.js"
 */

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const WebSocket = require('ws');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || '0.0.0.0';
// Use PORT from environment (defaults to 8080 in production, 3001 in dev)
const port = parseInt(process.env.PORT || (dev ? '3001' : '8080'), 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Import WebSocket handler
const { handleClientConnection, getSession } = require('./src/lib/websocket/voice-proxy.js');

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  // Create WebSocket server
  const wss = new WebSocket.Server({ 
    server,
    path: '/api/voice/ws',
  });

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let sessionId = url.searchParams.get('sessionId');
    const protocol = url.searchParams.get('protocol'); // 'website' or 'exotel'

    if (!sessionId) {
      // For Exotel, sessionId might come from custom_parameters in start message
      // We'll handle that in the protocol handler
      if (protocol === 'exotel') {
        // Exotel will send sessionId in start message, use temporary ID
        sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      } else {
        console.error('[server] No sessionId provided');
        ws.close(1008, 'Session ID required');
        return;
      }
    }

    // For Exotel, we might not have session yet (it comes in start message)
    // For now, try to get session, but Exotel handler will handle missing sessions
    const session = await getSession(sessionId);
    if (!session && protocol !== 'exotel') {
      console.error('[server] Session not found:', sessionId);
      ws.close(1008, 'Session not found');
      return;
    }

    console.log('[server] WebSocket connection established:', {
      sessionId,
      protocol: protocol || 'website',
    });
    
    // Pass protocol and req to handler
    await handleClientConnection(ws, sessionId, protocol, req);
  });

  server
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
      console.log(`> WebSocket server ready on ws://${hostname}:${port}/api/voice/ws`);
    });
});

