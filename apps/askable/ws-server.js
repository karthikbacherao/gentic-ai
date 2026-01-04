/**
 * WebSocket-Only Server
 * 
 * This server handles only WebSocket connections for the voice proxy.
 * It runs alongside the Next.js dev/production server.
 * 
 * Usage:
 *   node ws-server.js
 */

// Force immediate output
process.stdout.write('[ws-server] 🚀 Starting WebSocket server...\n');
process.stdout.write(`[ws-server] Node version: ${process.version}\n`);
process.stdout.write(`[ws-server] Working directory: ${process.cwd()}\n`);

const WebSocket = require('ws');
const http = require('http');

const port = parseInt(process.env.WS_PORT || '3001', 10);
const hostname = process.env.HOSTNAME || 'localhost';

console.log('[ws-server] 🚀 Starting WebSocket server...', {
  port,
  hostname,
  timestamp: new Date().toISOString(),
});
process.stdout.write(`[ws-server] Port: ${port}, Hostname: ${hostname}\n`);

// Import WebSocket handler from JavaScript version
let handleClientConnection, getSession;
try {
  console.log('[ws-server] 📦 Loading voice-proxy module...');
  const voiceProxy = require('./src/lib/websocket/voice-proxy.js');
  console.log('[ws-server] 📦 Module loaded, extracting functions...');
  handleClientConnection = voiceProxy.handleClientConnection;
  getSession = voiceProxy.getSession;
  console.log('[ws-server] ✅ WebSocket handler loaded successfully', {
    hasHandleClientConnection: typeof handleClientConnection === 'function',
    hasGetSession: typeof getSession === 'function',
  });
} catch (error) {
  console.error('[ws-server] ❌ Failed to load WebSocket handler:', {
    message: error.message,
    stack: error.stack,
    name: error.name,
  });
  process.exit(1);
}

// Create HTTP server (needed for WebSocket upgrade)
const server = http.createServer();

// Create WebSocket server
// Use verifyClient to accept all paths starting with /api/voice/ws
const wss = new WebSocket.Server({ 
  server,
  verifyClient: (info) => {
    // Accept connections to /api/voice/ws and sub-paths
    const path = info.req.url?.split('?')[0] || '';
    return path.startsWith('/api/voice/ws');
  },
});

wss.on('connection', async (ws, req) => {
  const connectionStartTime = Date.now();
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  
  // Try to parse from path first: /api/voice/ws/{sessionId}/{callSid}/{from}
  let sessionId = null;
  let callSid = null;
  let from = null;
  
  const pathMatch = req.url?.match(/^\/api\/voice\/ws\/([^\/]+)(?:\/([^\/]+))?(?:\/([^\/]+))?/);
  if (pathMatch) {
    sessionId = decodeURIComponent(pathMatch[1]);
    callSid = pathMatch[2] ? decodeURIComponent(pathMatch[2]) : null;
    from = pathMatch[3] ? decodeURIComponent(pathMatch[3]) : null;
    console.log('[ws-server] 📍 Parsed path parameters', {
      sessionId,
      callSid,
      from,
      path: req.url,
    });
  }
  
  // Fallback to query parameters if not in path
  if (!sessionId) {
    sessionId = url.searchParams.get('sessionId');
  }
  if (!callSid) {
    callSid = url.searchParams.get('callSid');
  }
  if (!from) {
    from = url.searchParams.get('from');
  }
  
  const protocol = url.searchParams.get('protocol') || 'exotel'; // Default to exotel for path-based connections

  console.log('[ws-server] 🔌 New WebSocket connection attempt', {
    url: req.url,
    protocol,
    hasSessionId: !!sessionId,
    sessionId: sessionId || 'N/A',
    callSid: callSid || 'N/A',
    from: from || 'N/A',
    headers: {
      host: req.headers.host,
      'user-agent': req.headers['user-agent']?.substring(0, 100),
      origin: req.headers.origin,
    },
    timestamp: new Date().toISOString(),
  });

  if (!sessionId) {
    // For Exotel, sessionId might come from custom_parameters in start message
    // We'll handle that in the protocol handler
    if (protocol === 'exotel') {
      // Exotel will send sessionId in start message, use temporary ID
      sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      console.log('[ws-server] 📝 Generated temporary sessionId for Exotel', {
        sessionId,
        reason: 'Will be replaced by session from start message',
      });
    } else {
      console.error('[ws-server] ❌ No sessionId provided and not Exotel protocol');
      ws.close(1008, 'Session ID required');
      return;
    }
  }

  // For Exotel, we might not have session yet (it comes in start message)
  // For now, try to get session, but Exotel handler will handle missing sessions
  console.log('[ws-server] 🔍 Looking up session', {
    sessionId,
    protocol,
  });
  
  const session = await getSession(sessionId);
  
  if (!session && protocol !== 'exotel') {
    console.error('[ws-server] ❌ Session not found:', {
      sessionId,
      protocol,
    });
    ws.close(1008, 'Session not found');
    return;
  }

  const connectionSetupTime = Date.now() - connectionStartTime;
  console.log('[ws-server] ✅ WebSocket connection established', {
    sessionId,
    protocol,
    hasSession: !!session,
    sessionSiteId: session?.siteId,
    setupTimeMs: connectionSetupTime,
    timestamp: new Date().toISOString(),
  });
  
  // Pass protocol and req to handler
  try {
    console.log('[ws-server] 🚀 Calling handleClientConnection', {
      sessionId,
      protocol,
    });
    
    await handleClientConnection(ws, sessionId, protocol, req);
    
    console.log('[ws-server] ✅ handleClientConnection completed', {
      sessionId,
      protocol,
      totalTimeMs: Date.now() - connectionStartTime,
    });
  } catch (error) {
    console.error('[ws-server] ❌ Error in handleClientConnection', {
      sessionId,
      protocol,
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    });
    
    if (ws.readyState === WebSocket.OPEN) {
      ws.close(1011, 'Handler error');
    }
  }
});

// Add error handler before listen
server.once('error', (err) => {
  console.error('[ws-server] ❌ Server error:', {
    message: err.message,
    code: err.code,
    stack: err.stack,
  });
  process.exit(1);
});

// Start listening
console.log(`[ws-server] 📡 Attempting to listen on ${hostname}:${port}...`);
server.listen(port, hostname, () => {
  const address = server.address();
  console.log(`[ws-server] ✅ WebSocket server ready on ws://${hostname}:${port}/api/voice/ws`);
  console.log(`[ws-server] 📡 Listening for connections...`);
  console.log(`[ws-server] Server address:`, address);
});

// Also listen for the listening event
server.on('listening', () => {
  console.log('[ws-server] 🎧 Server is now listening');
});

// Log when server closes
server.on('close', () => {
  console.log('[ws-server] 🔌 Server closed');
});

