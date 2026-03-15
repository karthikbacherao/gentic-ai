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

const logger = createLogger('server');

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
      logger.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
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
    const url = new URL(req.url, `http://${req.headers.host}`);
    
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
    
    const protocol = url.searchParams.get('protocol') || 'exotel'; // Default to exotel for path-based connections

    if (!sessionId) {
      // For Exotel, sessionId might come from custom_parameters in start message
      // We'll handle that in the protocol handler
      if (protocol === 'exotel') {
        // Exotel will send sessionId in start message, use temporary ID
        sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      } else {
        logger.error('No sessionId provided');
        ws.close(1008, 'Session ID required');
        return;
      }
    }

    // For Exotel, we might not have session yet (it comes in start message)
    // For now, try to get session, but Exotel handler will handle missing sessions
    const session = await getSession(sessionId);
    if (!session && protocol !== 'exotel') {
      logger.error('Session not found:', sessionId);
      ws.close(1008, 'Session not found');
      return;
    }

    logger.info('WebSocket connection established:', {
      sessionId,
      protocol: protocol || 'website',
    });
    
    // Pass protocol and req to handler
    await handleClientConnection(ws, sessionId, protocol, req);
  });

  server
    .once('error', (err) => {
      logger.error('Server error:', err);
      process.exit(1);
    })
    .listen(port, () => {
      logger.info(`> Ready on http://${hostname}:${port}`);
      logger.info(`> WebSocket server ready on ws://${hostname}:${port}/api/voice/ws`);
    });
});

