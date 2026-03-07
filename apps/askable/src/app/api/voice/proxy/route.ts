import { NextRequest, NextResponse } from 'next/server';
import { checkQuota, incrementQuota } from '@/lib/redis';
import { getAgentConfigBySiteId, getResolvedVoiceName, validateOrigin } from '@/lib/db/agentConfig';
import { ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';
import { storeSession } from '@/lib/websocket/session-storage';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';
import { generateWebSocketToken } from '@/lib/jwt';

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

/**
 * Helper function to add CORS headers to any response
 */
function addCorsHeaders(response: NextResponse, origin: string | null): NextResponse {
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteId, fingerprint, language } = body;
    
    console.log('[voice-proxy] 📥 Request received:', {
      siteId,
      hasFingerprint: !!fingerprint,
      language: language || 'not provided (defaults to en)',
    });

    // Get origin early for CORS headers
    const origin = request.headers.get('origin');

    if (!siteId) {
      const response = NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      );
      return addCorsHeaders(response, origin);
    }

    if (!fingerprint) {
      const response = NextResponse.json(
        { error: 'fingerprint is required' },
        { status: 400 }
      );
      return addCorsHeaders(response, origin);
    }

    // Security Check 1: Validate Origin header
    if (!origin) {
      const response = NextResponse.json(
        { error: 'Origin header is required' },
        { status: 400 }
      );
      // Still add CORS headers even for missing origin (allows wildcard)
      response.headers.set('Access-Control-Allow-Origin', '*');
      response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
      return response;
    }

    // Get agent configuration
    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      const response = NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
      return addCorsHeaders(response, origin);
    }

    // Log retrieved agent configuration
    console.log('[voice-proxy] ✅ Agent config retrieved:', {
      siteId,
      tenantId: agentConfig.tenantId,
      userId: agentConfig.userId,
      hasSystemPrompt: !!agentConfig.systemPrompt,
      systemPromptLength: agentConfig.systemPrompt?.length || 0,
      languageCode: agentConfig.languageCode,
      allowedDomains: agentConfig.allowedDomains || [],
      collectDataEnabled: agentConfig.collectDataEnabled || false,
      enableEcommerce: agentConfig.enableEcommerce || false,
      enableHandoff: agentConfig.enableHandoff || false,
      handoffPhoneNumbers: agentConfig.handoffConfig?.handoffPhoneNumbers?.length ?? 0,
      eCommerce: agentConfig.eCommerce ? {
        shopifyUrl: agentConfig.eCommerce.shopifyUrl,
        enableSearchProducts: agentConfig.eCommerce.enableSearchProducts || false,
        enableAddToCart: agentConfig.eCommerce.enableAddToCart || false,
        enableBeginCheckout: agentConfig.eCommerce.enableBeginCheckout || false,
      } : undefined,
      widgetUi: agentConfig.widgetUi ? {
        hasColor: !!agentConfig.widgetUi.color,
        hasStatusTexts: !!agentConfig.widgetUi.statusTexts,
      } : undefined,
    });

    // Validate origin against allowed domains
    if (!validateOrigin(origin, agentConfig.allowedDomains || [])) {
      const response = NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 }
      );
      return addCorsHeaders(response, origin);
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
        const response = NextResponse.json(
          { error: 'Daily quota exceeded. Please try again tomorrow.' },
          { status: 429 }
        );
        return addCorsHeaders(response, origin);
      }
      await incrementQuota(fingerprint);
    }

    // Use languageCode from agent config, fallback to request body, then default to 'en'
    const finalLanguage = agentConfig.languageCode || language || 'en';
    
    // Build enhanced system prompt with language instructions, e-commerce, and LeadsQual when present
    const enhancedSystemPrompt = buildFullSystemPrompt(
      agentConfig.systemPrompt,
      finalLanguage,
      agentConfig.enableEcommerce ? agentConfig.eCommerce : undefined,
      agentConfig.leadsQualConfig ?? undefined,
      agentConfig.preSalesConfig ?? undefined
    );

    // Get API key
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error('[voice-proxy] GOOGLE_GENERATIVE_AI_API_KEY is not set');
      const response = NextResponse.json(
        { error: 'Server configuration error: API key not set' },
        { status: 500 }
      );
      return addCorsHeaders(response, origin);
    }

    // Generate session ID
    const sessionId = `session_${Date.now()}_${fingerprint.substring(0, 8)}`;

    // Generate JWT token for WebSocket authentication
    const token = generateWebSocketToken(sessionId, siteId, fingerprint);

    // Store session info for WebSocket handler (collectDataEnabled enables send_collected_data tool for leads agents)
    const voiceName = getResolvedVoiceName(agentConfig, finalLanguage);
    await storeSession(sessionId, {
      sessionId,
      siteId,
      fingerprint,
      systemPrompt: enhancedSystemPrompt,
      apiKey: apiKey,
      model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
      language: finalLanguage,
      voiceName,
      collectDataEnabled: agentConfig.collectDataEnabled === true,
      enableEcommerce: agentConfig.enableEcommerce === true,
      eCommerceConfig: agentConfig.enableEcommerce && agentConfig.eCommerce
        ? {
            shopifyUrl: agentConfig.eCommerce.shopifyUrl,
            enableSearchProducts: agentConfig.eCommerce.enableSearchProducts === true,
            enableAddToCart: agentConfig.eCommerce.enableAddToCart === true,
            enableBeginCheckout: agentConfig.eCommerce.enableBeginCheckout === true,
          }
        : undefined,
      // AS-WS-2-9: PreSales with transfer_to_agent uses preSalesConfig.transferConfig for handoff
      enableHandoff:
        agentConfig.enableHandoff === true ||
        (agentConfig.preSalesConfig?.outcomes?.includes('transfer_to_agent') &&
          !!agentConfig.preSalesConfig.transferConfig?.handoffPhoneNumbers?.length),
      handoffConfig: (() => {
        if (agentConfig.enableHandoff && agentConfig.handoffConfig) {
          return {
            handoffPhoneNumbers: agentConfig.handoffConfig.handoffPhoneNumbers,
            qualificationConfig: agentConfig.handoffConfig.qualificationConfig,
          };
        }
        if (agentConfig.preSalesConfig?.outcomes?.includes('transfer_to_agent') && agentConfig.preSalesConfig.transferConfig?.handoffPhoneNumbers?.length) {
          return {
            handoffPhoneNumbers: agentConfig.preSalesConfig.transferConfig.handoffPhoneNumbers,
            qualificationConfig: agentConfig.preSalesConfig.transferConfig.qualificationConfig,
          };
        }
        return undefined;
      })(),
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
      wsUrl = `${protocol}://${hostname}:${wsPort}/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${encodeURIComponent(token)}`;
    } else if (isProduction) {
      // Production: Use separate WebSocket hostname (askable-ws.gentic.in)
      // Default to askable-ws.gentic.in if not set via environment variable
      const wsHost = wsHostname || 'askable-ws.gentic.in';
      wsUrl = `${protocol}://${wsHost}/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${encodeURIComponent(token)}`;
    } else {
      // Development: Use same hostname (omit port for standard ports)
      const hostPort = host.includes(':') ? host.split(':')[1] : null;
      const isStandardPort = hostPort === '80' || hostPort === '443' || !hostPort;
      
      if (isStandardPort) {
        // Omit port for standard ports - browser/reverse proxy will handle it
        wsUrl = `${protocol}://${hostname}/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${encodeURIComponent(token)}`;
      } else {
        // Use explicit port for non-standard ports
        wsUrl = `${protocol}://${hostname}:${hostPort}/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${encodeURIComponent(token)}`;
      }
    }

    // Widget UI config from agent (color, status texts); used by askable-ws widget
    const defaultStatusTexts = {
      clickToSpeak: 'Click to speak',
      connecting: 'Connecting...',
      listening: 'Listening',
      speaking: 'Speaking',
      connectionTimeout: 'Connection timeout. Please try again.',
      submittingEmail: 'Submitting email address...',
      done: 'Done',
    };
    const widgetConfig = {
      color: agentConfig.widgetUi?.color ?? undefined,
      statusTexts: {
        ...defaultStatusTexts,
        ...(agentConfig.widgetUi?.statusTexts || {}),
      },
    };

    const response = NextResponse.json({
      wsUrl,
      sessionId,
      token, // Include token in response for client to use
      model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
      language: language || 'en',
      widgetConfig,
    });
    return addCorsHeaders(response, origin);

  } catch (error: any) {
    console.error('[voice-proxy] Unexpected error:', {
      message: error?.message,
      stack: error?.stack,
    });
    
    const origin = request.headers.get('origin');
    const response = NextResponse.json(
      { 
        error: 'Internal server error',
        details: error?.message || 'Unknown error occurred',
      },
      { status: 500 }
    );
    return addCorsHeaders(response, origin);
  }
}

// Handle OPTIONS for CORS preflight requests
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  const response = new NextResponse(null, {
    status: 200,
  });
  
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  } else {
    response.headers.set('Access-Control-Allow-Origin', '*');
  }
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set('Access-Control-Max-Age', '86400');
  
  return response;
}

