import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getResolvedVoiceName, validateOrigin } from '@/lib/db/agentConfig';
import { getConnectionPathAgentConfig } from '@/lib/db/connection-path-agent-config';
import { ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';
import { storeSession } from '@/lib/websocket/session-storage';
import { buildVoiceSessionSystemPrompt } from '@/lib/user-section/build-voice-session-prompt';
import { getAgentIdFromPhoneNumber, storeCallSidToPhoneMapping, normalizePhoneNumber } from '@/lib/phone';
import {
  resolveBusinessLinePhone,
  resolvePreambleVariant,
  type PreambleVariant,
  type TelephonyProvider,
} from '@/lib/websocket/protocols/agent-preamble';
import { PERF } from '@/lib/perf/perf-instrumentation';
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
  PERF.measure('exotel_get_vapi_url.request.total', 'start');
  try {
    PERF.measure('exotel_get_vapi_url.l1.request.parse.ms', 'start');
    const { searchParams } = new URL(request.url);
    PERF.measure('exotel_get_vapi_url.l1.request.parse.ms', 'end');
    
    // Extract Exotel parameters
    const from = searchParams.get('From') || '';
    const to = searchParams.get('To') || '';
    const callSid = searchParams.get('CallSid') || '';
    const accountSid = searchParams.get('AccountSid') || '';
    const telephonyParam = (searchParams.get('telephony') || 'exotel').toLowerCase();
    const telephonyProvider: TelephonyProvider =
      telephonyParam === 'twilio' ? 'twilio' : 'exotel';
    const preambleVariantParam = searchParams.get('preamble-variant') || searchParams.get('preambleVariant');
    const preambleVariantOverride = preambleVariantParam as PreambleVariant | null;
    const businessLinePhone = resolveBusinessLinePhone({
      provider: telephonyProvider,
      from,
      to,
    });
    const preambleVariant = resolvePreambleVariant({
      provider: telephonyProvider,
      businessPhone: businessLinePhone,
      callerPhone: from ? normalizePhoneNumber(from) : null,
      sessionVariant:
        preambleVariantOverride === 'indian-english' || preambleVariantOverride === 'us-english'
          ? preambleVariantOverride
          : null,
    });
    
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

    // Get siteId from query params, phone number lookup, or environment variable
    // Exotel can pass siteId as a custom parameter
    // First, try to get from query params
    let siteId = searchParams.get('siteId') || searchParams.get('agentId');
    
    // If not found, try to lookup from phone number (From parameter)
    if (!siteId && from) {
      try {
        const lookedUpAgentId = await getAgentIdFromPhoneNumber(from);
        if (lookedUpAgentId) {
          siteId = lookedUpAgentId;
          logger.info('✅ [Exotel] Agent ID found from phone number lookup', {
            from,
            agentId: siteId,
          });
        } else {
          logger.info('ℹ️ [Exotel] No agent ID found for phone number', {
            from,
            note: 'Will use default agent ID if configured',
          });
        }
      } catch (error) {
        logger.warn('⚠️ [Exotel] Error looking up agent ID from phone number', {
          error: error instanceof Error ? error.message : String(error),
          from,
        });
      }
    }
    
    // Fallback to environment variable or default
    if (!siteId) {
      siteId = process.env.EXOTEL_DEFAULT_SITE_ID || 'askable-phone-agent'; // fallback for testing
    }

    // Get agent configuration first to determine allowed origin
    PERF.measure('exotel_get_vapi_url.l4.agent_config_lookup.ms', 'start', { siteId });
    const agentConfig = await getConnectionPathAgentConfig(siteId);
    PERF.measure('exotel_get_vapi_url.l4.agent_config_lookup.ms', 'end', { siteId });
    if (!agentConfig) {
      logger.error('❌ [Exotel] Agent not found', { siteId });
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    // Log agent configuration details
    logger.info('📋 [Exotel] Agent configuration retrieved:', {
      siteId,
      tenantId: agentConfig.tenantId,
      userId: agentConfig.userId,
      languageCode: agentConfig.languageCode || 'not set (will use default)',
      systemPromptLength: agentConfig.systemPrompt?.length || 0,
      hasLanguageCode: !!agentConfig.languageCode,
      allowedDomains: agentConfig.allowedDomains || [],
      collectDataEnabled: agentConfig.collectDataEnabled || false,
      enableEcommerce: agentConfig.enableEcommerce || false,
      eCommerce: agentConfig.eCommerce ? {
        shopifyUrl: agentConfig.eCommerce.shopifyUrl,
        enableAddToCart: agentConfig.eCommerce.enableAddToCart || false,
        enableBeginCheckout: agentConfig.eCommerce.enableBeginCheckout || false,
      } : undefined,
    });

    // Generate fingerprint from call details
    const fingerprint = generateFingerprint(callSid, from);

    // Get language: prefer languageCode from agent config, fallback to query params, then default to 'en'
    const language = agentConfig.languageCode || searchParams.get('language') || 'en';

    // Get sample rate from query params (optional, defaults to 8000)
    // Valid values: 8000, 16000, 24000
    const allRequestParams = Object.fromEntries(searchParams.entries());
    const sampleRateParam = searchParams.get('sample-rate') || searchParams.get('sampleRate');
    
    logger.info('🔍 [Sample Rate Debug] get-vapi-url request received', {
      allRequestParams,
      sampleRateParam: sampleRateParam || 'NOT PROVIDED',
      hasSampleRate: !!sampleRateParam,
    });
    
    const sampleRate = sampleRateParam ? parseInt(sampleRateParam, 10) : 8000;
    const validSampleRates = [8000, 16000, 24000];
    const finalSampleRate = validSampleRates.includes(sampleRate) ? sampleRate : 8000;

    if (!sampleRateParam) {
      logger.warn('⚠️ [Sample Rate Debug] No sample-rate parameter in get-vapi-url request, using default', {
        allRequestParams,
        usingDefault: finalSampleRate,
      });
    } else if (sampleRate !== finalSampleRate) {
      logger.warn('⚠️ [Exotel] Invalid sample rate provided, using default', {
        provided: sampleRateParam,
        parsed: sampleRate,
        using: finalSampleRate,
      });
    } else {
      logger.info('✅ [Sample Rate Debug] Sample rate parameter valid', {
        sampleRateParam,
        finalSampleRate,
      });
    }

    logger.info('🔧 [Exotel] Creating session directly', {
      siteId,
      fingerprint: fingerprint.substring(0, 8) + '...',
      language,
      sampleRate: finalSampleRate,
      sampleRateSource: sampleRateParam ? 'query-param' : 'default',
    });

    const sessionId = `session_${Date.now()}_${fingerprint.substring(0, 8)}`;

    const enhancedSystemPrompt = await buildVoiceSessionSystemPrompt({
      siteId,
      sessionId,
      userId: fingerprint,
      leadsQualConfig: agentConfig.leadsQualConfig ?? undefined,
      preSalesConfig: agentConfig.preSalesConfig ?? undefined,
      mergeCtx: { siteId, fingerprintSample: fingerprint.slice(0, 12), source: 'voice_proxy' },
    });

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      logger.error('❌ [Exotel] GOOGLE_GENERATIVE_AI_API_KEY not set');
      return NextResponse.json(
        { error: 'Server configuration error: API key not set' },
        { status: 500 }
      );
    }

    // Store session info for WebSocket handler
    // CRITICAL: Store sample rate in session since Exotel strips query parameters from WebSocket URL
    const voiceName = getResolvedVoiceName(agentConfig, language);
    PERF.measure('exotel_get_vapi_url.l4.session_store.ms', 'start', { sessionId, siteId });
    await storeSession(sessionId, {
      sessionId,
      siteId,
      fingerprint,
      tenantId: agentConfig.tenantId,
      systemPrompt: enhancedSystemPrompt,
      apiKey: apiKey,
      model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
      language: language || 'en',
      voiceName,
      sampleRate: finalSampleRate, // Store sample rate so it's available even if Exotel strips query params
      preambleVariant,
      preambleBusinessPhone: businessLinePhone || undefined,
      collectDataEnabled: agentConfig.collectDataEnabled === true,
      enableWorkflowTools: agentConfig.enableWorkflowTools === true,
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
    PERF.measure('exotel_get_vapi_url.l4.session_store.ms', 'end', { sessionId, siteId });
    
    // Store call SID to phone number mapping for call summary lookup
    if (callSid && from) {
      const normalizedFrom = normalizePhoneNumber(from);
      if (normalizedFrom) {
        storeCallSidToPhoneMapping(callSid, normalizedFrom).catch((error) => {
          logger.warn('Failed to store call SID to phone mapping in get-vapi-url', {
            error: error instanceof Error ? error.message : String(error),
            callSid,
            from: normalizedFrom,
          });
        });
      }
    }
    
    logger.info('💾 [Sample Rate Debug] Sample rate stored in session', {
      sessionId,
      sampleRate: finalSampleRate,
      note: 'This will be used even if Exotel strips query parameters from WebSocket URL',
    });

    logger.info('✅ [Exotel] Session created directly', {
      sessionId,
    });

    // Build WSS URL with path-based parameters: /api/voice/ws/{sessionId}/{callSid}/{from}
    // Use separate WebSocket hostname in production (askable-ws.gentic.in)
    PERF.measure('exotel_get_vapi_url.l2.ws_url_build.ms', 'start', { sessionId, siteId });
    const wssUrl = (() => {
      const isProduction = process.env.NODE_ENV === 'production';
      const wsServerPort = process.env.WS_PORT;
      const wsHostname = process.env.WS_HOSTNAME || process.env.WEBSOCKET_HOSTNAME;
      let wssHost: string;
      let wssPort: string | null = null;

      if (!isProduction) {
        wssHost = wsHostname || process.env.NGROK_WS_HOST || 'allowed-fully-husky.ngrok-free.app';
        logger.debug('Using ngrok/tunnel URL for development', { wssHost, source: wsHostname ? 'WS_HOSTNAME' : process.env.NGROK_WS_HOST ? 'NGROK_WS_HOST' : 'default' });
      } else {
        wssHost = wsHostname || 'askable-ws.gentic.in';
        wssPort = null;
        logger.debug('Production: Using separate WebSocket hostname', {
          wssHost,
          wsHostname: wsHostname || 'default (askable-ws.gentic.in)',
          wsServerPort: wsServerPort || 'not set',
          note: 'WebSocket server on separate subdomain'
        });
      }

      const wsProtocol = 'wss';
      const encodedSessionId = encodeURIComponent(sessionId);
      const encodedCallSid = callSid ? encodeURIComponent(callSid) : '';
      const encodedFrom = from ? encodeURIComponent(from) : '';
      let pathSegments = `/api/voice/ws/${encodedSessionId}`;
      if (encodedCallSid) pathSegments += `/${encodedCallSid}`;
      if (encodedFrom) pathSegments += `/${encodedFrom}`;
      const queryParams = new URLSearchParams();
      queryParams.append('sample-rate', finalSampleRate.toString());
      const queryString = queryParams.toString();
      return wssPort
        ? `${wsProtocol}://${wssHost}:${wssPort}${pathSegments}?${queryString}`
        : `${wsProtocol}://${wssHost}${pathSegments}?${queryString}`;
    })();
    PERF.measure('exotel_get_vapi_url.l2.ws_url_build.ms', 'end', { sessionId, siteId });

    logger.info('✅ [Exotel] VAPI URL generated with path parameters', {
      wssUrl,
      sessionId,
      callSid,
      from,
      sampleRate: finalSampleRate,
      sampleRateInUrl: wssUrl.includes(`sample-rate=${finalSampleRate}`) ? '✅ YES' : '❌ NO',
    });
    
    logger.info('🔍 [Sample Rate Debug] Generated WSS URL analysis', {
      fullUrl: wssUrl,
      hasSampleRateParam: wssUrl.includes('sample-rate'),
      sampleRateValue: finalSampleRate,
      urlContainsSampleRate: wssUrl.includes(`sample-rate=${finalSampleRate}`),
      note: 'Exotel will connect to this URL - check if sample-rate parameter is preserved',
    });

    PERF.measure('exotel_get_vapi_url.request.total', 'end', {
      siteId,
      sessionId,
      callSid,
    });
    // Backward compatibility:
    // Older clients and regression tests expect `wsUrl` and `ws://`.
    // Keep `url` as the canonical field while exposing legacy aliases.
    const legacyWsUrl = wssUrl.replace(/^wss:\/\//, 'ws://');

    // Return the WebSocket URL (path parameters are embedded in the URL)
    return NextResponse.json({
      url: wssUrl,
      wssUrl,
      wsUrl: legacyWsUrl,
      sessionId,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error: any) {
    PERF.measure('exotel_get_vapi_url.request.total', 'end', { error: true });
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

