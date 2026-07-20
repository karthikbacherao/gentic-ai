import { NextRequest, NextResponse } from 'next/server';
import { checkQuota, incrementQuota } from '@/lib/redis';
import { getResolvedVoiceName, validateOrigin } from '@/lib/db/agentConfig';
import { getConnectionPathAgentConfig } from '@/lib/db/connection-path-agent-config';
import { ASKABLE_LIVE_API_VOICE_MODEL_ID, ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID } from '@/lib/config/ai';
import { storeSession } from '@/lib/websocket/session-storage';
import { buildVoiceSessionSystemPrompt } from '@/lib/user-section/build-voice-session-prompt';
import { buildMultimodalSessionSystemPrompt } from '@/lib/user-section/build-multimodal-session-prompt';
import { generateWebSocketToken } from '@/lib/jwt';
import type { SessionInfo } from '@/lib/websocket/protocols/types';
import {
  normalizeVoiceAgentMemMergeSource,
  type VoiceAgentMemMergeSource,
} from '@/lib/voice-agent-mem';
import { buildVoiceWebSocketUrl } from '@/lib/websocket/build-voice-ws-url';
import { mergeSessionPolicy, normalizeSessionPolicy } from '@/lib/websocket/session-policy';

export const runtime = 'nodejs';

function addCorsHeaders(response: NextResponse, origin: string | null): NextResponse {
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  return response;
}

function isValidSummaryEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

type Sensitivity = 'high' | 'medium' | 'low';

function normSensitivity(v: unknown): Sensitivity | undefined {
  if (v === 'high' || v === 'medium' || v === 'low') return v;
  return undefined;
}

function isInternalServiceMint(request: NextRequest): boolean {
  const expected = process.env.ASKABLE_INTERNAL_SERVICE_TOKEN?.trim();
  if (!expected) {
    return false;
  }
  const token = request.headers.get('x-askable-internal-token');
  return Boolean(token && token === expected);
}

function resolveInternalSessionSource(request: NextRequest): VoiceAgentMemMergeSource {
  return normalizeVoiceAgentMemMergeSource(
    request.headers.get('x-askable-session-source'),
    'playground',
  );
}

