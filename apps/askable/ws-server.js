/**
 * WebSocket-Only Server
 * 
 * This server handles only WebSocket connections for the voice proxy.
 * It runs alongside the Next.js dev/production server.
 * 
 * Usage:
 *   node ws-server.js
 */

const WebSocket = require('ws');
const http = require('http');

const port = parseInt(process.env.WS_PORT || '3001', 10);
const hostname = process.env.HOSTNAME || 'localhost';

// Import WebSocket handler
const { handleClientConnection, getSession } = require('./src/lib/websocket/voice-proxy.js');

// Create HTTP server (needed for WebSocket upgrade)
const server = http.createServer();

// Create WebSocket server
const wss = new WebSocket.Server({ 
  server,
  path: '/api/voice/ws',
});

wss.on('connection', async (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const sessionId = url.searchParams.get('sessionId');

  if (!sessionId) {
    console.error('[ws-server] No sessionId provided');
    ws.close(1008, 'Session ID required');
    return;
  }

  const session = await getSession(sessionId);
  if (!session) {
    console.error('[ws-server] Session not found:', sessionId);
    ws.close(1008, 'Session not found');
    return;
  }

  console.log('[ws-server] WebSocket connection established:', sessionId);
  await handleClientConnection(ws, sessionId);
});

server
  .once('error', (err) => {
    console.error('[ws-server] Error:', err);
    process.exit(1);
  })
  .listen(port, () => {
    console.log(`> WebSocket server ready on ws://${hostname}:${port}/api/voice/ws`);
  });

