/**
 * WebSocket-Only Server
 * 
 * This server handles only WebSocket connections for the voice proxy.
 * It runs alongside the Next.js dev/production server.
 * 
 * Usage:
 *   node ws-server.js
 */

// Load environment variables from .env files (before anything else)
// This matches Next.js behavior for loading .env files
// Priority order (later files override earlier ones):
// 1. .env
// 2. .env.local (always loaded, ignored by git)
// 3. .env.development / .env.production (based on NODE_ENV)
// 4. .env.development.local / .env.production.local (based on NODE_ENV, ignored by git)
require('dotenv').config({ path: '.env' });
require('dotenv').config({ path: '.env.local' });

const nodeEnv = process.env.NODE_ENV || 'development';
if (nodeEnv === 'development') {
  require('dotenv').config({ path: '.env.development' });
  require('dotenv').config({ path: '.env.development.local' });
} else if (nodeEnv === 'production') {
  require('dotenv').config({ path: '.env.production' });
  require('dotenv').config({ path: '.env.production.local' });
}

// Force immediate output
process.stdout.write('[ws-server] 🚀 Starting WebSocket server...\n');
process.stdout.write(`[ws-server] Node version: ${process.version}\n`);
process.stdout.write(`[ws-server] Working directory: ${process.cwd()}\n`);
process.stdout.write(`[ws-server] NODE_ENV: ${nodeEnv}\n`);
process.stdout.write(`[ws-server] ASKABLE_LOG_LEVEL: ${process.env.ASKABLE_LOG_LEVEL || 'not set'}\n`);

const WebSocket = require('ws');
const http = require('http');
const fs = require('fs/promises');
const path = require('path');

// Timestamp prefix when not production or ASKABLE_LOG_TIMESTAMPS is set
const getTimestampPrefix = () => {
  const wantTs =
    process.env.ASKABLE_LOG_TIMESTAMPS === 'true' ||
    process.env.ASKABLE_LOG_TIMESTAMPS === '1' ||
    process.env.NODE_ENV !== 'production';
  return wantTs ? `${new Date().toISOString()} ` : '';
};

// Simple logger wrapper for CommonJS (matches the TypeScript logger behavior)
const createLogger = (prefix) => {
  const prefixStr = prefix ? `[${prefix}]` : '';
  
  // Resolve log level (matches logger.ts logic)
  const resolveLogLevel = () => {
    const envLevel = (process.env.ASKABLE_LOG_LEVEL || '').trim().toLowerCase();
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    if (['debug', 'info', 'warn', 'error', 'off'].includes(envLevel)) {
      return envLevel;
    }
    
    return isDevelopment ? 'debug' : 'warn';
  };
  
  const effectiveLevel = resolveLogLevel();
  const LEVEL_ORDER = { debug: 10, info: 20, warn: 30, error: 40 };
  
  const shouldLog = (level) => {
    if (effectiveLevel === 'off') return false;
    const current = LEVEL_ORDER[effectiveLevel] || LEVEL_ORDER.warn;
    const incoming = LEVEL_ORDER[level] || LEVEL_ORDER.info;
    return incoming >= current;
  };
  
  return {
    debug: (message, ...args) => {
      if (shouldLog('debug')) {
        console.debug(`${getTimestampPrefix()}${prefixStr} ${message}`, ...args);
      }
    },
    info: (message, ...args) => {
      if (shouldLog('info')) {
        console.info(`${getTimestampPrefix()}${prefixStr} ${message}`, ...args);
      }
    },
    warn: (message, ...args) => {
      if (shouldLog('warn')) {
        console.warn(`${getTimestampPrefix()}${prefixStr} ${message}`, ...args);
      }
    },
    error: (message, ...args) => {
      if (shouldLog('error')) {
        console.error(`${getTimestampPrefix()}${prefixStr} ${message}`, ...args);
      }
    },
  };
};

const logger = createLogger('ws-server');

// In production, use WS_PORT if set, otherwise default to 8081
// In development, default to 3001
const defaultPort = process.env.NODE_ENV === 'production' ? 8080 : 3001;
const port = parseInt(process.env.WS_PORT || defaultPort.toString(), 10);
// Bind to 0.0.0.0 so cloudflared/tunnels connecting to 127.0.0.1:port can reach us (system HOSTNAME is often 'localhost' and can bind IPv6-only)
const hostname = process.env.WS_BIND_ADDRESS || '0.0.0.0';

logger.info('🚀 Starting WebSocket server...', {
  port,
  hostname,
  timestamp: new Date().toISOString(),
});
process.stdout.write(`[ws-server] Port: ${port}, Hostname: ${hostname}\n`);

