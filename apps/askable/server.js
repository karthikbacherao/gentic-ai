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
const hostname = process.env.HOSTNAME || 'localhost';
// Use different port for WebSocket server when running alongside next dev/start
const port = parseInt(process.env.PORT || process.env.WS_PORT || '3001', 10);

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

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const sessionId = url.searchParams.get('sessionId');

    if (!sessionId) {
      console.error('[server] No sessionId provided');
      ws.close(1008, 'Session ID required');
      return;
    }

    const session = getSession(sessionId);
    if (!session) {
      console.error('[server] Session not found:', sessionId);
      ws.close(1008, 'Session not found');
      return;
    }

    console.log('[server] WebSocket connection established:', sessionId);
    handleClientConnection(ws, sessionId);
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

