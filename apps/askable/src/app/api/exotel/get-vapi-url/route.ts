import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getAgentConfigBySiteId, validateOrigin } from '@/lib/db/agentConfig';
import { ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';
import { storeSession } from '@/lib/websocket/session-storage';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';
import crypto from 'crypto';

export const runtime = 'nodejs';

const logger = createLogger('exotel-vapi-url');

/**
 * Generate fingerprint from Exotel call details
 */
function generateFingerprint(callSid: string, from: string): string {
  const combined = `${callSid}_${from}_${Date.now()}`;
  return crypto.createHash('sha256').update(combined).digest('hex').substring(0, 32);
}

/**
 * Build WSS URL with custom parameters
 * Validates: max 3 params, total query string length <= 256 chars
 */
function buildWssUrlWithParams(
  baseWssUrl: string,
  customParams: Record<string, string>
): string {
  // Limit to max 3 params
  const paramEntries = Object.entries(customParams).slice(0, 3);
  
  if (paramEntries.length === 0) {
    return baseWssUrl;
  }

  // Build query string
  const queryParams = new URLSearchParams();
  for (const [key, value] of paramEntries) {
    queryParams.append(key, value);
  }

  const queryString = queryParams.toString();
  
  // Validate total length of params (query string) <= 256
  if (queryString.length > 256) {
    logger.warn('Query string exceeds 256 chars, truncating', {
      originalLength: queryString.length,
      params: paramEntries,
    });
    
    // Truncate values if needed
    const truncatedParams: Record<string, string> = {};
    let currentLength = 0;
    
    for (const [key, value] of paramEntries) {
      const keyPart = `${key}=`;
      const maxValueLength = 256 - currentLength - keyPart.length - (Object.keys(truncatedParams).length > 0 ? 1 : 0); // -1 for &
      
      if (maxValueLength <= 0) {
        break;
      }
      
      const truncatedValue = value.length > maxValueLength 
        ? value.substring(0, maxValueLength)
        : value;
      
      truncatedParams[key] = truncatedValue;
      currentLength += keyPart.length + truncatedValue.length + (Object.keys(truncatedParams).length > 1 ? 1 : 0);
      
      if (currentLength >= 256) {
        break;
      }
    }
    
    const truncatedQuery = new URLSearchParams(truncatedParams).toString();
    return `${baseWssUrl}?${truncatedQuery}`;
  }

  return `${baseWssUrl}?${queryString}`;
}

/**
 * GET /api/exotel/get-vapi-url
 * 
 * Exotel calls this endpoint with query parameters:
 * - From: Caller's phone number
 * - To: Called number
 * - CallSid: Unique call session ID
 * - Other Exotel parameters
 * 
 * Returns a dynamic WSS URL with custom parameters for Exotel to connect to.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Extract Exotel parameters
    const from = searchParams.get('From') || '';
    const to = searchParams.get('To') || '';
    const callSid = searchParams.get('CallSid') || '';
    const accountSid = searchParams.get('AccountSid') || '';
    
    logger.info('📥 [Exotel] VAPI URL request received', {
      from,
      to,
      callSid,
      accountSid,
      allParams: Object.fromEntries(searchParams.entries()),
    });

    if (!callSid) {
      return NextResponse.json(
        { error: 'CallSid is required' },
        { status: 400 }
      );
    }

    // Get siteId from query params or environment variable
    // Exotel can pass siteId as a custom parameter
    const siteId = searchParams.get('siteId') || 
                   searchParams.get('agentId') || 
                   process.env.EXOTEL_DEFAULT_SITE_ID ||
                   'test-widget-agent-001'; // fallback for testing

    // Get agent configuration first to determine allowed origin
    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      logger.error('❌ [Exotel] Agent not found', { siteId });
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    // Generate fingerprint from call details
    const fingerprint = generateFingerprint(callSid, from);

    // Get language from query params (optional)
    const language = searchParams.get('language') || 'en';

    logger.info('🔧 [Exotel] Creating session directly', {
      siteId,
      fingerprint: fingerprint.substring(0, 8) + '...',
      language,
    });

    // Directly create session (skip HTTP call to avoid fetch failures)
    // Build enhanced system prompt with language instructions
    const enhancedSystemPrompt = buildFullSystemPrompt(agentConfig.systemPrompt, language);

    // Get API key
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      logger.error('❌ [Exotel] GOOGLE_GENERATIVE_AI_API_KEY not set');
      return NextResponse.json(
        { error: 'Server configuration error: API key not set' },
        { status: 500 }
      );
    }

    // Generate session ID
    const sessionId = `session_${Date.now()}_${fingerprint.substring(0, 8)}`;

    // Store session info for WebSocket handler
    await storeSession(sessionId, {
      sessionId,
      siteId,
      fingerprint,
      systemPrompt: enhancedSystemPrompt,
      apiKey: apiKey,
      model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
      language: language || 'en',
    });

    logger.info('✅ [Exotel] Session created directly', {
      sessionId,
    });

    // Build WSS URL with path-based parameters: /api/voice/ws/{sessionId}/{callSid}/{from}
    // Use hostname from incoming request for flexibility
    const requestUrl = new URL(request.url);
    const requestHost = request.headers.get('host') || requestUrl.host || 'askable.gentic.in';
    const hostParts = requestHost.split(':');
    const hostname = hostParts[0];
    const hostPort = hostParts[1] || null;
    
    // Determine if we're in development
    const isProduction = process.env.NODE_ENV === 'production';
    
    // Check if WebSocket server is running on a separate port (WS_PORT)
    // This can be set in both development and production
    const wsServerPort = process.env.WS_PORT;
    
    // In development, always use ngrok URL (Exotel needs a public URL)
    // In production, use the request hostname (works for any domain/proxy setup)
    let wssHost: string;
    let wssPort: string | null = null;
    
    if (!isProduction) {
      // Development - always use ngrok URL (no port needed, ngrok handles it)
      wssHost = 'allowed-fully-husky.ngrok-free.app';
      logger.debug('Using ngrok URL for development', { wssHost });
    } else {
      // Production - use request hostname
      wssHost = hostname;
      
      // If WS_PORT is set, use that port (WebSocket server is running separately)
      if (wsServerPort) {
        wssPort = wsServerPort;
        logger.debug('Using WS_PORT from environment', { wssHost, wssPort, wsServerPort });
      } else {
        // Handle port from request: omit standard ports (80/443), include non-standard ports
        // Standard ports are omitted because reverse proxies/browsers handle them automatically
        const isStandardPort = hostPort === '80' || hostPort === '443' || !hostPort;
        if (!isStandardPort) {
          wssPort = hostPort;
        }
        logger.debug('Using request hostname port', { wssHost, wssPort, hostPort });
      }
    }
    
    // Determine protocol - always use wss:// for Exotel (secure WebSocket)
    const wsProtocol = 'wss';
    
    // Encode path segments (URL encode to handle special characters)
    const encodedSessionId = encodeURIComponent(sessionId);
    const encodedCallSid = callSid ? encodeURIComponent(callSid) : '';
    const encodedFrom = from ? encodeURIComponent(from) : '';
    
    // Build path: /api/voice/ws/{sessionId}/{callSid}/{from}
    // Format: /sessionId/sid/ph where sid=callSid, ph=phone (from)
    let pathSegments = `/api/voice/ws/${encodedSessionId}`;
    if (encodedCallSid) {
      pathSegments += `/${encodedCallSid}`;
    }
    if (encodedFrom) {
      pathSegments += `/${encodedFrom}`;
    }
    
    // Build WSS URL with optional port
    const wssUrl = wssPort 
      ? `${wsProtocol}://${wssHost}:${wssPort}${pathSegments}`
      : `${wsProtocol}://${wssHost}${pathSegments}`;

    logger.info('✅ [Exotel] VAPI URL generated with path parameters', {
      wssUrl,
      sessionId,
      callSid,
      from,
      pathSegments,
    });

    // Return the WSS URL (path parameters are embedded in the URL)
    return NextResponse.json({
      url: wssUrl,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error: any) {
    logger.error('❌ [Exotel] Unexpected error in get-vapi-url', {
      error: error?.message,
      stack: error?.stack,
    });
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error?.message || 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