// Perf instrumentation env sanity check
const perfInstr = process.env.ASKABLE_PERF_INSTRUMENTATION;
const perfEventFile = process.env.ASKABLE_PERF_EVENT_FILE;
if (perfInstr === '1' || perfInstr === 'true') {
  if (!perfEventFile) {
    logger.warn(
      'PERF instrumentation enabled but ASKABLE_PERF_EVENT_FILE is not set; upstream metrics will not be persisted from ws-server.'
    );
  } else {
    logger.info('PERF instrumentation active in ws-server', {
      ASKABLE_PERF_EVENT_FILE: perfEventFile,
    });
  }
} else if (perfEventFile) {
  logger.warn(
    'ASKABLE_PERF_EVENT_FILE is set but ASKABLE_PERF_INSTRUMENTATION is not enabled; no PERF events will be written from ws-server.'
  );
}

// Import WebSocket handler from JavaScript version
let handleClientConnection, getSession;
try {
  logger.debug('📦 Loading voice-proxy module...');
  const voiceProxy = require('./src/lib/websocket/voice-proxy.js');
  logger.debug('📦 Module loaded, extracting functions...');
  handleClientConnection = voiceProxy.handleClientConnection;
  getSession = voiceProxy.getSession;
  logger.info('✅ WebSocket handler loaded successfully', {
    hasHandleClientConnection: typeof handleClientConnection === 'function',
    hasGetSession: typeof getSession === 'function',
  });
} catch (error) {
  logger.error('❌ Failed to load WebSocket handler:', {
    message: error.message,
    stack: error.stack,
    name: error.name,
  });
  process.exit(1);
}

// Import JWT utilities
let verifyWebSocketToken, extractTokenFromRequest;
try {
  const jwtUtils = require('./src/lib/jwt.js');
  verifyWebSocketToken = jwtUtils.verifyWebSocketToken;
  extractTokenFromRequest = jwtUtils.extractTokenFromRequest;
  logger.info('✅ JWT utilities loaded successfully');
} catch (error) {
  logger.error('❌ Failed to load JWT utilities:', {
    message: error.message,
    stack: error.stack,
  });
  // Don't exit - token validation will be skipped if JWT utils fail to load
  logger.warn('⚠️ JWT token validation will be disabled');
}

function isAuthorizedPerfRequest(req) {
  const adminToken = process.env.PERF_ADMIN_TOKEN;
  const provided = req.headers['x-perf-admin-token'];
  return !!adminToken && !!provided && provided === adminToken;
}

async function handlePerfEventsHttp(req, res) {
  if (!isAuthorizedPerfRequest(req)) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'unauthorized' }));
    return;
  }
  const eventFile = process.env.ASKABLE_PERF_EVENT_FILE;
  if (!eventFile) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'ASKABLE_PERF_EVENT_FILE is not set on ws-server' }));
    return;
  }

  if (req.method === 'GET') {
    try {
      const body = await fs.readFile(eventFile, 'utf8');
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(body);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'failed_to_read_events', message: msg }));
    }
    return;
  }

  if (req.method === 'POST') {
    const dir = path.dirname(eventFile);
    const base = path.basename(eventFile);
    const rotated = path.join(dir, `${base}.${Date.now()}.bak`);
    try {
      await fs.mkdir(dir, { recursive: true });
      try {
        await fs.rename(eventFile, rotated);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (!msg.includes('ENOENT')) throw e;
      }
      await fs.writeFile(eventFile, '', 'utf8');
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: true, activeFile: eventFile, rotatedFile: rotated }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'failed_to_rotate_events', message: msg }));
    }
    return;
  }

  res.statusCode = 405;
  res.setHeader('Allow', 'GET, POST');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'method_not_allowed' }));
}

