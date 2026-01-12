import { NextRequest, NextResponse } from 'next/server';
import { checkQuota, incrementQuota } from '@/lib/redis';
import { getAgentConfigBySiteId, validateOrigin } from '@/lib/db/agentConfig';
import { ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';
import { storeSession } from '@/lib/websocket/session-storage';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';

export const runtime = 'nodejs';

/**
 * WebSocket Proxy for Gemini Native Audio
 * 
 * This endpoint validates the client request and returns connection information.
 * The actual WebSocket connection is handled by a separate WebSocket server
 * or through a custom Next.js server setup.
 * 
 * Flow:
 * 1. Client sends POST with siteId, fingerprint, language
 * 2. Server validates origin, checks quota, fetches agent config
 * 3. Server returns connection token and WebSocket URL
 * 4. Client connects to WebSocket proxy which relays to Google Gemini
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteId, fingerprint, language } = body;
    
    console.log('[voice-proxy] 📥 Request received:', {
      siteId,
      hasFingerprint: !!fingerprint,
      language: language || 'not provided (defaults to en)',
    });

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      );
    }

    if (!fingerprint) {
      return NextResponse.json(
        { error: 'fingerprint is required' },
        { status: 400 }
      );
    }

    // Security Check 1: Validate Origin header
    const origin = request.headers.get('origin');
    if (!origin) {
      return NextResponse.json(
        { error: 'Origin header is required' },
        { status: 400 }
      );
    }

    // Get agent configuration
    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    // Validate origin against allowed domains
    if (!validateOrigin(origin, agentConfig.allowedDomains || [])) {
      return NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 }
      );
    }

    // Security Check 2: Quota check using browser fingerprint
    const isLocalOrigin =
      origin.startsWith('http://localhost') ||
      origin.startsWith('http://127.0.0.1') ||
      origin.startsWith('http://0.0.0.0') ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1');

    const allowBypassEnv =
      process.env.ASKABLE_WIDGET_BYPASS_QUOTA === 'true' ||
      process.env.NODE_ENV === 'development' ||
      process.env.NODE_ENV !== 'production';

    const shouldBypassQuota = Boolean(
      isLocalOrigin && allowBypassEnv
    );

    if (!shouldBypassQuota) {
      const hasQuota = await checkQuota(fingerprint);
      if (!hasQuota) {
        return NextResponse.json(
          { error: 'Daily quota exceeded. Please try again tomorrow.' },
          { status: 429 }
        );
      }
      await incrementQuota(fingerprint);
    }

    // Build enhanced system prompt with language instructions
    const enhancedSystemPrompt = buildFullSystemPrompt(agentConfig.systemPrompt, language);

    // Get API key
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error('[voice-proxy] GOOGLE_GENERATIVE_AI_API_KEY is not set');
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

    // Return connection information
    // The WebSocket connection will be established via /api/voice/ws
    // In production, use separate WebSocket hostname (askable-ws.gentic.in)
    // In development, use WS_PORT if set (for separate WebSocket server)
    const protocol = origin.startsWith('https') ? 'wss' : 'ws';
    const host = request.headers.get('host') || 'localhost:3000';
    const hostname = host.split(':')[0]; // Extract hostname without port
    
    // WebSocket hostname - use environment variable or default
    // In production, defaults to askable-ws.gentic.in (separate subdomain)
    const wsHostname = process.env.WS_HOSTNAME || process.env.WEBSOCKET_HOSTNAME;
    
    // In production, use separate WebSocket hostname
    // In development with WS_PORT, use separate WebSocket server on different port
    const isProduction = process.env.NODE_ENV === 'production';
    const useSeparateWsServer = process.env.WS_PORT && !isProduction;
    
    let wsUrl: string;
    if (useSeparateWsServer) {
      // Development: Use separate WebSocket server on WS_PORT
      const wsPort = process.env.WS_PORT;
      wsUrl = `${protocol}://${hostname}:${wsPort}/api/voice/ws?sessionId=${sessionId}&protocol=website`;
    } else if (isProduction) {
      // Production: Use separate WebSocket hostname (askable-ws.gentic.in)
      // Default to askable-ws.gentic.in if not set via environment variable
      const wsHost = wsHostname || 'askable-ws.gentic.in';
      wsUrl = `${protocol}://${wsHost}/api/voice/ws?sessionId=${sessionId}&protocol=website`;
    } else {
      // Development: Use same hostname (omit port for standard ports)
      const hostPort = host.includes(':') ? host.split(':')[1] : null;
      const isStandardPort = hostPort === '80' || hostPort === '443' || !hostPort;
      
      if (isStandardPort) {
        // Omit port for standard ports - browser/reverse proxy will handle it
        wsUrl = `${protocol}://${hostname}/api/voice/ws?sessionId=${sessionId}&protocol=website`;
      } else {
        // Use explicit port for non-standard ports
        wsUrl = `${protocol}://${hostname}:${hostPort}/api/voice/ws?sessionId=${sessionId}&protocol=website`;
      }
    }

    return NextResponse.json({
      wsUrl,
      sessionId,
      model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
      language: language || 'en',
    }, {
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Origin',
      },
    });

  } catch (error: any) {
    console.error('[voice-proxy] Unexpected error:', {
      message: error?.message,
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
  const origin = request.headers.get('origin');
  
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Origin',
      'Access-Control-Max-Age': '86400',
    },
  });
}