/**
 * POST /api/playground/ws-session
 * Same security model as /api/voice/proxy (origin + quota), plus playground-only session fields for voice-proxy.js.
 * Trusted internal callers (dashboard BFF) may pass `X-Askable-Internal-Token` to skip origin/quota checks.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteId, fingerprint, language, playground } = body;

    const origin = request.headers.get('origin');
    const internalMint = isInternalServiceMint(request);
    const sessionSource: VoiceAgentMemMergeSource = internalMint
      ? resolveInternalSessionSource(request)
      : 'playground';

    if (!siteId) {
      return addCorsHeaders(NextResponse.json({ error: 'siteId is required' }, { status: 400 }), origin);
    }
    if (!fingerprint) {
      return addCorsHeaders(NextResponse.json({ error: 'fingerprint is required' }, { status: 400 }), origin);
    }
    if (!internalMint && !origin) {
      const response = NextResponse.json({ error: 'Origin header is required' }, { status: 400 });
      response.headers.set('Access-Control-Allow-Origin', '*');
      response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
      return response;
    }

    const agentConfig = await getConnectionPathAgentConfig(siteId);
    if (!agentConfig) {
      return addCorsHeaders(NextResponse.json({ error: 'Agent not found or inactive' }, { status: 404 }), origin);
    }

    if (!internalMint && !validateOrigin(origin, agentConfig.allowedDomains || [])) {
      return addCorsHeaders(NextResponse.json({ error: 'Origin not allowed' }, { status: 403 }), origin);
    }

    const isLocalOrigin =
      !internalMint &&
      Boolean(
        origin?.startsWith('http://localhost') ||
          origin?.startsWith('http://127.0.0.1') ||
          origin?.startsWith('http://0.0.0.0') ||
          origin?.includes('localhost') ||
          origin?.includes('127.0.0.1'),
      );

    const allowBypassEnv =
      internalMint ||
      process.env.ASKABLE_WIDGET_BYPASS_QUOTA === 'true' ||
      process.env.NODE_ENV === 'development' ||
      process.env.NODE_ENV !== 'production';

    const shouldBypassQuota = internalMint || Boolean(isLocalOrigin && allowBypassEnv);

    if (!shouldBypassQuota) {
      const hasQuota = await checkQuota(fingerprint);
      if (!hasQuota) {
        return addCorsHeaders(
          NextResponse.json({ error: 'Daily quota exceeded. Please try again tomorrow.' }, { status: 429 }),
          origin
        );
      }
      await incrementQuota(fingerprint);
    }

    const pg = playground && typeof playground === 'object' ? playground : {};

    const finalLanguage =
      (typeof pg.language === 'string' && pg.language.trim() ? pg.language.trim() : null) ||
      agentConfig.languageCode ||
      language ||
      'en';

    const sessionId = `session_${Date.now()}_${fingerprint.substring(0, 8)}`;

    const mode = typeof pg.mode === 'string' ? pg.mode.trim() : undefined;
    const isMultimodalTextMode = mode === 'live-api-text';
    const widgetType =
      typeof pg.widgetType === 'string' && pg.widgetType.trim()
        ? pg.widgetType.trim()
        : isMultimodalTextMode
          ? 'askable-ws-multi'
          : 'askable-ws';

    const enhancedSystemPrompt = isMultimodalTextMode
      ? await buildMultimodalSessionSystemPrompt({
          siteId,
          sessionId,
          userId: fingerprint,
          leadsQualConfig: agentConfig.leadsQualConfig ?? undefined,
          preSalesConfig: agentConfig.preSalesConfig ?? undefined,
          mergeCtx: { siteId, fingerprintSample: fingerprint.slice(0, 12), source: sessionSource },
        })
      : await buildVoiceSessionSystemPrompt({
          siteId,
          sessionId,
          userId: fingerprint,
          leadsQualConfig: agentConfig.leadsQualConfig ?? undefined,
          preSalesConfig: agentConfig.preSalesConfig ?? undefined,
          mergeCtx: { siteId, fingerprintSample: fingerprint.slice(0, 12), source: sessionSource },
        });

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return addCorsHeaders(
        NextResponse.json({ error: 'Server configuration error: API key not set' }, { status: 500 }),
        origin
      );
    }

    const token = generateWebSocketToken(sessionId, siteId, fingerprint);

    let voiceName = getResolvedVoiceName(agentConfig, finalLanguage);
    if (typeof pg.voiceName === 'string' && pg.voiceName.trim()) {
      voiceName = pg.voiceName.trim();
    }

    const modelSuffix = isMultimodalTextMode
      ? ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID
      : ASKABLE_LIVE_API_VOICE_MODEL_ID;

    const summaryRaw = typeof pg.summaryEmail === 'string' ? pg.summaryEmail.trim() : '';
    const playgroundSummaryEmail = summaryRaw && isValidSummaryEmail(summaryRaw) ? summaryRaw : undefined;

    /** Client VAD = Gemini automatic activity; Server auto = server-side VAD in voice-proxy.js */
    const vadMode =
      typeof pg.vadMode === 'string' && pg.vadMode.trim().toLowerCase() === 'server_auto'
        ? 'server_auto'
        : 'client_vad';
    const geminiAuto = vadMode === 'client_vad';

    const userSpeechSensitivity = normSensitivity(pg.userSpeechSensitivity) ?? 'high';

    const interruptionSensitivity =
      typeof pg.interruptionSensitivity === 'number' && Number.isFinite(pg.interruptionSensitivity)
        ? Math.min(100, Math.max(0, Math.round(pg.interruptionSensitivity)))
        : 50;

    const allowInterruptions = !(pg.allowInterruptions === false || pg.allowInterruptions === 'false');

    const continueAfterFalseInterruption =
      pg.continueAfterFalseInterruption === true || pg.continueAfterFalseInterruption === 'true'
        ? true
        : pg.continueAfterFalseInterruption === false || pg.continueAfterFalseInterruption === 'false'
          ? false
          : undefined;

    const pauseCommitMs =
      typeof pg.pauseCommitMs === 'number' && Number.isFinite(pg.pauseCommitMs)
        ? Math.min(3000, Math.max(200, Math.round(pg.pauseCommitMs)))
        : undefined;

    const playgroundEnableNr =
      pg.enableNr === true || pg.enableNr === 'true'
        ? true
        : pg.enableNr === false || pg.enableNr === 'false'
          ? false
          : undefined;

    const widgetVersionBase =
      typeof pg.widgetVersionBase === 'string' && pg.widgetVersionBase.trim().startsWith('/versions/')
        ? pg.widgetVersionBase.trim().replace(/\/$/, '')
        : undefined;

    const sessionInfo: SessionInfo = {
      sessionId,
      siteId,
      fingerprint,
      tenantId: agentConfig.tenantId,
      systemPrompt: enhancedSystemPrompt,
      apiKey,
      model: `models/${modelSuffix}`,
      language: finalLanguage,
      voiceName,
      serverVadEnabled: agentConfig.serverVadEnabled === true,
      serverNREnabled:
        playgroundEnableNr !== undefined ? playgroundEnableNr : agentConfig.serverNREnabled === true,
      collectDataEnabled: agentConfig.collectDataEnabled === true,
      enableWorkflowTools: agentConfig.enableWorkflowTools === true,
      enableEcommerce: agentConfig.enableEcommerce === true,
      eCommerceConfig:
        agentConfig.enableEcommerce && agentConfig.eCommerce
          ? {
              shopifyUrl: agentConfig.eCommerce.shopifyUrl,
              enableSearchProducts: agentConfig.eCommerce.enableSearchProducts === true,
              enableAddToCart: agentConfig.eCommerce.enableAddToCart === true,
              enableBeginCheckout: agentConfig.eCommerce.enableBeginCheckout === true,
            }
          : undefined,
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
        if (
          agentConfig.preSalesConfig?.outcomes?.includes('transfer_to_agent') &&
          agentConfig.preSalesConfig.transferConfig?.handoffPhoneNumbers?.length
        ) {
          return {
            handoffPhoneNumbers: agentConfig.preSalesConfig.transferConfig.handoffPhoneNumbers,
            qualificationConfig: agentConfig.preSalesConfig.transferConfig.qualificationConfig,
          };
        }
        return undefined;
      })(),
      isPlaygroundSession: true,
      playgroundGeminiAutomaticDetection: geminiAuto,
      playgroundSpeechStartSensitivity: userSpeechSensitivity,
      playgroundSpeechEndSensitivity: userSpeechSensitivity,
      playgroundUserSpeechSensitivity: userSpeechSensitivity,
      playgroundSilenceDurationMs: pauseCommitMs ?? 600,
      playgroundPrefixPaddingMs:
        pauseCommitMs !== undefined
          ? Math.min(800, Math.max(20, Math.round(pauseCommitMs / 4)))
          : 200,
      playgroundPauseCommitMs: pauseCommitMs,
      playgroundAllowUserInterruptions: allowInterruptions,
      playgroundInterruptionSensitivity: interruptionSensitivity,
      playgroundContinueAfterFalseInterruption: continueAfterFalseInterruption,
      playgroundModelId: modelSuffix,
      playgroundAgentKind: typeof pg.agentKind === 'string' ? pg.agentKind.trim().slice(0, 200) : undefined,
      playgroundAgentVersionLabel:
        typeof pg.agentVersionLabel === 'string' ? pg.agentVersionLabel.trim().slice(0, 120) : undefined,
      playgroundAgentIdLabel:
        typeof pg.agentIdLabel === 'string' ? pg.agentIdLabel.trim().slice(0, 200) : undefined,
      playgroundVoiceStyle: typeof pg.voiceStyle === 'string' ? pg.voiceStyle.trim().slice(0, 200) : undefined,
      playgroundVoiceGender: typeof pg.voiceGender === 'string' ? pg.voiceGender.trim().slice(0, 80) : undefined,
      playgroundMultilingual: pg.multilingual === true,
      playgroundThinkingDepth:
        pg.thinkingDepth === 'brief' || pg.thinkingDepth === 'balanced' || pg.thinkingDepth === 'thorough'
          ? pg.thinkingDepth
          : 'balanced',
      playgroundSummaryEmail,
      qualifier: isMultimodalTextMode ? 'live-api-multimodal' : 'live-api-voice',
      widgetType,
      textModeSuppressAudio: isMultimodalTextMode
        ? pg.textModeSuppressAudio !== false && pg.textModeSuppressAudio !== 'false'
        : undefined,
      sessionPolicy: mergeSessionPolicy(
        agentConfig.sessionPolicy ?? normalizeSessionPolicy(undefined),
        pg.sessionPolicy,
      ),
      lifecycleStatus: 'active',
      conversationStartedAt: Date.now(),
    };

    await storeSession(sessionId, sessionInfo);

    if (isMultimodalTextMode) {
      const { storeLiveChatSessionMarker } = await import('@/lib/conversation-summary');
      await storeLiveChatSessionMarker(siteId, sessionId, {
        widgetType,
        mode: 'live-api-text',
      });
    }

    const wsUrl = buildVoiceWebSocketUrl({
      sessionId,
      token,
      requestHost: request.headers.get('host'),
      requestOrigin: origin,
      forwardedProto: request.headers.get('x-forwarded-proto'),
    });

    return addCorsHeaders(
      NextResponse.json({
        wsUrl,
        sessionId,
        token,
        model: sessionInfo.model,
        language: finalLanguage,
        qualifier: sessionInfo.qualifier,
        widgetType: sessionInfo.widgetType,
        mode: isMultimodalTextMode ? 'live-api-text' : 'live-api-voice',
        widgetVersionBase: widgetVersionBase ?? null,
        vadMode,
        enableWorkflowTools: sessionInfo.enableWorkflowTools === true,
      }),
      origin
    );
  } catch (error: unknown) {
    const origin = request.headers.get('origin');
    const message = error instanceof Error ? error.message : 'Unknown error';
    return addCorsHeaders(
      NextResponse.json({ error: 'Internal server error', details: message }, { status: 500 }),
      origin
    );
  }
}

export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  const response = new NextResponse(null, { status: 200 });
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