// Create HTTP server (needed for WebSocket upgrade + perf events endpoint)
const server = http.createServer((req, res) => {
  const pathname = (req.url || '').split('?')[0] || '';
  if (pathname === '/api/perf/events') {
    void handlePerfEventsHttp(req, res);
    return;
  }
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'not_found' }));
});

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
  // Log immediately so we know the WebSocket upgrade reached this server (helps debug 502 when using ngrok)
  logger.info('🔌 [ws-server] WebSocket connection received', {
    url: req.url,
    host: req.headers.host,
    connection: 'upgrade OK',
  });

  let url;
  try {
    url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch (urlErr) {
    logger.error('❌ [ws-server] Invalid request URL', { url: req.url, host: req.headers.host, error: urlErr.message });
    ws.close(1011, 'Invalid URL');
    return;
  }

  // Try to parse from path first: /api/voice/ws/{sessionId}/{callSid}/{from}
  let sessionId = null;
  let callSid = null;
  let from = null;
  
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
  
  const userAgent = ((req.headers['user-agent']) || '').toLowerCase();
  const protocol = (() => {
    const explicit = ((url.searchParams.get('protocol')) || '').toLowerCase();
    if (explicit === 'twilio' || explicit === 'exotel' || explicit === 'website') {
      return explicit;
    }
    if (url.searchParams.get('twilio') === 'true' || (req.url && req.url.includes('/twilio'))) {
      return 'twilio';
    }
    if (userAgent.includes('twilio')) {
      return 'twilio';
    }
    return 'exotel';
  })(); // Telephony defaults to exotel when no Twilio signal is present
  
  // Extract sample rate from query parameters (defaults to 8000)
  // Valid values: 8000, 16000, 24000
  const sampleRateParam = url.searchParams.get('sample-rate') || url.searchParams.get('sampleRate');
  const allQueryParams = Object.fromEntries(url.searchParams.entries());
  
  logger.info('🔍 [Sample Rate Debug] Query parameters received', {
    fullUrl: req.url,
    allQueryParams,
    sampleRateParam: sampleRateParam || 'NOT FOUND',
    hasSampleRate: !!sampleRateParam,
  });
  
  const validSampleRates = [8000, 16000, 24000];
  // Will be set after we have session (session.sampleRate from get-vapi-url when Exotel strips query params)
  let finalSampleRate = 8000;
  if (sampleRateParam) {
    const sampleRate = parseInt(sampleRateParam, 10);
    finalSampleRate = validSampleRates.includes(sampleRate) ? sampleRate : 8000;
  }

  if (!sampleRateParam) {
    logger.info('🔍 [Sample Rate Debug] No sample-rate in WebSocket URL; will use session.sampleRate if available after lookup', {
      url: req.url,
      allQueryParams,
    });
  } else if (parseInt(sampleRateParam, 10) !== finalSampleRate) {
    logger.warn('⚠️ [Sample Rate Debug] Invalid sample rate parameter', {
      provided: sampleRateParam,
      parsed: parseInt(sampleRateParam, 10),
      using: finalSampleRate,
    });
  } else {
    logger.info('✅ [Sample Rate Debug] Sample rate parameter found and valid', {
      sampleRateParam,
      finalSampleRate,
    });
  }

  // Extract and validate JWT token (for website protocol)
  let token = null;
  let tokenPayload = null;
  if (extractTokenFromRequest && verifyWebSocketToken) {
    token = extractTokenFromRequest(url, req.headers);
    if (token) {
      tokenPayload = verifyWebSocketToken(token);
      if (!tokenPayload) {
        logger.error('❌ Invalid or expired JWT token', {
          url: req.url,
          protocol,
        });
        ws.close(1008, 'Invalid authentication token');
        return;
      }
      
      // Validate token matches sessionId if both are present
      if (sessionId && tokenPayload.sessionId && tokenPayload.sessionId !== sessionId) {
        logger.error('❌ Token sessionId mismatch', {
          tokenSessionId: tokenPayload.sessionId,
          urlSessionId: sessionId,
        });
        ws.close(1008, 'Token session mismatch');
        return;
      }
      
      // Use sessionId from token if not in URL (for website protocol)
      if (!sessionId && tokenPayload.sessionId && protocol === 'website') {
        sessionId = tokenPayload.sessionId;
        logger.debug('📝 Using sessionId from token', { sessionId });
      }
      
      logger.info('✅ JWT token validated', {
        sessionId: tokenPayload.sessionId,
        siteId: tokenPayload.siteId,
      });
    } else if (protocol === 'website') {
      // Website protocol requires token
      logger.warn('⚠️ No token provided for website protocol', {
        url: req.url,
        protocol,
      });
      // Allow connection but log warning (backward compatibility)
      // In future, we can make this mandatory: ws.close(1008, 'Token required');
    }
  }

  logger.info('🔌 New WebSocket connection attempt', {
    url: req.url,
    protocol,
    hasSessionId: !!sessionId,
    sessionId: sessionId || 'N/A',
    hasToken: !!token,
    tokenValid: !!tokenPayload,
    callSid: callSid || 'N/A',
    from: from || 'N/A',
    sampleRate: finalSampleRate,
    sampleRateSource: sampleRateParam ? 'query-param' : 'default',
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

  // When Exotel/ngrok strips query params, use sample rate stored in session (set by get-vapi-url)
  if (!sampleRateParam && session?.sampleRate && validSampleRates.includes(session.sampleRate)) {
    finalSampleRate = session.sampleRate;
    logger.info('🔍 [Sample Rate Debug] Using session.sampleRate (query params not present)', {
      sampleRate: finalSampleRate,
      sessionId,
    });
  } else if (!sampleRateParam) {
    logger.warn('⚠️ [Sample Rate Debug] No sample-rate in URL and none in session, using default', {
      usingDefault: finalSampleRate,
      sessionId,
    });
  }
  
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
  
  // Pass protocol, sample rate, and req to handler
  try {
    logger.debug('🚀 Calling handleClientConnection', {
      sessionId,
      protocol,
      sampleRate: finalSampleRate,
    });
    
    // Store sample rate and phone number in req object for handler to access
    req.sampleRate = finalSampleRate;
    req.phoneNumber = from || null;
    
    await handleClientConnection(ws, sessionId, protocol, req);
    
    logger.info('✅ handleClientConnection completed', {
      sessionId,
      protocol,
      totalTimeMs: Date.now() - connectionStartTime,
    });
  } catch (error) {
    logger.error('❌ Error in handleClientConnection', {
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

