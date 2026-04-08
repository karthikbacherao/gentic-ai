/**
 * WebSocket-Only Server
 * 
 * This server handles only WebSocket connections for the voice proxy.
 * It runs alongside the Next.js dev/production server.
 * 
 * Usage:
 *   tsx ws-server.ts
 */

import WebSocket, { WebSocketServer } from 'ws';
import http from 'http';
import { handleClientConnection } from './src/lib/websocket/voice-proxy';
import { getSession } from './src/lib/websocket/session-storage';
import { createLogger } from './src/lib/utils/logger';

const logger = createLogger('ws-server');

const port = parseInt(process.env.WS_PORT || '3001', 10);
const hostname = process.env.HOSTNAME || 'localhost';

// Force immediate output
process.stdout.write('[ws-server] 🚀 Starting WebSocket server...\n');
process.stdout.write(`[ws-server] Node version: ${process.version}\n`);
process.stdout.write(`[ws-server] Working directory: ${process.cwd()}\n`);

logger.info('🚀 Starting WebSocket server...', {
  port,
  hostname,
  timestamp: new Date().toISOString(),
});
process.stdout.write(`[ws-server] Port: ${port}, Hostname: ${hostname}\n`);

logger.info('✅ WebSocket handler loaded successfully', {
  hasHandleClientConnection: typeof handleClientConnection === 'function',
  hasGetSession: typeof getSession === 'function',
});

// Create HTTP server (needed for WebSocket upgrade)
const server = http.createServer();

// Create WebSocket server
// Use verifyClient to accept all paths starting with /api/voice/ws
const wss = new WebSocketServer({ 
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
  let sessionId: string | null = null;
  let callSid: string | null = null;
  let from: string | null = null;
  
  const pathMatch = req.url?.match(/^\/api\/voice\/ws\/([^\/]+)(?:\/([^\/]+))?(?:\/([^\/]+))?/);
  if (pathMatch) {
    sessionId = decodeURIComponent(pathMatch[1]);
    callSid = pathMatch[2] ? decodeURIComponent(pathMatch[2]) : null;
    from = pathMatch[3] ? decodeURIComponent(pathMatch[3]) : null;
    logger.debug('📍 Parsed path parameters', {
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
  
  const userAgent = (req.headers['user-agent'] || '').toLowerCase();
  const protocol = (() => {
    const explicit = (url.searchParams.get('protocol') || '').toLowerCase();
    if (explicit === 'twilio' || explicit === 'exotel' || explicit === 'website') {
      return explicit;
    }
    if (url.searchParams.get('twilio') === 'true' || req.url?.includes('/twilio')) {
      return 'twilio';
    }
    if (userAgent.includes('twilio')) {
      return 'twilio';
    }
    return 'exotel';
  })(); // Telephony defaults to exotel when no Twilio signal is present

  logger.info('🔌 New WebSocket connection attempt', {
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
      logger.debug('📝 Generated temporary sessionId for Exotel', {
        sessionId,
        reason: 'Will be replaced by session from start message',
      });
    } else {
      logger.error('❌ No sessionId provided and not Exotel protocol');
      ws.close(1008, 'Session ID required');
      return;
    }
  }

  // For Exotel, we might not have session yet (it comes in start message)
  // For now, try to get session, but Exotel handler will handle missing sessions
  logger.debug('🔍 Looking up session', {
    sessionId,
    protocol,
  });
  
  const session = await getSession(sessionId);
  
  if (!session && protocol !== 'exotel') {
    logger.error('❌ Session not found:', {
      sessionId,
      protocol,
    });
    ws.close(1008, 'Session not found');
    return;
  }

  const connectionSetupTime = Date.now() - connectionStartTime;
  logger.info('✅ WebSocket connection established', {
    sessionId,
    protocol,
    hasSession: !!session,
    sessionSiteId: session?.siteId,
    setupTimeMs: connectionSetupTime,
    timestamp: new Date().toISOString(),
  });
  
  // Pass protocol and req to handler (including phone number from URL path)
  try {
    logger.debug('🚀 Calling handleClientConnection', {
      sessionId,
      protocol,
      phoneNumber: from || null,
    });
    
    const reqWithPhoneNumber = {
      ...req,
      phoneNumber: from || null,
    };
    
    await handleClientConnection(ws, sessionId, protocol as 'website' | 'exotel' | 'twilio', reqWithPhoneNumber);
    
    logger.info('✅ handleClientConnection completed', {
      sessionId,
      protocol,
      totalTimeMs: Date.now() - connectionStartTime,
    });
  } catch (error) {
    logger.error('❌ Error in handleClientConnection', {
      sessionId,
      protocol,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    });
    
    if (ws.readyState === WebSocket.OPEN) {
      ws.close(1011, 'Handler error');
    }
  }
});

// Add error handler before listen
server.once('error', (err: NodeJS.ErrnoException) => {
  logger.error('❌ Server error:', {
    message: err.message,
    code: err.code,
    stack: err.stack,
  });
  process.exit(1);
});

// Start listening
logger.info(`📡 Attempting to listen on ${hostname}:${port}...`);
server.listen(port, hostname, () => {
  const address = server.address();
  logger.info(`✅ WebSocket server ready on ws://${hostname}:${port}/api/voice/ws`);
  logger.info(`📡 Listening for connections...`);
  logger.info(`Server address:`, address);
});

// Also listen for the listening event
server.on('listening', () => {
  logger.info('🎧 Server is now listening');
});

// Log when server closes
server.on('close', () => {
  logger.info('🔌 Server closed');
});

