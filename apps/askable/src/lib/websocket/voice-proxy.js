/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 *
 *  WebSocket Proxy Server for Gemini Native Audio (JavaScript version)
 * 
 * This module handles WebSocket connections from clients and proxies them
 * to Google Gemini's WebSocket API, keeping the system prompt and API key
 * hidden on the server side.
 */

// Register ts-node for TypeScript support (needed for dynamic imports of .ts files)
if (!process.env.TS_NODE_REGISTERED) {
  try {
    // Register tsconfig-paths FIRST to handle @/ path aliases
    // This must be done before ts-node registration
    try {
      // Use the register function directly
      require('tsconfig-paths/register');
    } catch (e) {
      // If that doesn't work, try manual registration
      try {
        const tsConfigPaths = require('tsconfig-paths');
        const tsConfig = require('../../tsconfig.json');
        const baseUrl = tsConfig.compilerOptions?.baseUrl || '.';
        const paths = tsConfig.compilerOptions?.paths || {};
        
        tsConfigPaths.register({
          baseUrl: baseUrl,
          paths: paths,
        });
      } catch (e2) {
        console.warn('[voice-proxy] tsconfig-paths not available, path aliases may not work:', e2.message);
      }
    }
    
    require('ts-node').register({
      transpileOnly: true,
      compilerOptions: {
        module: 'commonjs',
        moduleResolution: 'node', // Override bundler resolution from tsconfig
        target: 'es2020',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        skipLibCheck: true,
        resolveJsonModule: true,
        jsx: 'preserve',
        allowJs: true,
        baseUrl: '.',
        paths: {
          '@/*': ['./src/*'],
          '@repo/ui/*': ['../../packages/ui/*'],
          '@repo/lib/*': ['../../packages/lib/*'],
          '@repo/themes/*': ['../../packages/themes/*'],
        },
      },
      // Don't use project tsconfig to avoid conflicts with bundler moduleResolution
      skipProject: true,
    });
    process.env.TS_NODE_REGISTERED = 'true';
  } catch (e) {
    // ts-node not available, will need to use compiled JS or handle differently
    console.warn('[voice-proxy] ts-node not available, TypeScript imports may fail:', e.message);
  }
}

const WebSocket = require('ws');
const Redis = require('ioredis');
let PERF = { measure: () => {} };
try {
  ({ PERF } = require('@/lib/perf/perf-instrumentation'));
} catch {
  try {
    ({ PERF } = require('../perf/perf-instrumentation'));
  } catch {
    // Best effort: keep no-op PERF in unit test contexts
  }
}

/** Shared Gemini 3.1 live-audio helpers (parity with gemini-connection.ts). */
let liveAudioHelpers = null;
try {
  liveAudioHelpers = require('@/lib/gemini-live/live-audio');
} catch {
  try {
    liveAudioHelpers = require('../gemini-live/live-audio');
  } catch {
    liveAudioHelpers = {
      appendToolCallVoiceUxHint: (description) => description,
      messageHasToolCall: (message) => {
        const toolCall = message.toolCall || message.tool_call;
        const calls = toolCall?.functionCalls || toolCall?.function_calls;
        return Array.isArray(calls) && calls.length > 0;
      },
      shouldPlayModelTurnAudio: (toolInFlight, hasToolCallInMessage) =>
        !toolInFlight && !hasToolCallInMessage,
      executeWithVoiceToolTimeout: async (operation) => operation(),
      LIVE_AUDIO_TOOL_TIMEOUT_MS: 10_000,
    };
  }
}
const {
  appendToolCallVoiceUxHint,
  messageHasToolCall,
  shouldPlayModelTurnAudio,
  executeWithVoiceToolTimeout,
  LIVE_AUDIO_TOOL_TIMEOUT_MS,
} = liveAudioHelpers;

/** Live API voice protocol profiles (Sprint 5 — frozen 2.5 + additive 3.1). */
let liveApiVoice = null;
try {
  liveApiVoice = require('@/lib/gemini-live/live-api-voice');
} catch {
  try {
    liveApiVoice = require('../gemini-live/live-api-voice');
  } catch {
    liveApiVoice = {
      resolveLiveApiVoiceProtocolProfile: () => 'flash-live-2_5',
      buildVoiceProxySetupMessageForProfile: (_profile, input) => ({
        setup: {
          model: input.model,
          generationConfig: { responseModalities: ['AUDIO'] },
          systemInstruction: { parts: [{ text: input.systemInstructionText }] },
        },
      }),
      buildFlashLive25VoiceProxyGreetingOnOpenMessages: ({ serverVadEnabled }) => {
        const text = "You're now connected with the user. Start by introducing yourself.";
        const messages = [];
        if (serverVadEnabled) messages.push({ realtimeInput: { activityStart: {} } });
        messages.push({ realtimeInput: { text } });
        if (serverVadEnabled) messages.push({ realtimeInput: { activityEnd: {} } });
        return messages;
      },
      buildFlashLive31VoiceProxyGreetingAfterSetupMessages: () => [
        {
          realtimeInput: {
            text: "You're now connected with the user. Start by introducing yourself.",
          },
        },
      ],
      isLiveApiSetupCompleteMessage: (message) =>
        !!(message?.setupComplete ?? message?.setup_complete),
    };
  }
}

/** Shared Live API common helpers (setupComplete gate, text/video realtimeInput builders). */
let liveApiCommon = null;
try {
  liveApiCommon = require('@/lib/gemini-live/live-api-common');
} catch {
  try {
    liveApiCommon = require('../gemini-live/live-api-common');
  } catch {
    liveApiCommon = {
      isLiveApiSetupCompleteMessage: (message) =>
        !!(message?.setupComplete ?? message?.setup_complete),
      buildLiveTextRealtimeInputMessage: (text) => ({ realtimeInput: { text: text.trim() } }),
    };
  }
}

/** Live API multimodal protocol profiles (text-primary sessions). */
let liveApiMultimodal = null;
try {
  liveApiMultimodal = require('@/lib/gemini-live/live-api-multimodal');
} catch {
  try {
    liveApiMultimodal = require('../gemini-live/live-api-multimodal');
  } catch {
    liveApiMultimodal = null;
  }
}

let qualifierRouter = null;
try {
  qualifierRouter = require('./protocols/qualifier-router.ts');
} catch {
  try {
    qualifierRouter = require('./protocols/qualifier-router');
  } catch {
    qualifierRouter = {
      isMultimodalSession: (session) => session?.qualifier === 'live-api-multimodal',
      shouldHandleClientText: (session) => session?.qualifier === 'live-api-multimodal',
      shouldSuppressAgentAudio: (session) =>
        session?.qualifier === 'live-api-multimodal' && session?.textModeSuppressAudio !== false,
    };
  }
}

let chatHandler = null;
try {
  chatHandler = require('./protocols/chat-handler.ts');
} catch {
  try {
    chatHandler = require('./protocols/chat-handler');
  } catch {
    chatHandler = null;
  }
}

let sessionIdleHelpers = null;
try {
  sessionIdleHelpers = require('./voice-proxy-session-idle');
} catch {
  sessionIdleHelpers = {
    DEFAULT_SESSION_POLICY: {
      idleTimeoutMs: 300000,
      hardEndTimeoutMs: 1800000,
      resumeWindowMs: 3600000,
      idleBehavior: 'pause',
      enableSessionResumption: true,
      enableContextWindowCompression: true,
      resumeReplayMaxTurns: 12,
    },
    resolveSessionPolicyFromSession: () => ({
      idleTimeoutMs: 300000,
      hardEndTimeoutMs: 1800000,
      resumeWindowMs: 3600000,
      idleBehavior: 'pause',
      enableSessionResumption: true,
      enableContextWindowCompression: true,
      resumeReplayMaxTurns: 12,
    }),
    shouldSoftIdle: () => true,
    canResumeSession: () => true,
    isResumeExpired: () => false,
    buildTranscriptReplayClientContents: () => [],
    extractResumptionHandle: () => null,
    resolveSessionRedisTtlSeconds: () => 3600,
    SESSION_RESUME_NUDGE_TEXT:
      'The user is continuing a paused conversation. Continue naturally from prior context; do not re-introduce yourself unless asked.',
  };
}

let workflowStatusBridge = null;
try {
  workflowStatusBridge = require('./protocols/workflow-status-bridge.ts');
} catch {
  try {
    workflowStatusBridge = require('./protocols/workflow-status-bridge');
  } catch {
    workflowStatusBridge = null;
  }
}

let turnEnvelopeMod = null;
let multimodalSessionEventsMod = null;
let multimodalPerfMod = null;
try {
  turnEnvelopeMod = require('@/lib/multimodal/turn-envelope');
  multimodalSessionEventsMod = require('@/lib/multimodal/multimodal-session-events');
  multimodalPerfMod = require('@/lib/multimodal/multimodal-perf');
} catch {
  // optional in lightweight unit test contexts
}

let attachmentHandler = null;
try {
  attachmentHandler = require('./protocols/attachment-handler.ts');
} catch {
  try {
    attachmentHandler = require('./protocols/attachment-handler');
  } catch {
    attachmentHandler = null;
  }
}

let videoStreamHandler = null;
try {
  videoStreamHandler = require('./protocols/video-stream-handler.ts');
} catch {
  try {
    videoStreamHandler = require('./protocols/video-stream-handler');
  } catch {
    videoStreamHandler = null;
  }
}

// Log levels: off < error < warn < info < debug < trace (trace = per-chunk verbose)
const LOG_LEVEL_ORDER = { off: 0, error: 1, warn: 2, info: 3, debug: 4, trace: 5 };
function getEffectiveLogLevel() {
  const env = (process.env.ASKABLE_LOG_LEVEL || '').trim().toLowerCase();
  if (LOG_LEVEL_ORDER[env] !== undefined) return env;
  if (process.env.NODE_ENV === 'development') return 'debug';
  return 'warn';
}

// Simple logger wrapper for CommonJS
const createLogger = (prefix) => {
  const prefixStr = prefix ? `[${prefix}]` : '';
  const effective = getEffectiveLogLevel();
  const levelNum = LOG_LEVEL_ORDER[effective] ?? LOG_LEVEL_ORDER.warn;
  const timestampEnabled = process.env.NODE_ENV === 'development' && levelNum >= LOG_LEVEL_ORDER.trace;
  const ts = () => (timestampEnabled ? `[${new Date().toISOString()}] ` : '');
  const fmt = (message) => `${ts()}${prefixStr} ${message}`;
  return {
    trace: (message, ...args) => {
      if (effective !== 'off' && levelNum >= LOG_LEVEL_ORDER.trace) {
        console.debug(fmt(message), ...args);
      }
    },
    debug: (message, ...args) => {
      if (effective !== 'off' && levelNum >= LOG_LEVEL_ORDER.debug) {
        console.debug(fmt(message), ...args);
      }
    },
    info: (message, ...args) => {
      if (effective !== 'off' && levelNum >= LOG_LEVEL_ORDER.info) {
        console.info(fmt(message), ...args);
      }
    },
    warn: (message, ...args) => {
      if (effective !== 'off' && levelNum >= LOG_LEVEL_ORDER.warn) {
        console.warn(fmt(message), ...args);
      }
    },
    error: (message, ...args) => {
      if (effective !== 'off' && levelNum >= LOG_LEVEL_ORDER.error) {
        console.error(fmt(message), ...args);
      }
    },
  };
};

const logger = createLogger('voice-proxy');

/**
 * Assemble the final system instruction text sent to Gemini (session prompt + form/playground supplements).
 */
function buildGeminiSystemInstructionText(session, isPlaygroundSession) {
  let text = session.systemPrompt || '';
  if (session.formFields && session.formFields.length > 0) {
    const fieldList = session.formFields
      .map((f) => `- ${f.name}${f.label ? ` (${f.label})` : ''}${f.required ? ' [required]' : ''}`)
      .join('\n');
    text += `\n\n[Voice form mode] You are helping the user fill in a form by voice. Once you've introduced yourself, say you can help the user sign up for a demo and start by asking questions to fill the form. The form has these fields:\n${fieldList}\n\nCRITICAL: As soon as the user gives you a value for any of these fields, you MUST call the update_form_field tool immediately with that field name and value. Call it once per field, as soon as you have the value — do not wait to collect all fields. Use the exact field names listed above (e.g. name, email, phone). When you have collected all required fields and updated them via update_form_field, call the submit_form tool once to submit the form. Do not ask the user to confirm — submit once all data is collected.`;
  }
  if (isPlaygroundSession) {
    const lines = [];
    lines.push(
      '[Playground mode] You are running in the Askable website voice playground (askable-ws / voice-proxy.js). Telephony agents (Exotel/Twilio) are not in scope here; the same controls may be extended to phone sessions later.'
    );
    if (session.playgroundAgentKind) {
      lines.push(
        `Agent use case: ${session.playgroundAgentKind}. Adopt tone and priorities that fit this scenario.`
      );
    }
    if (session.playgroundAgentVersionLabel) {
      lines.push(`Build / version label: ${session.playgroundAgentVersionLabel}.`);
    }
    if (session.playgroundAgentIdLabel) {
      lines.push(`Session agent id label: ${session.playgroundAgentIdLabel}.`);
    }
    if (session.playgroundVoiceGender) {
      lines.push(
        `Voice gender persona: ${session.playgroundVoiceGender}. Keep self-reference consistent with this persona.`
      );
    }
    if (session.playgroundVoiceStyle) {
      lines.push(`Delivery style: ${session.playgroundVoiceStyle}.`);
    }
    if (session.playgroundMultilingual) {
      lines.push(
        'Multilingual: the user may switch languages; respond in their language and code-switch naturally when helpful.'
      );
    }
    const td = session.playgroundThinkingDepth || 'balanced';
    if (td === 'brief') {
      lines.push('Thinking: keep responses concise with minimal preamble.');
    } else if (td === 'thorough') {
      lines.push(
        'Thinking: consider edge cases and accuracy before answering; keep speech natural and avoid overly long monologues.'
      );
    } else {
      lines.push('Thinking: balance correctness with conversational pace.');
    }
    text += `\n\n${lines.join('\n')}`;
  }
  return text;
}

const MAX_LOG_STRING_LENGTH = 300;
function formatToolCallArgsForLog(args) {
  if (!args || typeof args !== 'object') return args;
  const out = {};
  for (const [k, v] of Object.entries(args)) {
    if (typeof v === 'string') {
      out[k] = v.length <= MAX_LOG_STRING_LENGTH ? v : v.slice(0, MAX_LOG_STRING_LENGTH) + `... (${v.length} chars)`;
    } else if (v !== null && typeof v === 'object') {
      const str = JSON.stringify(v);
      out[k] = str.length <= MAX_LOG_STRING_LENGTH ? v : str.slice(0, MAX_LOG_STRING_LENGTH) + `... (${str.length} chars)`;
    } else {
      out[k] = v;
    }
  }
  return out;
}

// Keep unit tests hermetic; avoid connecting to external Redis in vitest runs.
function createTestRedisClient() {
  const store = new Map();
  return {
    async set(key, value) {
      store.set(key, value);
      return 'OK';
    },
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
  };
}

// Initialize Redis client (same env as @/lib/redis so API and ws-server share the same instance)
const isUnitTestEnv = process.env.NODE_ENV === 'test' || !!process.env.VITEST;
const redis = isUnitTestEnv
  ? createTestRedisClient()
  : new Redis({
      connectTimeout: 10000,
      retryStrategy(times) {
        return Math.min(times * 50, 2000);
      },
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: Number(process.env.REDIS_PORT ?? 6379),
      ...(process.env.REDIS_PASSWORD ? { password: process.env.REDIS_PASSWORD } : {}),
    });

/**
 * Store session information (called from the proxy route)
 * Uses Redis for shared storage across processes
 */
async function storeSession(sessionId, info) {
  try {
    const key = `askable:ws:session:${sessionId}`;
    const policy = sessionIdleHelpers.resolveSessionPolicyFromSession(info);
    const ttl = sessionIdleHelpers.resolveSessionRedisTtlSeconds(policy);
    await redis.set(key, JSON.stringify(info), 'EX', ttl);
  } catch (error) {
    logger.error('Error storing session in Redis:', error);
    throw error;
  }
}

async function updateSessionFields(sessionId, updates) {
  const existing = await getSession(sessionId);
  if (!existing) return null;
  const merged = { ...existing, ...updates };
  await storeSession(sessionId, merged);
  return merged;
}

/**
 * Get session information
 * Uses Redis for shared storage across processes
 */
async function getSession(sessionId) {
  try {
    const key = `askable:ws:session:${sessionId}`;
    const data = await redis.get(key);
    if (!data) {
      return null;
    }
    return JSON.parse(data);
  } catch (error) {
    logger.error('Error getting session from Redis:', error);
    return null;
  }
}

/**
 * Detect protocol type from WebSocket request
 */
function detectProtocol(req) {
  const url = req?.url || '';
  const userAgent = req?.headers?.['user-agent'] || '';
  
  // Check URL path for explicit protocol endpoints
  if (url.includes('/twilio') || url.includes('twilio=true')) {
    return 'twilio';
  }

  if (url.includes('/exotel') || url.includes('exotel=true')) {
    return 'exotel';
  }
  
  // Check User-Agent for telephony provider
  if (userAgent.toLowerCase().includes('twilio')) {
    return 'twilio';
  }

  if (userAgent.toLowerCase().includes('exotel')) {
    return 'exotel';
  }
  
  // Default to website protocol
  return 'website';
}

/**
 * Handle WebSocket connection from client
 * Routes to appropriate protocol handler based on connection type
 */
async function handleClientConnection(clientWs, sessionId, protocol, req) {
  // Detect protocol if not explicitly provided
  const detectedProtocol = protocol || (req ? detectProtocol(req) : 'website');
  
  logger.debug('Client connected:', {
    sessionId,
    protocol: detectedProtocol,
  });

  // Route telephony protocols to provider-specific handlers
  if (detectedProtocol === 'exotel' || detectedProtocol === 'twilio') {
    try {
      let handleTelephonyConnection;
      if (detectedProtocol === 'twilio') {
        try {
          ({ handleTwilioConnection: handleTelephonyConnection } = require('./protocols/twilio-handler.js'));
        } catch (e) {
          ({ handleTwilioConnection: handleTelephonyConnection } = require('./protocols/twilio-handler.ts'));
        }
      } else {
        ({ handleExotelConnection: handleTelephonyConnection } = require('./protocols/exotel-handler.js'));
      }
      
      if (!handleTelephonyConnection || typeof handleTelephonyConnection !== 'function') {
        throw new Error(`${detectedProtocol} handler not found or not a function`);
      }
     
      PERF.measure('voice_proxy.init.get_session.ms', 'start', { sessionId });
      const session = await getSession(sessionId);
      PERF.measure('voice_proxy.init.get_session.ms', 'end', { sessionId });
      
      // Extract sample rate from req (defaults to 8000)
      const sampleRate = req?.sampleRate || 8000;
      
      // Extract phone number from req (from URL path)
      const phoneNumber = req?.phoneNumber || null;
      
      logger.debug('Routing to telephony handler', {
        sessionId,
        protocol: detectedProtocol,
        hasSession: !!session,
        sampleRate,
        phoneNumber,
      });
      PERF.measure('telephony.upstream.first_agent_audio.ms', 'start', {
        sessionId,
        siteId: session?.siteId,
      });
      await handleTelephonyConnection(clientWs, session || null, undefined, sampleRate, phoneNumber);
      PERF.measure('telephony.upstream.first_agent_audio.ms', 'end', {
        sessionId,
        siteId: session?.siteId,
      });
      return;
    } catch (error) {
      logger.error('Failed to load telephony handler:', {
        protocol: detectedProtocol,
        error: error.message,
        stack: error.stack,
      });
      // WebSocket close message must be <= 123 bytes
      const shortError = error.message.length > 110 
        ? error.message.substring(0, 107) + '...' 
        : error.message;
      clientWs.close(1011, shortError);
      return;
    }
  }

  // Route website to TypeScript handler (has conversation tracking and summary generation)
  /*
  if (detectedProtocol === 'website') {
    try {
      // Try to load TypeScript handler using ts-node/tsx
      // First try direct require (if compiled JS exists)
      let handleWebsiteConnection;
      try {
        const handler = require('./protocols/website-handler.js');
        handleWebsiteConnection = handler.handleWebsiteConnection;
      } catch (e) {
        // If JS doesn't exist, try TypeScript with ts-node
        const handler = require('./protocols/website-handler.ts');
        handleWebsiteConnection = handler.handleWebsiteConnection;
      }
      
      if (!handleWebsiteConnection || typeof handleWebsiteConnection !== 'function') {
        throw new Error('handleWebsiteConnection not found or not a function');
      }
      
      const session = await getSession(sessionId);
      
      if (!session) {
        logger.error('Session not found for website handler:', sessionId);
        clientWs.close(1008, 'Session not found');
        return;
      }
      
      logger.debug('Routing to website handler', {
        sessionId,
        hasSession: !!session,
        siteId: session.siteId,
      });
      
      await handleWebsiteConnection(clientWs, session);
      return;
    } catch (error) {
      logger.error('Failed to load website handler, falling back to direct connection:', {
        error: error.message,
        stack: error.stack,
      });
      // Fall through to direct connection below (legacy behavior)
    }
  }
*/

  PERF.measure('voice_proxy.init.get_session.ms', 'start', { sessionId });
  const session = await getSession(sessionId);
  PERF.measure('voice_proxy.init.get_session.ms', 'end', { sessionId });
  
  if (!session) {
    logger.error('Session not found:', sessionId);
    clientWs.close(1008, 'Session not found');
    return;
  }

  if (session.lifecycleStatus === 'ended') {
    logger.warn('Rejecting reconnect to ended session', { sessionId });
    try {
      clientWs.send(
        JSON.stringify({
          type: 'session_ended',
          reason: 'Session ended',
          canResume: false,
        }),
      );
    } catch {
      // ignore
    }
    clientWs.close(1008, 'Session ended');
    return;
  }

  if (sessionIdleHelpers.isResumeExpired(session)) {
    logger.warn('Resume window expired for idle session', { sessionId });
    await updateSessionFields(sessionId, { lifecycleStatus: 'ended' });
    try {
      clientWs.send(
        JSON.stringify({
          type: 'session_ended',
          reason: 'Resume window expired',
          canResume: false,
        }),
      );
    } catch {
      // ignore
    }
    clientWs.close(1008, 'Resume window expired');
    return;
  }

  const sessionPolicy = sessionIdleHelpers.resolveSessionPolicyFromSession(session);
  const isResumeConnection = session.lifecycleStatus === 'idle';
  let resumeMethod = isResumeConnection
    ? sessionPolicy.enableSessionResumption && session.resumptionHandle
      ? 'resumption_handle'
      : Array.isArray(session.conversationSnapshot) && session.conversationSnapshot.length > 0
        ? 'transcript_replay'
        : 'fresh'
    : null;
  let resumptionHandle = session.resumptionHandle || null;
  let resumptionUpdatedAt = session.resumptionUpdatedAt || null;

  logger.debug('Client connected:', {
    sessionId,
    siteId: session.siteId,
    qualifier: session.qualifier || 'live-api-voice',
    lifecycleStatus: session.lifecycleStatus || 'active',
    isResumeConnection,
    resumeMethod,
  });

  const isMultimodalSession =
    qualifierRouter?.isMultimodalSession?.(session) ?? session.qualifier === 'live-api-multimodal';
  const suppressAgentAudio =
    qualifierRouter?.shouldSuppressAgentAudio?.(session) ??
    (isMultimodalSession && session.textModeSuppressAudio !== false);
  const shouldHandleClientText =
    qualifierRouter?.shouldHandleClientText?.(session) ?? isMultimodalSession;

  // Conversation tracking for summary generation
  const conversationTranscript = Array.isArray(session.conversationSnapshot)
    ? session.conversationSnapshot.map((m) => ({ role: m.role, content: m.content }))
    : [];
  const startTimestamp =
    typeof session.conversationStartedAt === 'number' && Number.isFinite(session.conversationStartedAt)
      ? session.conversationStartedAt
      : Date.now();
  if (!session.conversationStartedAt) {
    void updateSessionFields(sessionId, {
      conversationStartedAt: startTimestamp,
      lifecycleStatus: 'active',
      sessionPolicy,
    });
  } else if (isResumeConnection) {
    void updateSessionFields(sessionId, {
      lifecycleStatus: 'active',
      idleAt: undefined,
      idleReason: undefined,
    });
  }
  let summaryGenerated = false;
  // Collected lead/customer data from send_collected_data tool (when agent has collectDataEnabled)
  let collectedData = null;
  // AS-W-2-6: Workflow/actions taken (e.g. sales callback initiated) for summary
  const actionsTaken = [];
  // P2-I07: attachment metadata for summary payload (ephemeral, no binary content).
  const attachmentMetadata = [];
  let activeUserTurnEnvelope = null;
  let activeAssistantTurnEnvelope = null;
  let textFirstTokenPerfStarted = false;
  const attachmentUploadPerfStarted = new Set();
  let videoFramePerfWindow = { frames: 0, windowStartMs: Date.now() };

  function wrapWsOutbound(message, envelope) {
    if (!envelope || !turnEnvelopeMod?.withTurnEnvelope) {
      return message;
    }
    return turnEnvelopeMod.withTurnEnvelope(message, envelope);
  }

  function sendWsJson(clientWsRef, message, envelope) {
    if (clientWsRef.readyState !== WebSocket.OPEN) {
      return;
    }
    try {
      clientWsRef.send(JSON.stringify(wrapWsOutbound(message, envelope)));
    } catch (sendErr) {
      logger.debug('Could not send WS message (ignored):', sendErr?.message);
    }
  }

  function recordMultimodalEvent(type, payload, envelope) {
    if (!multimodalSessionEventsMod?.appendMultimodalSessionEvent) {
      return;
    }
    void multimodalSessionEventsMod.appendMultimodalSessionEvent(sessionId, {
      type,
      turnId: envelope?.turnId,
      traceCorrelationId: envelope?.traceCorrelationId,
      inputModality: envelope?.inputModality,
      payload,
    });
  }

  function resolveAttachmentModality(mimeType) {
    const mime = String(mimeType || '').toLowerCase();
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    return 'image';
  }

  // Buffer for user input chunks (transcriptions come in chunks, need to combine on turn completion)
  let userInputBuffer = '';
  let lastTrackedUserInput = '';
  
  // Buffer for assistant output chunks (for consolidated logging per turn)
  let assistantOutputBuffer = '';
  let turnStartTime = Date.now();
  /** Multimodal text mode: streams assistant transcription as text_delta / text. */
  let assistantTranscriptionAggregator = null;
  let bargeInGuardUntilMs = 0;
  /** True while agent TTS is streaming to the client (playground interruption gating). */
  let agentPlayingAudio = false;

  // --- Simple server-side VAD (RMS-based) ---
  // Playground: toggling "automatic detection" forces Gemini auto vs server VAD.
  // Otherwise: use the resolved agent setting (default-on unless disabled by
  // agent configuration or ASKABLE_SERVER_VAD_DEFAULT_ENABLED=false).
  const PLAYGROUND_SESSION = session.isPlaygroundSession === true;
  const geminiAutoForPlayground =
    session.playgroundGeminiAutomaticDetection === false ? false : true;
  const SERVER_VAD_ENABLED = PLAYGROUND_SESSION
    ? !geminiAutoForPlayground
    : session.serverVadEnabled === true;
  const SERVER_NR_ENABLED = session.serverNREnabled === true;
  const { createServerVad } = require('./server-vad');
  const { createServerNR } = require('./server-nr');

  function computePlaygroundBargeInGuardMs(sess) {
    if (!sess || sess.isPlaygroundSession !== true) return 800;
    const slider =
      typeof sess.playgroundInterruptionSensitivity === 'number' &&
      Number.isFinite(sess.playgroundInterruptionSensitivity)
        ? Math.min(100, Math.max(0, sess.playgroundInterruptionSensitivity))
        : 50;
    const minG = 320;
    const maxG = 3200;
    const t = slider / 100;
    let ms = maxG - t * (maxG - minG);
    if (sess.playgroundContinueAfterFalseInterruption === true) {
      ms = Math.max(minG, ms - 450);
    } else if (sess.playgroundContinueAfterFalseInterruption === false) {
      ms += 650;
    }
    if (sess.playgroundAllowUserInterruptions === false) {
      ms = Math.max(ms, 4200);
    }
    return Math.round(ms);
  }

  const playgroundAllowUserInterruptions = session.playgroundAllowUserInterruptions !== false;

  function mapPlaygroundServerVadTuning(sess) {
    const unified = sess.playgroundUserSpeechSensitivity;
    const start = String(unified || sess.playgroundSpeechStartSensitivity || 'high').toLowerCase();
    const end = String(unified || sess.playgroundSpeechEndSensitivity || 'high').toLowerCase();
    let minSilenceMs = 1100;
    if (end === 'high') minSilenceMs = 700;
    else if (end === 'medium') minSilenceMs = 1100;
    else minSilenceMs = 1600;
    let startAbsThreshold = 0.03;
    let startDebounceMs = 150;
    if (start === 'high') {
      startAbsThreshold = 0.022;
      startDebounceMs = 120;
    } else if (start === 'low') {
      startAbsThreshold = 0.042;
      startDebounceMs = 210;
    }
    return { minSilenceMs, startAbsThreshold, startDebounceMs };
  }

  // Optional NR module: used ONLY to improve activity detection analysis (VAD RMS),
  // while audio sent to Gemini remains raw/unmodified.
  const serverNR = SERVER_NR_ENABLED
    ? createServerNR({
        logger,
        sessionId,
        // Model path and I/O names are configured via env by default.
      })
    : null;
  if (serverNR) {
    // Best-effort init; if it fails we fall back to pass-through analysis.
    serverNR.init().catch(() => {});
  }

  const serverVadOpts = {
    sampleRate: 16000,
    frameDurationMs: 100,
    logger,
    sessionId,
    getAnalysisChunk: serverNR
      ? async (b64) => await serverNR.denoiseBase64Pcm16ForAnalysis(b64)
      : undefined,
  };
  if (PLAYGROUND_SESSION) {
    Object.assign(serverVadOpts, mapPlaygroundServerVadTuning(session));
    if (
      typeof session.playgroundPauseCommitMs === 'number' &&
      Number.isFinite(session.playgroundPauseCommitMs)
    ) {
      serverVadOpts.minSilenceMs = Math.min(
        3000,
        Math.max(350, Math.round(session.playgroundPauseCommitMs)),
      );
    }
  }

  const serverVad = SERVER_VAD_ENABLED ? createServerVad(serverVadOpts) : null;

  const sendGeminiMessageOrQueue = (obj) => {
    try {
      if (obj?.realtimeInput?.audio) {
        startUpstreamFirstResponseMeasure();
      }
      const json = JSON.stringify(obj);
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN && setupSent) {
        geminiWs.send(json);
      } else {
        messageQueue.push(json);
      }
    } catch (e) {
      // ignore
    }
  };
  
  // Extract visitor info from WebSocket request if available
  const visitorInfo = {
    ipAddress: clientWs?.socket?.remoteAddress || undefined,
    userAgent: clientWs?.upgradeReq?.headers?.['user-agent'] || undefined,
    referrer: clientWs?.upgradeReq?.headers?.referer || undefined,
  };
  
  // Generate visitor ID from available info
  const visitorId = visitorInfo.ipAddress 
    ? `visitor_${visitorInfo.ipAddress.replace(/:/g, '_')}_${Date.now()}`
    : `visitor_${sessionId}`;

  // --- Website (askable-ws) session timers ---
  // Use more relaxed timeouts (both locally and in prod) to account for
  // higher latency / slower Gemini responses and long introductions.
  const IS_DEV_ENV =
    (typeof process !== 'undefined' &&
      typeof process.env !== 'undefined' &&
      process.env.NODE_ENV === 'development') ||
    process.env.ASKABLE_ENV === 'development';

  // Silence: how long after last audio chunk we send audio_stream_end to Gemini.
  // Prod: was 750ms (too sensitive for some speakers with brief pauses).
  // When server-side VAD is enabled, align/relax this to reduce premature turn ends.
  const SILENCE_TIMEOUT_MS_BASE = IS_DEV_ENV ? 1500 : 750;
  let silenceTailMs = SILENCE_TIMEOUT_MS_BASE;
  if (PLAYGROUND_SESSION) {
    if (
      typeof session.playgroundPauseCommitMs === 'number' &&
      Number.isFinite(session.playgroundPauseCommitMs)
    ) {
      silenceTailMs = Math.min(5000, Math.max(300, Math.round(session.playgroundPauseCommitMs)));
    } else if (
      typeof session.playgroundSilenceDurationMs === 'number' &&
      Number.isFinite(session.playgroundSilenceDurationMs)
    ) {
      silenceTailMs = Math.min(5000, Math.max(300, Math.round(session.playgroundSilenceDurationMs)));
    }
  }
  const SILENCE_TIMEOUT_MS = SERVER_VAD_ENABLED
    ? Math.max(silenceTailMs, 1100)
    : silenceTailMs;

  // No-response / hard-end: from agent sessionPolicy (defaults: 5m idle, 30m hard end).
  const NO_RESPONSE_TIMEOUT_MS = sessionPolicy.idleTimeoutMs;
  const MAX_SESSION_DURATION_MS = Math.max(
    0,
    sessionPolicy.hardEndTimeoutMs - (Date.now() - startTimestamp),
  );

  logger.debug('⏱️ [VoiceProxy] Configured no-response timeout', {
    sessionId,
    isDevEnv: IS_DEV_ENV,
    silenceTimeoutMs: SILENCE_TIMEOUT_MS,
    noResponseTimeoutMs: NO_RESPONSE_TIMEOUT_MS,
    hardEndTimeoutMs: sessionPolicy.hardEndTimeoutMs,
    idleBehavior: sessionPolicy.idleBehavior,
    isResumeConnection,
  });

  let silenceTimer = null;
  let lastAudioReceivedTime = null;
  let noResponseFromUserTimer = null;   // Fires if user never sends any audio within 30s of session ready
  let noResponseAfterAgentTimer = null; // Fires if no user audio for 30s after agent finished speaking
  let noAgentResponseAfterSilenceTimer = null; // Fires if agent doesn't respond within 30s after silence timeout
  let maxSessionDurationTimer = null;
  let hasReceivedAnyAudioFromClient = false;
  let hasReceivedAnyTextFromClient = false;
  let agentFinishedSpeaking = false;
  let agentIntroComplete = false;
  let agentSpeakingNotificationSent = false; // Track if we've notified client that agent is speaking
  let upstreamFirstResponsePending = false;
  let turnResponsePending = false;
  let turnHadToolCalls = false;
  let toolInFlight = false;
  let enabledToolNames = [];
  let lastToolCallBatch = null;
  let lastToolResponseBatch = null;
  const workflowPollStopFns = [];
  const attachmentAssembler =
    attachmentHandler?.AttachmentChunkAssembler && isMultimodalSession
      ? new attachmentHandler.AttachmentChunkAssembler()
      : null;
  const liveVideoStreamHandler =
    videoStreamHandler?.VideoStreamSessionHandler && isMultimodalSession
      ? new videoStreamHandler.VideoStreamSessionHandler({ maxFps: 1 })
      : null;
  const connectionStartTime = Date.now();
  let sessionEndedEventSent = false; // Ensure session_end analytics is emitted at most once

  const startUpstreamFirstResponseMeasure = () => {
    if (upstreamFirstResponsePending) return;
    upstreamFirstResponsePending = true;
    PERF.measure('website.upstream.model.first_response.ms', 'start', {
      sessionId,
      siteId: session.siteId,
    });
  };

  const finishUpstreamFirstResponseMeasure = () => {
    if (!upstreamFirstResponsePending) return;
    upstreamFirstResponsePending = false;
    PERF.measure('website.upstream.model.first_response.ms', 'end', {
      sessionId,
      siteId: session.siteId,
    });
  };

  const startTurnResponseMeasure = (source) => {
    if (turnResponsePending) return;
    turnResponsePending = true;
    turnHadToolCalls = false;
    PERF.measure('website.turn.response.ms', 'start', {
      sessionId,
      siteId: session.siteId,
      source,
    });
  };

  const finishTurnResponseMeasure = () => {
    if (!turnResponsePending) return;
    turnResponsePending = false;
    PERF.measure('website.turn.response.ms', 'end', {
      sessionId,
      siteId: session.siteId,
      hadToolCalls: turnHadToolCalls,
    });
  };

  // Helper function to trigger summary generation via API route
  const triggerSummaryGeneration = async () => {
    if (summaryGenerated) {
      return; // Already generated
    }
    
    summaryGenerated = true;
    const duration = Date.now() - startTimestamp;
    
    logger.info('📝 [VoiceProxy] Starting conversation summary generation via API', {
      sessionId,
      transcriptLength: conversationTranscript.length,
      duration,
      agentId: session.siteId,
      transcriptPreview: conversationTranscript.slice(0, 2).map(m => ({ role: m.role, contentLength: m.content.length })),
    });
    
    try {
      // Determine API base URL
      // Try environment variable first, then construct from request if available
      let apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;
      
      if (!apiBaseUrl && clientWs?.upgradeReq) {
        // Construct from request headers
        const host = clientWs.upgradeReq.headers.host || 'localhost:3000';
        const protocol = clientWs.upgradeReq.headers['x-forwarded-proto'] || 
                        (clientWs.upgradeReq.secure ? 'https' : 'http') ||
                        'http';
        apiBaseUrl = `${protocol}://${host}`;
      }
      
      // Fallback to localhost for development
      if (!apiBaseUrl) {
        apiBaseUrl = process.env.NODE_ENV === 'production' 
          ? 'https://askable.gentic.in' 
          : 'http://localhost:3000';
      }
      
      const apiUrl = `${apiBaseUrl}/api/conversations/summarize`;
      
      logger.debug('📡 [VoiceProxy] Calling conversation summary API', {
        sessionId,
        apiUrl: apiUrl.replace(/\/\/.*@/, '//***'), // Hide credentials if any
        transcriptLength: conversationTranscript.length,
      });
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId,
          agentId: session.siteId,
          tenantId: session.tenantId || undefined,
          transcript: conversationTranscript,
          duration,
          conversationType: 'website',
          visitorId,
          visitorInfo,
          apiKey: session.apiKey, // Pass API key for summary generation
          collectedData: collectedData || undefined,
          actionsTaken: actionsTaken.length ? actionsTaken : undefined,
          attachmentMetadata: attachmentMetadata.length ? attachmentMetadata : undefined,
          summaryEmailRecipient:
            session.playgroundSummaryEmail && String(session.playgroundSummaryEmail).trim()
              ? String(session.playgroundSummaryEmail).trim()
              : undefined,
          // AgentMem: same user id as connection-time context (`sanitizeVoiceMemUserId` in summarize route).
          memUserId: session.fingerprint
            ? String(session.fingerprint).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || undefined
            : undefined,
        }),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText || `HTTP ${response.status}` };
        }
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.summary) {
        logger.info('✅ [VoiceProxy] Conversation summary generated and stored via API', {
          sessionId,
          summaryId: result.summaryId,
          summaryLength: result.summary.summary?.length,
          duration: result.summary.duration,
          messageCount: result.summary.messageCount,
        });
      } else {
        logger.warn('⚠️ [VoiceProxy] Conversation summary API returned unexpected response', {
          sessionId,
          result: result,
        });
      }
    } catch (error) {
      logger.error('❌ [VoiceProxy] Failed to generate conversation summary via API', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        sessionId,
      });
    }
  };

  // Helper to send sparse widget analytics events from the proxy (AS-WIDGET-2-2).
  // Best-effort only: failures are logged but do not affect the session.
  const sendWidgetAnalyticsEventFromProxy = async (eventType, properties) => {
    try {
      // Determine API base URL (reuse same logic as summary generation)
      let apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;

      if (!apiBaseUrl && clientWs?.upgradeReq) {
        const host = clientWs.upgradeReq.headers.host || 'localhost:3000';
        const protocol =
          clientWs.upgradeReq.headers['x-forwarded-proto'] ||
          (clientWs.upgradeReq.secure ? 'https' : 'http') ||
          'http';
        apiBaseUrl = `${protocol}://${host}`;
      }

      if (!apiBaseUrl) {
        apiBaseUrl =
          process.env.NODE_ENV === 'production'
            ? 'https://askable.gentic.in'
            : 'http://localhost:3000';
      }

      const apiUrl = `${apiBaseUrl}/api/widget/analytics`;

      const body = {
        siteId: session.siteId,
        sessionId,
        widgetType: 'askable-ws',
        eventType,
        properties: {
          ...(properties || {}),
          transcriptLength: conversationTranscript.length,
          hasUserInput: conversationTranscript.some((m) => m.role === 'user'),
          hasAssistantMessages: conversationTranscript.some((m) => m.role === 'assistant'),
        },
      };

      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        // Do not keep the socket alive for analytics; summary generation handles long-running work.
      });
    } catch (error) {
      logger.debug('[VoiceProxy] Failed to send widget analytics event (ignored)', {
        eventType,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  // Clear all website session timers
  const clearAllWebsiteTimers = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (noResponseFromUserTimer) {
      clearTimeout(noResponseFromUserTimer);
      noResponseFromUserTimer = null;
    }
    if (noResponseAfterAgentTimer) {
      clearTimeout(noResponseAfterAgentTimer);
      noResponseAfterAgentTimer = null;
    }
    if (noAgentResponseAfterSilenceTimer) {
      clearTimeout(noAgentResponseAfterSilenceTimer);
      noAgentResponseAfterSilenceTimer = null;
    }
    if (maxSessionDurationTimer) {
      clearTimeout(maxSessionDurationTimer);
      maxSessionDurationTimer = null;
    }
    for (const stopPoll of workflowPollStopFns.splice(0, workflowPollStopFns.length)) {
      try {
        stopPoll();
      } catch {
        // ignore
      }
    }
  };

  // Helper to emit a single session_end analytics event per session, regardless of path.
  const sendSessionEndAnalytics = (reason) => {
    if (sessionEndedEventSent) {
      return;
    }
    sessionEndedEventSent = true;

    const sessionDurationMs = Date.now() - connectionStartTime;

    // Map reason → high-level resolution status for analytics.
    let resolutionStatus = 'completed';
    const reasonLower = (reason || '').toLowerCase();
    if (reasonLower.includes('no user response')) {
      resolutionStatus = 'no_response';
    } else if (reasonLower.includes('no agent response')) {
      resolutionStatus = 'agent_no_response';
    } else if (reasonLower.includes('max session duration')) {
      resolutionStatus = 'max_duration';
    }

    sendWidgetAnalyticsEventFromProxy('session_end', {
      reason: reason || 'Session ended',
      resolutionStatus,
      sessionDurationMs,
    }).catch(() => {
      // best-effort only
    });
  };

  // Terminate website session: clear timers, optionally trigger summary, analytics, close connections
  const terminateWebsiteSession = (reason) => {
    const sessionDurationMs = Date.now() - connectionStartTime;
    const hasUserInput = conversationTranscript.some((m) => m.role === 'user');

    logger.info('🛑 [VoiceProxy] Terminating website session', {
      reason,
      sessionId,
      sessionDurationMs,
      hasUserInput,
    });

    // AS-WIDGET-2-2: session_end event emitted once per session from the proxy.
    sendSessionEndAnalytics(reason);

    clearAllWebsiteTimers();
    void updateSessionFields(sessionId, {
      lifecycleStatus: 'ended',
      conversationSnapshot: conversationTranscript.slice(-80),
    });
    if (!summaryGenerated && (conversationTranscript.length > 0 || attachmentMetadata.length > 0) && session.apiKey) {
      triggerSummaryGeneration();
    }
    if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
      try {
        geminiWs.close();
      } catch (e) {
        logger.debug('Gemini close error (ignored):', e?.message);
      }
    }
    if (clientWs.readyState === WebSocket.OPEN) {
      try {
        clientWs.send(
          JSON.stringify({
            type: 'session_ended',
            reason: reason || 'Session ended',
            canResume: false,
          }),
        );
      } catch (e) {
        logger.debug('Could not send session_ended (ignored):', e?.message);
      }
      clientWs.close(1000, reason && reason.length <= 120 ? reason : 'Session ended');
    }
  };

  /** Soft idle: close Gemini + client WS, keep Redis conversation for resume. */
  const enterIdleState = (reason) => {
    if (!sessionIdleHelpers.shouldSoftIdle(sessionPolicy)) {
      terminateWebsiteSession(reason);
      return;
    }

    const now = Date.now();
    const resumeUntil = now + sessionPolicy.resumeWindowMs;

    logger.info('💤 [VoiceProxy] Entering soft idle', {
      reason,
      sessionId,
      resumeUntil,
      transcriptLength: conversationTranscript.length,
      hasResumptionHandle: !!resumptionHandle,
    });

    clearAllWebsiteTimers();

    void updateSessionFields(sessionId, {
      lifecycleStatus: 'idle',
      idleAt: now,
      idleReason: reason || 'idle',
      resumeUntil,
      conversationSnapshot: conversationTranscript.slice(-80),
      resumptionHandle: resumptionHandle || undefined,
      resumptionUpdatedAt: resumptionUpdatedAt || undefined,
      sessionPolicy,
    });

    if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
      try {
        geminiWs.close();
      } catch (e) {
        logger.debug('Gemini close on idle (ignored):', e?.message);
      }
    }

    if (clientWs.readyState === WebSocket.OPEN) {
      try {
        clientWs.send(
          JSON.stringify({
            type: 'session_idle',
            reason: reason || 'Session idle',
            canResume: true,
            resumeUntilMs: resumeUntil,
          }),
        );
      } catch (e) {
        logger.debug('Could not send session_idle (ignored):', e?.message);
      }
      clientWs.close(1000, 'idle');
    }
  };

  const handleUserSilenceTimeout = (reason) => {
    enterIdleState(reason || 'No user response - session idle');
  };

  // Reset silence timer: after SILENCE_TIMEOUT_MS with no audio from client, send audioStreamEnd to Gemini.
  // We only apply this after we've actually received user audio at least once AND the agent has finished
  // a turn. Otherwise it can prematurely cut the agent's speech in noisy environments.
  const handleNoAgentResponseAfterSilence = (options = {}) => {
    const { source = 'unknown', msSinceLastAudio } = options;

    // If agent doesn't respond within the timeout, disconnect with message.
    if (noAgentResponseAfterSilenceTimer) {
      clearTimeout(noAgentResponseAfterSilenceTimer);
      noAgentResponseAfterSilenceTimer = null;
    }

    // Notify client that silence was detected so widget transitions to "Thinking..."
    if (clientWs && clientWs.readyState === WebSocket.OPEN) {
      try {
        clientWs.send(JSON.stringify({ type: 'silence_detected' }));
      } catch (e) {
        logger.debug('Could not send silence_detected (ignored):', e?.message);
      }
    }

    logger.debug('⏱️ [VoiceProxy] Starting agent response timeout after silence', {
      sessionId,
      source,
      timeoutMs: NO_RESPONSE_TIMEOUT_MS,
      msSinceLastAudio,
    });

    noAgentResponseAfterSilenceTimer = setTimeout(() => {
      noAgentResponseAfterSilenceTimer = null;
      logger.warn('⏰ [VoiceProxy] No agent response after silence - disconnecting', {
        sessionId,
        timeoutMs: NO_RESPONSE_TIMEOUT_MS,
        source,
      });

      // Send message to client before disconnecting
      if (clientWs && clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(
            JSON.stringify({
              type: 'text',
              text: "I'm here if you need me. Just click the mic button to speak to me",
            })
          );
        } catch (e) {
          logger.debug('Could not send disconnect message (ignored):', e?.message);
        }
      }

      terminateWebsiteSession('No agent response after silence - session ended');
    }, NO_RESPONSE_TIMEOUT_MS);
  };

  const resetSilenceTimer = () => {
    if (SERVER_VAD_ENABLED || !hasReceivedAnyAudioFromClient || !agentFinishedSpeaking) {
      return;
    }
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    lastAudioReceivedTime = Date.now();
    silenceTimer = setTimeout(() => {
      silenceTimer = null;
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        const endMessage = JSON.stringify({
          realtimeInput: { audioStreamEnd: true },
        });
        geminiWs.send(endMessage);
        logger.debug('🔇 [VoiceProxy] Silence detected, sent audioStreamEnd to Gemini', {
          sessionId,
          msSinceLastAudio: Date.now() - (lastAudioReceivedTime || 0),
        });
        handleNoAgentResponseAfterSilence({
          source: 'silenceTimer',
          msSinceLastAudio: Date.now() - (lastAudioReceivedTime || 0),
        });
      }
    }, SILENCE_TIMEOUT_MS);
  };

  const clearSilenceTimer = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  // Start 30s no-response timer after agent finishes speaking; if no user audio, disconnect
  const startNoResponseAfterAgentTimeout = () => {
    if (noResponseAfterAgentTimer) {
      clearTimeout(noResponseAfterAgentTimer);
      noResponseAfterAgentTimer = null;
    }
    if (agentFinishedSpeaking) {
      logger.debug('⏱️ [VoiceProxy] Starting no-response timeout after agent spoke', {
        sessionId,
        timeoutMs: NO_RESPONSE_TIMEOUT_MS,
      });
      noResponseAfterAgentTimer = setTimeout(() => {
        noResponseAfterAgentTimer = null;
        logger.warn('⏰ [VoiceProxy] No user response after agent - idle/end', {
          sessionId,
          timeoutMs: NO_RESPONSE_TIMEOUT_MS,
        });
        handleUserSilenceTimeout('No user response - session idle');
      }, NO_RESPONSE_TIMEOUT_MS);
    }
  };

  const resetNoResponseAfterAgentTimeout = () => {
    if (noResponseAfterAgentTimer) {
      clearTimeout(noResponseAfterAgentTimer);
      noResponseAfterAgentTimer = null;
    }
    agentFinishedSpeaking = false;
  };

  // For website protocol, route to website-handler which has conversation tracking
  /*
  if (detectedProtocol === 'website1') {
    try {
      const { handleWebsiteConnection } = require('./protocols/website-handler.js');
      
      if (!handleWebsiteConnection || typeof handleWebsiteConnection !== 'function') {
        throw new Error('handleWebsiteConnection not found or not a function');
      }
      
      logger.debug('Routing to website handler', {
        sessionId,
        hasSession: !!session,
      });
      
      await handleWebsiteConnection(clientWs, session);
      return;
    } catch (error) {
      logger.error('Failed to load website handler, falling back to direct connection:', {
        error: error.message,
        stack: error.stack,
      });
      // Fall through to direct connection below
    }
  }
*/

  // Connect to Google Gemini WebSocket (fallback for website or if handler fails)
  const geminiWsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(session.apiKey)}`;
  
  logger.debug('Connecting to Gemini WebSocket:', {
    url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
    model: session.model,
    hasApiKey: !!session.apiKey,
    apiKeyLength: session.apiKey?.length || 0,
  });
  
  let geminiWs = null;
  let setupSent = false;
  let liveApiVoiceProfile = 'flash-live-2_5';
  let initialMessageSent = false;
  const messageQueue = []; // Queue for messages received before Gemini is ready

  // Helper function to process queued messages
  const processMessageQueue = () => {
    if (!geminiWs || geminiWs.readyState !== WebSocket.OPEN) {
      return 0;
    }
    
    let processedCount = 0;
    while (messageQueue.length > 0) {
      const queuedMessage = messageQueue.shift();
      if (queuedMessage && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        const isAudioMessage = queuedMessage.includes('"audio"');
        if (isAudioMessage) {
          startUpstreamFirstResponseMeasure();
        }
        geminiWs.send(queuedMessage);
        processedCount++;
        logger.trace('📤 [VoiceProxy] Sent queued message to Gemini', {
          sessionId,
          messageType: isAudioMessage ? 'audio chunk' : 'other',
          remainingInQueue: messageQueue.length,
          processedCount,
        });
      }
    }
    return processedCount;
  };

  try {
    PERF.measure('gemini.upstream.model.connect.ms', 'start', {
      sessionId,
      siteId: session.siteId,
      model: session.model,
    });
    geminiWs = new WebSocket(geminiWsUrl);

    geminiWs.on('open', () => {
      PERF.measure('gemini.upstream.model.connect.ms', 'end', {
        sessionId,
        siteId: session.siteId,
        model: session.model,
      });
      logger.debug('Connected to Gemini WebSocket');

      // Use session voice (resolved from agent voiceParameters/voiceName) or language-based default
      const langShort = (session.language || '').trim().toLowerCase();
      const voiceName = (session.voiceName && String(session.voiceName).trim())
        ? String(session.voiceName).trim()
        : (langShort && !langShort.startsWith('en') ? 'Aoede' : 'Orus');

      // Build tools array: data collection + e-commerce tools + customer service helpers
      const toolsArray = [];

      // Optional tools for leads/data-collection agents (send_collected_data)
      if (session.collectDataEnabled || session.dataCollectionEnabled) {
        toolsArray.push({
          functionDeclarations: [
            {
              name: 'send_collected_data',
              description: appendToolCallVoiceUxHint(
                `Save lead/customer data you already have. Call this when the lead is qualified — ` +
                  `include qualifying answers in otherData/qualifiers. name/email/phone are optional ` +
                  `and should only be included if the visitor volunteered them; do not delay this tool ` +
                  `to solicit contact details. Call it IN THE SAME RESPONSE when qualified.`,
              ),
              parameters: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING', description: 'Customer or lead name' },
                  email: { type: 'STRING', description: 'Email address' },
                  phone: { type: 'STRING', description: 'Phone number' },
                  qualifiers: {
                    type: 'STRING',
                    description:
                      'Qualifying answers or structured notes as plain text (e.g. interest, budget, product, or key-value lines).',
                  },
                  otherData: {
                    type: 'STRING',
                    description: 'Additional data in text format (e.g. notes, comments, preferences, or any other free-form information the user provided)',
                  },
                },
              },
            },
          ],
        });
      }

      // Customer context tool (demo v1) – enabled for HappyInvestor.in customer-service demo.
      // This lets the agent fetch portfolio / tickets / transactions for Karthik or Aneesh
      // by calling get_customer_context; the handler is backed by CMS data.
      if (session.siteId === 'happy-investor-cs') {
        toolsArray.push({
          functionDeclarations: [
            {
              name: 'get_customer_context',
              description:
                'Fetch customer-specific context for this question, such as portfolio summary, recent transactions, or ticket status. Use this when you need data about this specific customer, not generic policy answers.',
              parameters: {
                type: 'OBJECT',
                properties: {
                  customerId: {
                    type: 'STRING',
                    description:
                      "Logical identifier for the customer. For the HappyInvestor.in demo, use 'karthik' or 'aneesh'.",
                  },
                  question: {
                    type: 'STRING',
                    description:
                      'Natural language description of what you are trying to answer for this customer (e.g. "current portfolio allocation", "latest ticket status").',
                  },
                  source: {
                    type: 'STRING',
                    description:
                      "Optional hint for which backing store to use: 'knowledge', 'user_api', or 'combined'. In this demo you can omit it or use 'user_api'.",
                  },
                  knowledgeSourceId: {
                    type: 'STRING',
                    description:
                      'Optional override for which Knowledge Source to use for policy/FAQ style questions (not required for this demo).',
                  },
                  userDataEndpoint: {
                    type: 'STRING',
                    description:
                      'Optional logical name or relative path for a user data API route. In this demo it is not needed; data comes from a built-in source.',
                  },
                  additionalFilters: {
                    type: 'OBJECT',
                    description:
                      'Optional key-value filters such as timeframe or account type. You can omit this for most questions in the demo.',
                  },
                },
                required: ['customerId', 'question'],
              },
            },
          ],
        });
      }

      // AS-WIDGET-2-8: Voice form mode – update_form_field (live fill) + submit_form (when all fields collected)
      if (session.formFields && session.formFields.length > 0) {
        const fieldNames = session.formFields.map((f) => f.name).join(', ');
        toolsArray.push({
          functionDeclarations: [
            {
              name: 'update_form_field',
              description: `Update a single form field with the value the user provided. Call this tool AS SOON AS you have collected the value for a field — do not wait until the end. The form fields to collect are: ${fieldNames}. Use the exact field name (e.g. name, email, phone) as fieldName.`,
              parameters: {
                type: 'OBJECT',
                properties: {
                  fieldName: {
                    type: 'STRING',
                    description: 'The exact name of the form field (must be one of: ' + fieldNames + ')',
                  },
                  value: {
                    type: 'STRING',
                    description: 'The value the user provided for this field',
                  },
                },
                required: ['fieldName', 'value'],
              },
            },
            {
              name: 'submit_form',
              description: `Submit the form once you have collected all required form fields and updated them via update_form_field. Call this tool once when all data has been collected — do not ask the user to confirm; just submit.`,
              parameters: {
                type: 'OBJECT',
                properties: {},
                required: [],
              },
            },
          ],
        });
      }

      // E-commerce tools (if enabled)
      if (session.enableEcommerce && session.eCommerceConfig) {
        const ecommerceConfig = session.eCommerceConfig;

        // Product search tool (if enabled)
        if (ecommerceConfig.enableSearchProducts) {
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'search_products',
                description:
                  'Search for products in the e-commerce store. Use this when the user asks about products, wants to find items, or is looking for something specific.',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    query: {
                      type: 'STRING',
                      description: 'Search query describing what products the user is looking for (e.g., "red jacket", "laptop under $1000", "running shoes")',
                    },
                    limit: {
                      type: 'NUMBER',
                      description: 'Maximum number of products to return (default: 10, max: 20)',
                    },
                  },
                  required: ['query'],
                },
              },
            ],
          });
        }

        // Add to cart tool (if enabled)
        if (ecommerceConfig.enableAddToCart) {
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'add_to_cart',
                description:
                  'Generate add-to-cart information for a product variant. Returns URLs and payload that the client can use to add items to cart via Shopify AJAX API or form redirect. Use this when the user wants to add an item to their cart. You should have the product variant ID from a previous search_products call. The variant ID can be the GID (gid://shopify/ProductVariant/123) or numeric ID.',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    variantId: {
                      type: 'STRING',
                      description: 'Product variant ID (GID or numeric ID from search_products results)',
                    },
                    quantity: {
                      type: 'NUMBER',
                      description: 'Quantity to add (default: 1)',
                    },
                  },
                  required: ['variantId'],
                },
              },
            ],
          });
        }

        // Begin checkout tool (if enabled)
        if (ecommerceConfig.enableBeginCheckout) {
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'begin_checkout',
                description:
                  'Generate a checkout URL. Use this when the user wants to proceed to checkout or complete their purchase. Returns the checkout URL that the client should redirect to. Note: Items should already be in the cart (via add_to_cart) before calling this.',
                parameters: {
                  type: 'OBJECT',
                  properties: {},
                  required: [],
                },
              },
            ],
          });
        }

        // Product recommendation workflow tool
        if (session.enableSendProductRecommendation === true) {
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'send_product_recommendation',
                description:
                  'Send a product recommendation to the customer via email, SMS, or WhatsApp. Use this when the user wants to share a product with someone, save it for later, or receive product details via a different channel.',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    productId: {
                      type: 'STRING',
                      description: 'Product ID from search_products results',
                    },
                    productTitle: {
                      type: 'STRING',
                      description: 'Product title',
                    },
                    productUrl: {
                      type: 'STRING',
                      description: 'Product URL',
                    },
                    customerEmail: {
                      type: 'STRING',
                      description: 'Customer email address (optional, if available)',
                    },
                    customerPhone: {
                      type: 'STRING',
                      description: 'Customer phone number (optional, if available)',
                    },
                    message: {
                      type: 'STRING',
                      description: 'Optional custom message to include with the recommendation',
                    },
                  },
                  required: ['productId', 'productTitle', 'productUrl'],
                },
              },
            ],
          });
        }

        // Customer call workflow tool
        if (session.enableTriggerCustomerCall === true) {
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'trigger_customer_call',
                description:
                  'Trigger a phone call to the customer. Use this when the user requests a callback, wants to speak with someone, or when follow-up is needed.',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    customerPhone: {
                      type: 'STRING',
                      description: 'Customer phone number',
                    },
                    reason: {
                      type: 'STRING',
                      description: 'Reason for the call (e.g., "product_recommendation", "cart_abandonment", "order_followup", "customer_support")',
                    },
                    productId: {
                      type: 'STRING',
                      description: 'Optional product ID if call is related to a specific product',
                    },
                    productTitle: {
                      type: 'STRING',
                      description: 'Optional product title if call is related to a specific product',
                    },
                  },
                  required: ['customerPhone', 'reason'],
                },
              },
            ],
          });
        }
      }

      // Wave 3 (P1X-9e): workflow start/schedule tools when WM is configured.
      if (session.enableWorkflowTools && session.tenantId) {
        try {
          const { buildWorkflowTools } = require('@/lib/workflow/gemini-workflow-tools');
          const workflowTools = buildWorkflowTools(session);
          if (workflowTools) {
            toolsArray.push(...workflowTools);
          }
        } catch (workflowToolsErr) {
          logger.warn('Could not load workflow tools for voice proxy', {
            error: workflowToolsErr?.message,
            sessionId,
          });
        }
      }

      // AS-W-2-6: Sales handoff – request_sales_callback (website phone callback)
      if (session.enableHandoff && session.handoffConfig?.handoffPhoneNumbers?.length) {
          const collectDataNote = session.collectDataEnabled
            ? ' If send_collected_data is available, call it in the SAME turn with name/phone when you have them, but do NOT delay or skip request_sales_callback waiting for it.'
            : '';
          toolsArray.push({
            functionDeclarations: [
              {
                name: 'request_sales_callback',
                description:
                  'Use when the user wants a callback from a sales or support agent, or agrees to be called. Collect the full phone number including country code (E.164, e.g. +918197991999). If they give only local digits, ask for the country code, then call this tool in the SAME turn once you have + and country code. Tell them they will receive a callback shortly. Never claim you scheduled a callback without invoking this tool.' +
                  collectDataNote,
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    phone: {
                      type: 'STRING',
                      description:
                        'Customer phone in E.164 format (e.g. +918197991999). MUST include + and country code.',
                    },
                    name: {
                      type: 'STRING',
                      description: 'Optional customer name if provided.',
                    },
                  },
                  required: ['phone'],
                },
              },
            ],
          });
      }

      // Customer service / dashboard navigation helper – navigate_dashboard_tab.
      // Enabled for all website agents; UI will ignore it when no dashboard is present.
      // Opt-in only: enable explicitly per session.
      if (session.enableNavigateDashboardTab === true) {
        toolsArray.push({
          functionDeclarations: [
            {
              name: 'navigate_dashboard_tab',
              description:
                'Use this when the user is asking about a topic that is best answered by focusing a specific dashboard tab (e.g. overview, portfolio, performance, risk, transactions, tickets, support). Call this WHILE you are answering; do not pause the conversation. Explain your answer in words as usual.',
              parameters: {
                type: 'OBJECT',
                properties: {
                  tabId: {
                    type: 'STRING',
                    description:
                      "Logical id of the tab to show. For the HappyInvestor.in wealth management demo, use one of: 'overview', 'portfolio', 'performance', 'risk', 'transactions', 'tickets', 'support'.",
                  },
                  reason: {
                    type: 'STRING',
                    description:
                      'Optional, short explanation of why this tab is relevant to the user question.',
                  },
                  focusSectionId: {
                    type: 'STRING',
                    description:
                      'Optional, logical id of a section within the tab (e.g. a specific chart or table) that should be brought into focus.',
                  },
                },
                required: ['tabId'],
              },
            },
          ],
        });
      }

      const tools = toolsArray.length > 0 ? toolsArray : undefined;

      function mapStartSensitivityLevel(level) {
        const l = String(level || 'high').toLowerCase();
        if (l === 'low') return 'START_SENSITIVITY_LOW';
        if (l === 'medium') return 'START_SENSITIVITY_MEDIUM';
        return 'START_SENSITIVITY_HIGH';
      }
      function mapEndSensitivityLevel(level) {
        const l = String(level || 'high').toLowerCase();
        if (l === 'low') return 'END_SENSITIVITY_LOW';
        if (l === 'medium') return 'END_SENSITIVITY_MEDIUM';
        return 'END_SENSITIVITY_HIGH';
      }
      const playgroundPauseMs =
        PLAYGROUND_SESSION &&
        typeof session.playgroundPauseCommitMs === 'number' &&
        Number.isFinite(session.playgroundPauseCommitMs)
          ? Math.min(3000, Math.max(200, Math.round(session.playgroundPauseCommitMs)))
          : null;
      const aadSilenceMs =
        playgroundPauseMs !== null
          ? playgroundPauseMs
          : PLAYGROUND_SESSION &&
              typeof session.playgroundSilenceDurationMs === 'number' &&
              Number.isFinite(session.playgroundSilenceDurationMs)
            ? Math.min(5000, Math.max(100, Math.round(session.playgroundSilenceDurationMs)))
            : 600;
      const aadPrefixMs =
        playgroundPauseMs !== null
          ? Math.min(800, Math.max(20, Math.round(playgroundPauseMs / 4)))
          : PLAYGROUND_SESSION &&
              typeof session.playgroundPrefixPaddingMs === 'number' &&
              Number.isFinite(session.playgroundPrefixPaddingMs)
            ? Math.min(1000, Math.max(0, Math.round(session.playgroundPrefixPaddingMs)))
            : 200;

      const speechUnifiedLevel =
        session.playgroundUserSpeechSensitivity ||
        session.playgroundSpeechStartSensitivity ||
        'high';

      // Log enabled tools for this agent
      if (tools && tools.length > 0) {
        const enabledTools = tools.flatMap(tool => 
          tool.functionDeclarations?.map(fd => fd.name) || []
        );
        enabledToolNames = enabledTools;
        logger.info('🔧 [VoiceProxy] Enabled tools for agent:', {
          sessionId,
          siteId: session.siteId,
          toolCount: enabledTools.length,
          tools: enabledTools,
          collectDataEnabled: session.collectDataEnabled || false,
          formFieldsCount: session.formFields?.length ?? 0,
          enableEcommerce: session.enableEcommerce || false,
          enableWorkflowTools: session.enableWorkflowTools || false,
          enableHandoff: session.enableHandoff || false,
          eCommerceConfig: session.eCommerceConfig ? {
            shopifyUrl: session.eCommerceConfig.shopifyUrl,
            enableSearchProducts: session.eCommerceConfig.enableSearchProducts || false,
            enableAddToCart: session.eCommerceConfig.enableAddToCart || false,
            enableBeginCheckout: session.eCommerceConfig.enableBeginCheckout || false,
          } : undefined,
        });
      } else {
        enabledToolNames = [];
        logger.info('🔧 [VoiceProxy] No tools enabled for agent', {
          sessionId,
          siteId: session.siteId,
          collectDataEnabled: session.collectDataEnabled || false,
          formFieldsCount: session.formFields?.length ?? 0,
          enableEcommerce: session.enableEcommerce || false,
          enableWorkflowTools: session.enableWorkflowTools || false,
          enableHandoff: session.enableHandoff || false,
        });
      }

      liveApiVoiceProfile = liveApiVoice.resolveLiveApiVoiceProtocolProfile(session.model);

      const automaticActivityDetection = SERVER_VAD_ENABLED
        ? { disabled: true }
        : isMultimodalSession
          ? { disabled: true }
          : {
            disabled: false,
            startOfSpeechSensitivity: PLAYGROUND_SESSION
              ? mapStartSensitivityLevel(speechUnifiedLevel)
              : 'START_SENSITIVITY_HIGH',
            endOfSpeechSensitivity: PLAYGROUND_SESSION
              ? mapEndSensitivityLevel(speechUnifiedLevel)
              : 'END_SENSITIVITY_HIGH',
            prefixPaddingMs: aadPrefixMs,
            silenceDurationMs: aadSilenceMs,
          };

      const systemInstructionText = (() => {
        const text = buildGeminiSystemInstructionText(session, PLAYGROUND_SESSION);
        const boundary = '\n\n\n[USER_SECTION]';
        const splitAt = text.indexOf(boundary);
        const systemSection = splitAt >= 0 ? text.slice(0, splitAt) : text;
        const userSection =
          splitAt >= 0 ? text.slice(splitAt + boundary.length - '[USER_SECTION]'.length) : '';
        const logContext = {
          source: 'voice_proxy',
          phase: 'gemini_setup',
          sessionId: session.sessionId,
          siteId: session.siteId,
          userId: session.fingerprint,
          systemSectionLength: systemSection.length,
          userSectionLength: userSection.length,
          promptLength: text.length,
        };
        logger.debug('voice_session.init.system_section', {
          ...logContext,
          systemSection,
        });
        logger.debug('voice_session.init.user_section', {
          ...logContext,
          userSection,
        });
        return text;
      })();

      const setupMessage = isMultimodalSession && liveApiMultimodal
        ? liveApiMultimodal.buildMultimodalWsSetupMessageForProfile(
            liveApiMultimodal.resolveLiveApiMultimodalProfile(session.model),
            {
              model: session.model,
              voiceName: voiceName || 'Orus',
              systemInstructionText,
              tools,
              disableAutomaticActivityDetection: true,
              enableSessionResumption: sessionPolicy.enableSessionResumption,
              resumptionHandle:
                isResumeConnection && resumeMethod === 'resumption_handle'
                  ? resumptionHandle
                  : undefined,
              enableContextWindowCompression: sessionPolicy.enableContextWindowCompression,
            },
          )
        : liveApiVoice.buildVoiceProxySetupMessageForProfile(liveApiVoiceProfile, {
            model: session.model,
            voiceName: voiceName || 'Orus',
            systemInstructionText,
            tools,
            automaticActivityDetection,
            enableSessionResumption: sessionPolicy.enableSessionResumption,
            resumptionHandle:
              isResumeConnection && resumeMethod === 'resumption_handle'
                ? resumptionHandle
                : undefined,
            enableContextWindowCompression: sessionPolicy.enableContextWindowCompression,
          });
/*
      // Send setup message immediately to activate Native Audio model features
      const setupMessage = {
        setup: {
          model: session.model,
          generation_config: {
            response_modalities: ['AUDIO'],
            input_audio_transcription: {},
            output_audio_transcription: {},
            realtime_input_config: {
              automatic_activity_detection: {
                start_threshold: 0.3, // More sensitive start detection
                end_threshold: 0.5, // Controls how quickly it stops listening, lower is more sensitive
                prefix_padding_ms: 20, // Add padding to the start of the speech
                silence_duration_ms: 500, // Stop listening after silence for this duration
              },
            },
            speech_config: {
              voice_config: {
                prebuilt_voice_config: { voice_name: 'Puck' }
              }
            }
          },
          system_instruction: {
            parts: [{ text: session.systemPrompt }]
          }
        }
      };
*/
      const setupJson = JSON.stringify(setupMessage);
      
      // Log setup message structure for debugging (without sensitive data)
      logger.debug('Setup message structure:', {
        profile: liveApiVoiceProfile,
        setupKeys: Object.keys(setupMessage.setup),
        generationConfigKeys: Object.keys(
          setupMessage.setup.generationConfig || setupMessage.setup.generation_config || {},
        ),
        hasRealtimeInputConfig: !!setupMessage.setup.realtimeInputConfig,
        realtimeInputConfigKeys: setupMessage.setup.realtimeInputConfig
          ? Object.keys(setupMessage.setup.realtimeInputConfig)
          : [],
        hasAutomaticActivityDetection:
          !!setupMessage.setup.realtimeInputConfig?.automaticActivityDetection,
        automaticActivityDetectionKeys: setupMessage.setup.realtimeInputConfig
          ?.automaticActivityDetection
          ? Object.keys(setupMessage.setup.realtimeInputConfig.automaticActivityDetection)
          : [],
      });
      
      geminiWs.send(setupJson);
      setupSent = true;
      logger.debug('Setup message sent to Gemini', {
        messageLength: setupJson.length,
        model: setupMessage.setup.model,
        profile: liveApiVoiceProfile,
        hasSystemPrompt: !!(
          setupMessage.setup.systemInstruction?.parts?.[0]?.text ||
          setupMessage.setup.system_instruction?.parts?.[0]?.text
        ),
        systemPromptLength:
          setupMessage.setup.systemInstruction?.parts?.[0]?.text?.length ||
          setupMessage.setup.system_instruction?.parts?.[0]?.text?.length ||
          0,
      });

      // flash-live-2_5: greeting on open. flash-live-3_1 / 3_8: greeting after setupComplete (message handler).
      if (
        !initialMessageSent &&
        geminiWs &&
        geminiWs.readyState === WebSocket.OPEN &&
        liveApiVoiceProfile === 'flash-live-2_5'
      ) {
        initialMessageSent = true;
        if (isResumeConnection) {
          const replayTurns = sessionIdleHelpers.buildTranscriptReplayClientContents(
            conversationTranscript,
            sessionPolicy.resumeReplayMaxTurns,
          );
          for (const turn of replayTurns) {
            try {
              geminiWs.send(
                JSON.stringify({
                  clientContent: { turns: [turn], turnComplete: true },
                }),
              );
            } catch {
              // ignore
            }
          }
          if (replayTurns.length > 0 && resumeMethod === 'fresh') {
            resumeMethod = 'transcript_replay';
          }
          try {
            geminiWs.send(
              JSON.stringify({
                realtimeInput: { text: sessionIdleHelpers.SESSION_RESUME_NUDGE_TEXT },
              }),
            );
          } catch {
            // ignore
          }
          if (clientWs.readyState === WebSocket.OPEN) {
            try {
              clientWs.send(
                JSON.stringify({
                  type: 'session_resumed',
                  method: resumeMethod || 'transcript_replay',
                }),
              );
            } catch {
              // ignore
            }
          }
        } else {
          const greetingMessages = liveApiVoice.buildFlashLive25VoiceProxyGreetingOnOpenMessages({
            serverVadEnabled: SERVER_VAD_ENABLED,
          });
          for (const greetingMsg of greetingMessages) {
            geminiWs.send(JSON.stringify(greetingMsg));
          }
          logger.debug('Initial conversation message sent to Gemini (post-setup, flash-live-2_5)', {
            sessionId,
            messageCount: greetingMessages.length,
            wrapWithManualActivity: SERVER_VAD_ENABLED,
          });
        }
      }

      // Process any queued messages immediately after setup is sent
      // This ensures audio messages aren't delayed waiting for Gemini's first response
      // In dev mode, Gemini might take longer to respond, so we process the queue proactively
      // Try processing immediately first, then retry after a short delay
      if (messageQueue.length > 0) {
        logger.debug('📤 [VoiceProxy] Processing queued messages after setup sent', {
          sessionId,
          queuedCount: messageQueue.length,
        });
        // Try immediate processing first (setup might already be processed)
        processMessageQueue();
        // Also schedule a retry after a short delay to catch any messages that arrived during setup
        setTimeout(() => {
          const processed = processMessageQueue();
          if (process.env.NODE_ENV === 'development' && processed > 0) {
            logger.debug('📤 [VoiceProxy] Processed additional queued messages after setup delay', {
              sessionId,
              processedCount: processed,
              remainingInQueue: messageQueue.length,
            });
          }
        }, 100);
      }

      // Start website session timers: no-response (user never speaks) and max session duration
      logger.debug('⏱️ [VoiceProxy] Starting website session timers', {
        noResponseMs: NO_RESPONSE_TIMEOUT_MS,
        maxSessionMs: MAX_SESSION_DURATION_MS,
      });
      noResponseFromUserTimer = setTimeout(() => {
        noResponseFromUserTimer = null;
        if (!hasReceivedAnyAudioFromClient && !(isMultimodalSession && hasReceivedAnyTextFromClient)) {
          logger.warn('⏰ [VoiceProxy] No user speech within timeout - idle/end', {
            sessionId,
            timeoutMs: NO_RESPONSE_TIMEOUT_MS,
          });
          handleUserSilenceTimeout('No user response - session idle');
        }
      }, NO_RESPONSE_TIMEOUT_MS);

      if (MAX_SESSION_DURATION_MS > 0) {
        maxSessionDurationTimer = setTimeout(() => {
          maxSessionDurationTimer = null;
          logger.warn('⏰ [VoiceProxy] Max session duration exceeded - disconnecting', {
            sessionId,
            maxDurationMs: sessionPolicy.hardEndTimeoutMs,
          });
          terminateWebsiteSession('Max session duration exceeded');
        }, MAX_SESSION_DURATION_MS);
      } else if (MAX_SESSION_DURATION_MS <= 0 && sessionPolicy.hardEndTimeoutMs > 0) {
        terminateWebsiteSession('Max session duration exceeded');
      }
    });

    geminiWs.on('message', (data) => {
      try {
        const rawData = data.toString();
        const message = JSON.parse(rawData);

        // Process queued messages whenever we receive a message from Gemini
        // This ensures queued audio is sent as soon as Gemini is ready, not just after initial message
        // This is especially important in dev mode where there may be delays
        if (messageQueue.length > 0 && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
          const processed = processMessageQueue();
          if (process.env.NODE_ENV === 'development' && processed > 0) {
            logger.debug('📤 [VoiceProxy] Processed queued messages on Gemini message', {
              sessionId,
              processedCount: processed,
              remainingInQueue: messageQueue.length,
            });
          }
        }

        // flash-live-3_1 / 3_8 / multimodal: greeting only after setupComplete (never on open).
        const setupComplete =
          liveApiCommon?.isLiveApiSetupCompleteMessage?.(message) ??
          liveApiVoice.isLiveApiSetupCompleteMessage(message);
        const requiresSetupCompleteGate =
          (typeof liveApiVoice.requiresSetupCompleteBeforeRealtimeInput === 'function'
            ? liveApiVoice.requiresSetupCompleteBeforeRealtimeInput(liveApiVoiceProfile)
            : liveApiVoiceProfile === 'flash-live-3_1' || liveApiVoiceProfile === 'flash-live-3_8') ||
          isMultimodalSession;
        if (
          requiresSetupCompleteGate &&
          setupSent &&
          !initialMessageSent &&
          setupComplete &&
          geminiWs &&
          geminiWs.readyState === WebSocket.OPEN
        ) {
          initialMessageSent = true;

          if (isResumeConnection) {
            // Transcript replay fallback when resumption handle was not used.
            if (resumeMethod === 'transcript_replay' || resumeMethod === 'fresh') {
              const replayTurns = sessionIdleHelpers.buildTranscriptReplayClientContents(
                conversationTranscript,
                sessionPolicy.resumeReplayMaxTurns,
              );
              for (const turn of replayTurns) {
                try {
                  geminiWs.send(
                    JSON.stringify({
                      clientContent: {
                        turns: [turn],
                        turnComplete: true,
                      },
                    }),
                  );
                } catch (replayErr) {
                  logger.debug('Resume replay turn failed (ignored):', replayErr?.message);
                }
              }
              if (resumeMethod === 'fresh' && replayTurns.length > 0) {
                resumeMethod = 'transcript_replay';
              }
            }

            try {
              geminiWs.send(
                JSON.stringify({
                  realtimeInput: {
                    text: sessionIdleHelpers.SESSION_RESUME_NUDGE_TEXT,
                  },
                }),
              );
            } catch (nudgeErr) {
              logger.debug('Resume nudge failed (ignored):', nudgeErr?.message);
            }

            if (clientWs.readyState === WebSocket.OPEN) {
              try {
                clientWs.send(
                  JSON.stringify({
                    type: 'session_resumed',
                    method: resumeMethod || 'fresh',
                  }),
                );
              } catch (e) {
                logger.debug('Could not send session_resumed (ignored):', e?.message);
              }
            }

            logger.info('🔄 [VoiceProxy] Session resumed after idle', {
              sessionId,
              method: resumeMethod,
            });
          } else {
            const greetingMessages = isMultimodalSession && liveApiMultimodal
              ? liveApiMultimodal.buildMultimodalGreetingAfterSetupMessagesForProfile(
                  liveApiMultimodal.resolveLiveApiMultimodalProfile(session.model),
                )
              : typeof liveApiVoice.buildVoiceProxyGreetingAfterSetupMessagesForProfile === 'function'
                ? liveApiVoice.buildVoiceProxyGreetingAfterSetupMessagesForProfile(liveApiVoiceProfile)
                : liveApiVoice.buildFlashLive31VoiceProxyGreetingAfterSetupMessages();
            for (const greetingMsg of greetingMessages) {
              geminiWs.send(JSON.stringify(greetingMsg));
            }
            logger.debug('Initial conversation message sent to Gemini (post-setup-complete)', {
              sessionId,
              profile: liveApiVoiceProfile,
              messageCount: greetingMessages.length,
            });
          }

          if (messageQueue.length > 0) {
            processMessageQueue();
          }
        }

        // Persist Gemini session resumption handles for soft-idle reconnect.
        const nextResumptionHandle = sessionIdleHelpers.extractResumptionHandle(message);
        if (nextResumptionHandle) {
          resumptionHandle = nextResumptionHandle;
          resumptionUpdatedAt = Date.now();
          void updateSessionFields(sessionId, {
            resumptionHandle,
            resumptionUpdatedAt,
          });
        }

        // Handle tool/function calls before model-turn audio (Gemini 3.1 tool-first semantics)
        const toolCall = message.toolCall || message.tool_call;
        if (toolCall && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
          const functionCalls = toolCall.functionCalls || toolCall.function_calls || [];
          if (functionCalls.length > 0) {
            toolInFlight = true;
            turnHadToolCalls = true;
            const batchStartedAt = Date.now();
            lastToolCallBatch = {
              startedAt: new Date(batchStartedAt).toISOString(),
              toolNames: functionCalls.map((fc) => fc.name),
              toolCallIds: functionCalls.map((fc) => fc.id || fc.name),
            };
            logger.debug('🔧 [VoiceProxy] Tool call execution started', {
              sessionId,
              count: functionCalls.length,
              toolNames: functionCalls.map((fc) => fc.name),
              enabledToolNames,
            });
            void (async () => {
              PERF.measure('native-audio.tool.round_trip.ms', 'start', {
                sessionId,
                siteId: session.siteId,
                model: session.model,
                toolNames: functionCalls.map((fc) => fc.name).join(','),
              });
              try {
                const handlerResult = await executeWithVoiceToolTimeout(async () => {
              const functionResponses = [];
              let isWorkflowToolName = () => false;
              try {
                isWorkflowToolName = require('@/lib/workflow/execute-workflow-tool-call').isWorkflowToolName;
              } catch (workflowModuleErr) {
                logger.warn('Workflow tool module unavailable in voice proxy', {
                  error: workflowModuleErr?.message,
                  sessionId,
                });
              }
              for (const fc of functionCalls) {
                const toolStartedAt = Date.now();
                const prevResponseCount = functionResponses.length;
                const argsKeys = fc.args && typeof fc.args === 'object' ? Object.keys(fc.args) : [];
                const argsValues = formatToolCallArgsForLog(fc.args);
                logger.debug('🔧 [VoiceProxy] Tool call received', {
                  sessionId,
                  toolCallId: fc.id || fc.name,
                  toolName: fc.name,
                  argsKeys,
                  argsValues,
                  otherDataLength: typeof fc.args?.otherData === 'string' ? fc.args.otherData.length : undefined,
                });
                if (fc.name === 'send_collected_data' && fc.args) {
                  collectedData = { ...(collectedData || {}), ...fc.args };
                  const storedValues = formatToolCallArgsForLog(collectedData);
                  logger.info('📋 [VoiceProxy] send_collected_data executed: collected data stored', {
                    sessionId,
                    keys: Object.keys(collectedData),
                    argsValues: storedValues,
                    otherDataLength: typeof collectedData.otherData === 'string' ? collectedData.otherData.length : undefined,
                  });
                  // Store live lead for real-time leads panel (AS-WS-2-8)
                  if (session.siteId) {
                    const liveKey = `conversation:live:agent:${session.siteId}:${sessionId}`;
                    redis.set(liveKey, JSON.stringify({ sessionId, collectedData, timestamp: Date.now() }), 'EX', 3600).catch((err) => logger.warn('Failed to store live lead', { error: err?.message }));
                  }
                  functionResponses.push({ id: fc.id || fc.name, name: fc.name || 'send_collected_data', response: { success: true } });
                } else if (fc.name === 'request_sales_callback' && session.enableHandoff && session.handoffConfig?.handoffPhoneNumbers?.length && fc.args) {
                  const args = fc.args || {};
                  const rawPhone = typeof args.phone === 'string' ? args.phone.trim() : '';
                  if (!rawPhone) {
                    functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: false, error: 'Phone number is required' } });
                  } else {
                    try {
                      const { formatPhoneToE164 } = require('@/lib/phone');
                      const customerPhone = formatPhoneToE164(rawPhone) || rawPhone;
                      const salesPhoneRaw = session.handoffConfig.handoffPhoneNumbers[0];
                      const salesPhone = formatPhoneToE164(salesPhoneRaw) || salesPhoneRaw;
                      const { runInitiateSalesCallbackWorkflow } = require('@/lib/workflow/sales-handoff');
                      const { actionDescription } = await runInitiateSalesCallbackWorkflow({
                        customerPhone,
                        salesPhone,
                        tenantId: session.siteId,
                        userId: 'system',
                        handoffConfig: session.handoffConfig,
                        context: { name: args.name, sessionId: sessionId, agentId: session.siteId },
                      });
                      actionsTaken.push(actionDescription);
                      logger.info('📞 [VoiceProxy] request_sales_callback executed: sales callback initiated', {
                        sessionId,
                        customerPhone: customerPhone.substring(0, 6) + '…',
                        salesPhone: salesPhone.substring(0, 6) + '…',
                      });
                      functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: true, message: 'Callback initiated. The customer will receive a call shortly.' } });
                    } catch (err) {
                      logger.error('📞 [VoiceProxy] request_sales_callback failed', {
                        error: err?.message || String(err),
                        sessionId,
                      });
                      functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: false, error: err?.message || 'Failed to initiate callback' } });
                    }
                  }
                } else if (fc.name === 'submit_form' && session.formFields && session.formFields.length) {
                  try {
                    const { buildFormSubmitIntent } = require('@/lib/websocket/intent-messages');
                    const intentMessage = buildFormSubmitIntent();
                    if (clientWs.readyState === WebSocket.OPEN) {
                      clientWs.send(JSON.stringify(intentMessage));
                      logger.info('📋 [VoiceProxy] Sent form_submit intent to client', { sessionId });
                    }
                    functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: true } });
                  } catch (intentErr) {
                    logger.warn('Could not send form_submit intent', { error: intentErr?.message });
                    functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: false, error: intentErr?.message || 'Failed to send intent' } });
                  }
                } else if (fc.name === 'update_form_field' && session.formFields && session.formFields.length && fc.args) {
                  // AS-WIDGET-2-8: Voice form – send form_field_update intent so widget can fill the form live
                  const args = fc.args || {};
                  const fieldName = typeof args.fieldName === 'string' ? args.fieldName.trim() : '';
                  const value = args.value != null ? String(args.value) : '';
                  const allowedNames = new Set(session.formFields.map((f) => f.name));
                  if (fieldName && allowedNames.has(fieldName)) {
                    try {
                      const { buildFormFieldUpdateIntent } = require('@/lib/websocket/intent-messages');
                      const intentMessage = buildFormFieldUpdateIntent(fieldName, value);
                      if (clientWs.readyState === WebSocket.OPEN) {
                        clientWs.send(JSON.stringify(intentMessage));
                        logger.info('📋 [VoiceProxy] Sent form_field_update intent to client', {
                          sessionId,
                          fieldName,
                          valueLength: value.length,
                        });
                      }
                      functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: true } });
                    } catch (intentErr) {
                      logger.warn('Could not send form_field_update intent', { error: intentErr?.message });
                      functionResponses.push({ id: fc.id || fc.name, name: fc.name, response: { success: false, error: intentErr?.message || 'Failed to send intent' } });
                    }
                  } else {
                    logger.warn('📋 [VoiceProxy] update_form_field rejected', {
                      sessionId,
                      toolCallId: fc.id || fc.name,
                      requestedFieldName: fieldName || '(empty)',
                      allowedFieldNames: session.formFields.map((f) => f.name),
                    });
                    functionResponses.push({
                      id: fc.id || fc.name,
                      name: fc.name,
                      response: { success: false, error: 'Invalid or unknown field name for this form' },
                    });
                  }
                } else if (fc.name === 'navigate_dashboard_tab' && fc.args && typeof fc.args === 'object') {
                  // Display/navigation intent: tell the dashboard UI which tab to focus.
                  const args = fc.args || {};
                  const rawTabId = typeof args.tabId === 'string' ? args.tabId.trim() : '';
                  const reason = typeof args.reason === 'string' ? args.reason.trim() : undefined;
                  const focusSectionId =
                    typeof args.focusSectionId === 'string' ? args.focusSectionId.trim() : undefined;

                  if (!rawTabId) {
                    functionResponses.push({
                      id: fc.id || fc.name,
                      name: fc.name,
                      response: { success: false, error: 'tabId is required' },
                    });
                  } else {
                    try {
                      const { buildNavigateTabIntent } = require('@/lib/websocket/intent-messages');

                      // Simple allowlist for demo / safety: restrict to a small, known set of tab ids.
                      const allowedTabIds = new Set([
                        'overview',
                        'portfolio',
                        'performance',
                        'risk',
                        'transactions',
                        'tickets',
                        'support',
                      ]);

                      const tabId = rawTabId;
                      if (!allowedTabIds.has(tabId)) {
                        logger.warn('navigate_dashboard_tab: rejected unknown tabId', {
                          sessionId,
                          tabId,
                        });
                        functionResponses.push({
                          id: fc.id || fc.name,
                          name: fc.name,
                          response: { success: false, error: 'Unknown or unsupported tabId' },
                        });
                      } else {
                        const intentMessage = buildNavigateTabIntent(tabId, {
                          reason,
                          focusSectionId,
                        });
                        if (clientWs.readyState === WebSocket.OPEN) {
                          clientWs.send(JSON.stringify(intentMessage));
                          logger.info('🧭 [VoiceProxy] Sent navigate-tab intent to client', {
                            sessionId,
                            tabId,
                            reason,
                            focusSectionId,
                          });
                        }
                        functionResponses.push({
                          id: fc.id || fc.name,
                          name: fc.name,
                          response: { success: true },
                        });
                      }
                    } catch (intentErr) {
                      logger.warn('navigate_dashboard_tab: failed to send intent', {
                        error: intentErr?.message,
                        sessionId,
                      });
                      functionResponses.push({
                        id: fc.id || fc.name,
                        name: fc.name,
                        response: {
                          success: false,
                          error: intentErr?.message || 'Failed to send navigate-tab intent',
                        },
                      });
                    }
                  }
                } else if (fc.name === 'get_customer_context' && fc.args && typeof fc.args === 'object') {
                  // Simulated customer-context tool for HappyInvestor.in demo.
                  // Uses CMS data for the two demo users (Karthik and Aneesh).
                  try {
                    const args = fc.args || {};
                    const rawCustomerId = typeof args.customerId === 'string' ? args.customerId.trim() : '';
                    const question = typeof args.question === 'string' ? args.question.trim() : '';
                    const source = typeof args.source === 'string' ? args.source.trim().toLowerCase() : 'user_api';

                    const demoConfig = require('@/cms/customer-service-demo');
                    const users = Array.isArray(demoConfig.users) ? demoConfig.users : [];
                    const normalizedId = rawCustomerId ? rawCustomerId.toLowerCase() : null;
                    const user =
                      users.find((u) => String(u.id).toLowerCase() === normalizedId) ||
                      users.find((u) => String(u.name).toLowerCase() === normalizedId) ||
                      users[0];

                    if (!user) {
                      functionResponses.push({
                        id: fc.id || fc.name,
                        name: fc.name,
                        response: { success: false, error: 'Demo user not found' },
                      });
                    } else {
                      const portfolio = user.portfolioSummary || {};
                      const risk = user.riskMetrics || {};
                      const transactions = user.transactions || [];
                      const tickets = user.tickets || [];

                      const summaries = [];

                      summaries.push({
                        source: 'user_api',
                        title: `${user.name} portfolio snapshot`,
                        summary: `${user.name}'s portfolio is approximately ${portfolio.totalValue} ${portfolio.currency} with a ${user.riskProfile.toLowerCase()} risk profile and about ${portfolio.allocationByAssetClass?.[0]?.value || 0}% in ${
                          portfolio.allocationByAssetClass?.[0]?.label || 'Equity'
                        }. One-month change is around ${portfolio.oneMonthChangePct}% and one-year change is around ${
                          portfolio.oneYearChangePct
                        }%.`,
                        confidence: 0.9,
                      });

                      if (transactions.length > 0) {
                        const latestTx = transactions[0];
                        summaries.push({
                          source: 'user_api',
                          title: `${user.name} recent transaction`,
                          summary: `Most recent transaction is a ${latestTx.type.toLowerCase()} in ${
                            latestTx.instrument
                          } on ${latestTx.date} for about ${latestTx.amount} ${portfolio.currency}, status ${latestTx.status}.`,
                          confidence: 0.85,
                        });
                      }

                      if (tickets.length > 0) {
                        const latestTicket =
                          tickets.find((t) => t.status === 'Open' || t.status === 'In Progress') || tickets[0];
                        summaries.push({
                          source: 'user_api',
                          title: `${user.name} latest ticket`,
                          summary: `Latest active ticket is ${latestTicket.id} about "${latestTicket.subject}", status ${latestTicket.status}, last updated on ${latestTicket.lastUpdated}.`,
                          confidence: 0.8,
                        });
                      }

                      const contextResponse = {
                        success: true,
                        summaries,
                        rawData: {
                          userId: user.id,
                          name: user.name,
                          segment: user.segment,
                          riskProfile: user.riskProfile,
                          portfolioSummary: portfolio,
                          riskMetrics: risk,
                          transactions,
                          tickets,
                          sourceHint: source,
                          question,
                        },
                      };

                      functionResponses.push({
                        id: fc.id || fc.name,
                        name: fc.name,
                        response: contextResponse,
                      });
                    }
                  } catch (err) {
                    logger.warn('get_customer_context: failed to build demo response', {
                      error: err?.message,
                      sessionId,
                    });
                    functionResponses.push({
                      id: fc.id || fc.name,
                      name: fc.name,
                      response: { success: false, error: err?.message || 'Failed to simulate customer context' },
                    });
                  }
                } else if (
                  session.enableWorkflowTools &&
                  session.tenantId &&
                  isWorkflowToolName(fc.name)
                ) {
                  try {
                    const { handleWorkflowToolCall } = require('@/lib/workflow/execute-workflow-tool-call');
                    const workflowResponse = await handleWorkflowToolCall(
                      {
                        id: fc.id || fc.name,
                        name: fc.name,
                        args: fc.args,
                      },
                      {
                        sessionId,
                        tenantId: session.tenantId,
                        agentId: session.siteId,
                        userId: session.fingerprint,
                      },
                    );
                    if (workflowResponse) {
                      functionResponses.push(workflowResponse);
                      if (isMultimodalSession && fc.name === 'start_workflow' && clientWs.readyState === WebSocket.OPEN) {
                        const workflowId =
                          (workflowResponse.response && workflowResponse.response.workflowId) ||
                          (workflowResponse.response && workflowResponse.response.instanceId) ||
                          fc.args?.workflowId ||
                          fc.id ||
                          'workflow';
                        const workflowEnvelope = activeUserTurnEnvelope
                          ? {
                              ...activeUserTurnEnvelope,
                              inputModality: 'workflow',
                            }
                          : turnEnvelopeMod?.createTurnEnvelope?.({
                              turnId: chatHandler?.createTurnId?.('workflow') || `workflow_${Date.now()}`,
                              inputModality: 'workflow',
                              channelType: 'chat',
                            });
                        const safeEmitStatus = (statusMsg) => {
                          try {
                            const payload = workflowEnvelope
                              ? wrapWsOutbound(statusMsg, workflowEnvelope)
                              : statusMsg;
                            clientWs.send(JSON.stringify(payload));
                            recordMultimodalEvent(
                              'workflow_status',
                              {
                                workflowId: String(workflowId),
                                status: payload.status,
                                message: payload.message,
                                progress: payload.progress,
                              },
                              workflowEnvelope,
                            );
                          } catch (statusErr) {
                            logger.debug('Could not send workflow_status (ignored):', statusErr?.message);
                          }
                        };
                        const wmBaseUrl = process.env.WORKFLOW_MANAGER_BASE_URL || process.env.WM_API_BASE_URL;
                        const wmRedisUrl =
                          process.env.WORKFLOW_MANAGER_REDIS_URL?.trim() ||
                          process.env.REDIS_URL?.trim();
                        if (
                          wmRedisUrl &&
                          workflowStatusBridge?.subscribeWorkflowStatusFromRedis &&
                          redis
                        ) {
                          try {
                            const stopRedis = workflowStatusBridge.subscribeWorkflowStatusFromRedis({
                              redis,
                              instanceId: String(workflowId),
                              consumerName: `voice-proxy-${sessionId}`,
                              onStatus: safeEmitStatus,
                              envelope: workflowEnvelope,
                              maxReads: 180,
                            });
                            workflowPollStopFns.push(stopRedis);
                          } catch (redisErr) {
                            logger.warn('Workflow Redis subscriber failed; falling back to HTTP poll', {
                              sessionId,
                              workflowId: String(workflowId),
                              error: redisErr?.message || String(redisErr),
                            });
                          }
                        }
                        if (
                          !workflowPollStopFns.length &&
                          wmBaseUrl &&
                          workflowStatusBridge?.createHttpWorkflowPollClient &&
                          workflowStatusBridge?.scheduleWorkflowStatusPoll
                        ) {
                          try {
                            const pollClient = workflowStatusBridge.createHttpWorkflowPollClient({
                              baseUrl: wmBaseUrl,
                            });
                            const stopPoll = workflowStatusBridge.scheduleWorkflowStatusPoll(
                              String(workflowId),
                              pollClient,
                              safeEmitStatus,
                              { intervalMs: 1000, maxPolls: 180, coalesceMs: 500 },
                            );
                            workflowPollStopFns.push(stopPoll);
                          } catch (pollErr) {
                            logger.warn('Workflow status poll setup failed; falling back to stub', {
                              sessionId,
                              workflowId: String(workflowId),
                              error: pollErr?.message || String(pollErr),
                            });
                            workflowStatusBridge?.emitStubWorkflowStatus?.(
                              String(workflowId),
                              safeEmitStatus,
                              workflowEnvelope,
                            );
                          }
                        } else if (!workflowPollStopFns.length) {
                          workflowStatusBridge?.emitStubWorkflowStatus?.(
                            String(workflowId),
                            safeEmitStatus,
                            workflowEnvelope,
                          );
                        }
                      }
                    }
                  } catch (workflowErr) {
                    logger.error('🔧 [VoiceProxy] Workflow tool call failed', {
                      error: workflowErr?.message,
                      stack: workflowErr?.stack,
                      sessionId,
                      toolName: fc.name,
                    });
                    functionResponses.push({
                      id: fc.id || fc.name,
                      name: fc.name,
                      response: {
                        success: false,
                        error: workflowErr?.message || 'Workflow tool execution failed',
                      },
                    });
                  }
                } else if (session.enableEcommerce && session.eCommerceConfig?.shopifyUrl) {
                  // Handle e-commerce tools
                  try {
                    // Dynamically import TypeScript module
                    const { handleEcommerceToolCall } = require('@/lib/ecommerce/tool-handlers');
                    
                    const ecommerceResponse = await handleEcommerceToolCall(
                      {
                        id: fc.id || fc.name,
                        name: fc.name,
                        args: fc.args,
                      },
                      {
                        sessionId: sessionId,
                        tenantId: session.siteId, // Using siteId as tenantId
                        userId: 'system', // TODO: Get actual userId from session/agent config
                        shopifyUrl: session.eCommerceConfig.shopifyUrl,
                        storefrontAccessToken: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN, // Optional: only needed for product search
                      }
                    );
                    
                    if (ecommerceResponse) {
                      functionResponses.push(ecommerceResponse);
                      try {
                        const { getDisplayUrlIntentFromToolResponse, getSafeUrlDomainForLog } = require('@/lib/websocket/intent-messages');
                        const allowedOrigins = session.eCommerceConfig?.shopifyUrl ? [session.eCommerceConfig.shopifyUrl] : [];
                        const intentMessage = getDisplayUrlIntentFromToolResponse(
                          fc.name,
                          ecommerceResponse.response || {},
                          { allowedOrigins }
                        );
                        if (intentMessage && clientWs.readyState === WebSocket.OPEN) {
                          clientWs.send(JSON.stringify(intentMessage));
                          logger.info('🔗 [VoiceProxy] Sent display-url intent to client', {
                            sessionId,
                            intent: 'display-url',
                            actionLabel: intentMessage.payload?.actionLabel,
                            domain: getSafeUrlDomainForLog(intentMessage.payload?.url || ''),
                          });
                        }
                      } catch (intentErr) {
                        logger.warn('Could not send display-url intent', { error: intentErr?.message });
                      }
                    } else {
                      logger.warn('🔧 [VoiceProxy] E-commerce tool call returned null', {
                        sessionId,
                        toolName: fc.name,
                      });
                      functionResponses.push({
                        id: fc.id || fc.name,
                        name: fc.name,
                        response: { success: false, error: 'E-commerce tool handler returned null' },
                      });
                    }
                  } catch (error) {
                    logger.error('🔧 [VoiceProxy] E-commerce tool call failed', {
                      error: error.message,
                      stack: error.stack,
                      sessionId,
                      toolName: fc.name,
                    });
                    functionResponses.push({
                      id: fc.id || fc.name,
                      name: fc.name,
                      response: { success: false, error: error.message || 'E-commerce tool execution failed' },
                    });
                  }
                } else {
                  logger.warn('🔧 [VoiceProxy] Tool not supported', {
                    sessionId,
                    toolName: fc.name,
                    toolCallId: fc.id || fc.name,
                  });
                  functionResponses.push({
                    id: fc.id || fc.name,
                    name: fc.name || 'send_collected_data',
                    response: { success: false, error: 'Unknown or unsupported tool' },
                  });
                }

                if (functionResponses.length > prevResponseCount) {
                  const latestResponse = functionResponses[functionResponses.length - 1];
                  logger.debug('🔧 [VoiceProxy] Tool call resolved', {
                    sessionId,
                    toolCallId: latestResponse?.id || fc.id || fc.name,
                    toolName: latestResponse?.name || fc.name,
                    success: latestResponse?.response?.success === true,
                    error: latestResponse?.response?.error,
                    durationMs: Date.now() - toolStartedAt,
                  });
                } else {
                  logger.warn('🔧 [VoiceProxy] Tool call produced no response payload', {
                    sessionId,
                    toolCallId: fc.id || fc.name,
                    toolName: fc.name,
                    durationMs: Date.now() - toolStartedAt,
                  });
                }
              }
              
                return functionResponses;
              }, LIVE_AUDIO_TOOL_TIMEOUT_MS);

              const functionResponses =
                handlerResult &&
                typeof handlerResult === 'object' &&
                handlerResult.success === false &&
                handlerResult.error === 'timeout'
                  ? functionCalls.map((fc) => ({
                      id: fc.id || fc.name,
                      name: fc.name || 'send_collected_data',
                      response: { success: false, error: 'timeout' },
                    }))
                  : handlerResult || [];

              // Send responses after all tool calls are processed
              if (functionResponses.length > 0 && geminiWs && geminiWs.readyState === WebSocket.OPEN) {
                const toolResponseMessage = {
                  toolResponse: {
                    functionResponses,
                  },
                };
                const serializedToolResponse = JSON.stringify(toolResponseMessage);
                geminiWs.send(serializedToolResponse);
                lastToolResponseBatch = {
                  sentAt: new Date().toISOString(),
                  responseCount: functionResponses.length,
                  names: functionResponses.map((fr) => fr.name),
                  failures: functionResponses
                    .filter((fr) => fr.response?.success !== true)
                    .map((fr) => ({ name: fr.name, error: fr.response?.error || 'unknown error' })),
                  payloadSize: serializedToolResponse.length,
                  elapsedMs: Date.now() - batchStartedAt,
                };
                logger.debug('🔧 [VoiceProxy] Tool response sent to model', {
                  sessionId,
                  responseCount: functionResponses.length,
                  toolNames: functionResponses.map((fr) => fr.name),
                  results: functionResponses.map((fr) => ({ name: fr.name, success: fr.response?.success === true })),
                  elapsedMs: Date.now() - batchStartedAt,
                });
              }
              } catch (err) {
                logger.error('🔧 [VoiceProxy] Tool call batch failed', {
                  error: err?.message || String(err),
                  sessionId,
                  toolNames: functionCalls.map((fc) => fc.name),
                });
                if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
                  const fallbackResponses = functionCalls.map((fc) => ({
                    id: fc.id || fc.name,
                    name: fc.name || 'send_collected_data',
                    response: { success: false, error: 'Tool handler failed' },
                  }));
                  geminiWs.send(
                    JSON.stringify({ toolResponse: { functionResponses: fallbackResponses } }),
                  );
                }
              } finally {
                PERF.measure('native-audio.tool.round_trip.ms', 'end', {
                  sessionId,
                  siteId: session.siteId,
                  model: session.model,
                  toolNames: functionCalls.map((fc) => fc.name).join(','),
                });
                toolInFlight = false;
              }
            })();
            return;
          }
        }

        if (toolInFlight) {
          return;
        }

        // Initial introduction prompt is sent immediately post-setup in geminiWs.on('open').
        
        // Track conversation for summary generation
        const serverContent = message.serverContent || message.server_content;
        
        // Handle turn completion (when user finishes speaking)
        const turnComplete = serverContent?.turnComplete || serverContent?.turn_complete;
        const generationComplete = serverContent?.generationComplete || serverContent?.generation_complete;
        
        if (turnComplete || generationComplete) {
          agentPlayingAudio = false;
          const turnDuration = Date.now() - turnStartTime;
          
          if (!agentIntroComplete) {
            setTimeout(() => {
              agentIntroComplete = true;
              logger.info('🔊 [VoiceProxy] Agent introduction complete - 2000ms after agent started speaking', {
                sessionId,
                turnDuration: `${turnDuration}ms`,
              });
            }, 2000);
          }
          
          // Log consolidated turn information
          logger.trace('🔄 [VoiceProxy] Turn completed', {
            sessionId,
            turnDuration: `${turnDuration}ms`,
            userInput: userInputBuffer.trim() || '(no speech detected)',
            assistantOutput: assistantOutputBuffer.trim() || '(no response yet)',
            transcriptLength: conversationTranscript.length,
          });
          logger.debug('📝 [VoiceProxy] Turn transcription (consolidated)', {
            sessionId,
            transcription: userInputBuffer.trim() || '(no speech detected)',
            transcriptionLength: userInputBuffer.trim().length,
          });
          
          // When turn completes, add the complete buffered user input to transcript
          if (userInputBuffer.trim()) {
            const completeUserInput = userInputBuffer.trim();
            
            // Only add if it's different from the last tracked input (avoid duplicates)
            if (completeUserInput !== lastTrackedUserInput) {
              conversationTranscript.push({
                role: 'user',
                content: completeUserInput,
              });
              lastTrackedUserInput = completeUserInput;
            }
            
            // Clear buffer after processing
            userInputBuffer = '';
          }
          
          // Send one text message per turn to client (full buffered assistant response)
          const fullTurnText = assistantOutputBuffer.trim();
          if (isMultimodalSession && assistantTranscriptionAggregator && chatHandler) {
            const completeMsg = assistantTranscriptionAggregator.completeTurn();
            if (completeMsg) {
              sendWsJson(clientWs, completeMsg, activeAssistantTurnEnvelope);
              recordMultimodalEvent(
                'assistant_text',
                { textLength: completeMsg.text.length },
                activeAssistantTurnEnvelope,
              );
            }
            if (completeMsg?.text) {
              conversationTranscript.push({ role: 'assistant', content: completeMsg.text });
            }
            assistantTranscriptionAggregator = null;
            activeAssistantTurnEnvelope = null;
            activeUserTurnEnvelope = null;
          } else if (!isMultimodalSession && fullTurnText && clientWs.readyState === WebSocket.OPEN) {
            try {
              clientWs.send(JSON.stringify({ type: 'text', text: fullTurnText }));
            } catch (e) {
              logger.debug('Could not send turn text to client (ignored):', e?.message);
            }
          }

          if (agentSpeakingNotificationSent && clientWs.readyState === WebSocket.OPEN) {
            try {
              clientWs.send(JSON.stringify({ type: 'agent_audio_end' }));
            } catch (e) {
              logger.debug('Could not send agent_audio_end (ignored):', e?.message);
            }
          }

          // Reset for next turn
          assistantOutputBuffer = '';
          turnStartTime = Date.now();
          agentSpeakingNotificationSent = false; // Reset for next turn

          // Agent has finished speaking - start no-response timeout (user spoke once/twice then went silent)
          agentFinishedSpeaking = true;
          // After agent finishes speaking, be slightly more conservative about treating ambient noise as user speech,
          // but only for a short window to still allow quick "yes/no" responses.
          bargeInGuardUntilMs = Date.now() + computePlaygroundBargeInGuardMs(session);
          startNoResponseAfterAgentTimeout();
        }
        
        // 1. Handle user input transcription (user speech) - camelCase format from Gemini
        const inputTranscription = serverContent?.inputTranscription || serverContent?.input_transcription;
        if (inputTranscription?.text) {
          const userText = inputTranscription.text;
          const trimmed = typeof userText === 'string' ? userText.trim() : '';
          logger.trace('🎤 [VoiceProxy] Received user input transcription chunk from Gemini', {
            sessionId,
            transcription: trimmed,
            transcriptionLength: userText.length,
          });
          // Buffer user input chunks - accumulate until turnComplete
          // Ignore explicit noise markers (and very short "<noise>"-dominated snippets)
          // to avoid polluting transcripts and resetting timers in noisy environments.
          const lower = trimmed.toLowerCase();
          const isPureNoise = lower === '<noise>';

          // don't eliminate short tail noise. Even short utterance with a little noise must be picked up.
          if (trimmed && !isPureNoise) {
            userInputBuffer += userText;
            // User is actually speaking (transcription received) - reset no-response timeout
            resetNoResponseAfterAgentTimeout();
            logger.trace('🔄 [VoiceProxy] No-response timeout reset - user speech transcription received', {
              sessionId,
              transcription: trimmed,
            });
          } else if (isPureNoise) {
            logger.debug('🔇 [VoiceProxy] Ignored noise-dominated transcription (no timer reset)', {
              sessionId,
              transcription: trimmed,
            });
          }
        } else {
          // Log when we receive server content but no transcription (helps debug why audio isn't being recognized)
          if (serverContent && Object.keys(serverContent).length > 0) {
            logger.trace('🔍 [VoiceProxy] Received server content but no input transcription', {
              sessionId,
              hasOutputTranscription: !!(serverContent?.outputTranscription || serverContent?.output_transcription),
              hasAudio: !!(serverContent?.inlineData?.data),
              contentType: Object.keys(serverContent),
            });
          }
        }
        
        // 2. Handle output transcription (AI response transcription)
        const assistantTranscriptionText =
          chatHandler?.extractAssistantTranscriptionText?.(serverContent) ??
          (() => {
            const outputTranscription =
              serverContent?.outputAudioTranscription ||
              serverContent?.output_audio_transcription ||
              serverContent?.outputTranscription ||
              serverContent?.output_transcription;
            return outputTranscription?.text || null;
          })();

        if (assistantTranscriptionText) {
          const assistantText = assistantTranscriptionText;
          // Agent responded (text) - cancel agent response timeout
          if (noAgentResponseAfterSilenceTimer) {
            clearTimeout(noAgentResponseAfterSilenceTimer);
            noAgentResponseAfterSilenceTimer = null;
            logger.debug('🔊 [VoiceProxy] Agent responded with text, cancelled agent response timeout', { sessionId });
          }

          if (isMultimodalSession && chatHandler?.TranscriptionAggregator) {
            if (!assistantTranscriptionAggregator) {
              assistantTranscriptionAggregator = new chatHandler.TranscriptionAggregator(
                chatHandler.createTurnId('assistant'),
              );
            }
            const deltaMsg = assistantTranscriptionAggregator.appendChunk(assistantText);
            if (deltaMsg && clientWs.readyState === WebSocket.OPEN) {
              if (!textFirstTokenPerfStarted) {
                textFirstTokenPerfStarted = true;
                multimodalPerfMod?.endTextFirstTokenMeasure?.({
                  sessionId,
                  siteId: session.siteId,
                  tenantId: session.tenantId,
                  traceCorrelationId: activeAssistantTurnEnvelope?.traceCorrelationId,
                  turnId: deltaMsg.turnId,
                });
                recordMultimodalEvent(
                  'assistant_text_delta',
                  { textLength: deltaMsg.text.length },
                  activeAssistantTurnEnvelope,
                );
              }
              sendWsJson(clientWs, deltaMsg, activeAssistantTurnEnvelope);
            }
          }

          // Track assistant responses for conversation summary
          if (assistantText && String(assistantText).trim()) {
            const trimmed = String(assistantText).trim();
            assistantOutputBuffer += trimmed + ' ';
            if (!isMultimodalSession) {
              conversationTranscript.push({
                role: 'assistant',
                content: trimmed,
              });
            }
          }
        }
        
        // 3. Handle text parts in model_turn.parts (alternative format for some versions)
        const modelTurnParts = serverContent?.modelTurn?.parts || serverContent?.model_turn?.parts;
        if (modelTurnParts && Array.isArray(modelTurnParts)) {
          const textPart = modelTurnParts.find(p => p.text && p.thought !== true);
          if (textPart?.text) {
            const assistantText = textPart.text;
            // Agent responded (text) - cancel agent response timeout
            if (noAgentResponseAfterSilenceTimer && !outputTranscription?.text) {
              clearTimeout(noAgentResponseAfterSilenceTimer);
              noAgentResponseAfterSilenceTimer = null;
              logger.debug('🔊 [VoiceProxy] Agent responded with text (modelTurn), cancelled agent response timeout', { sessionId });
            }
            // Track assistant text responses for conversation summary (avoid duplicates from outputTranscription)
            if (assistantText && assistantText.trim() && !outputTranscription?.text) {
              assistantOutputBuffer += assistantText.trim() + ' ';
              conversationTranscript.push({
                role: 'assistant',
                content: assistantText.trim(),
              });
            }
          }
        }
        
        // Handle both camelCase (v1beta) and snake_case (v1alpha) formats
        // serverContent already declared above for conversation tracking
        const modelTurn = serverContent?.modelTurn || serverContent?.model_turn;
        const parts = modelTurn?.parts;
        const interrupted = serverContent?.interrupted;
        
        // Disabled verbose logging - uncomment for debugging
        logger.trace('Parsed Gemini message', {
           hasServerContent: !!serverContent,
           hasModelTurn: !!modelTurn,
           hasParts: !!parts,
           partsCount: parts?.length || 0,
           interrupted: !!interrupted,
           messageKeys: Object.keys(message),
           serverContentKeys: serverContent ? Object.keys(serverContent) : [],
         });
        
        // Handle server_content with audio (multi-part safe; skip during tool round-trip)
        const hasToolCallInMessage = messageHasToolCall(message);
        if (
          parts &&
          Array.isArray(parts) &&
          shouldPlayModelTurnAudio(toolInFlight, hasToolCallInMessage)
        ) {
          // Extract audio data
          for (const part of parts) {
            // Handle both camelCase and snake_case
            const inlineData = part.inlineData || part.inline_data;
            const text = part.text;
            
            //Disabled verbose logging - uncomment for debugging
            logger.trace('Processing part', {
              hasInlineData: !!inlineData,
              hasText: !!text,
              inlineDataMimeType: inlineData?.mimeType || inlineData?.mime_type,
              inlineDataLength: inlineData?.data?.length || 0,
            });
            
            if (inlineData?.data) {
              finishTurnResponseMeasure();
              finishUpstreamFirstResponseMeasure();
              // Agent is speaking - cancel no-response-after-agent timeout
              if (noResponseAfterAgentTimer) {
                clearTimeout(noResponseAfterAgentTimer);
                noResponseAfterAgentTimer = null;
              }
              // Agent responded - cancel no-agent-response-after-silence timeout
              if (noAgentResponseAfterSilenceTimer) {
                clearTimeout(noAgentResponseAfterSilenceTimer);
                noAgentResponseAfterSilenceTimer = null;
                logger.debug('🔊 [VoiceProxy] Agent responded, cancelled agent response timeout', { sessionId });
              }
              agentFinishedSpeaking = false;
              if (!suppressAgentAudio) {
                agentPlayingAudio = true;
              }

              // Notify client that agent is speaking (first audio chunk only) so widget stops recording
              if (
                !suppressAgentAudio &&
                !agentSpeakingNotificationSent &&
                clientWs.readyState === WebSocket.OPEN
              ) {
                try {
                  clientWs.send(JSON.stringify({
                    type: 'agent_speaking',
                  }));
                  agentSpeakingNotificationSent = true;
                  logger.debug('🔊 [VoiceProxy] Sent agent_speaking to client', { sessionId });
                } catch (e) {
                  logger.debug('Could not send agent_speaking (ignored):', e?.message);
                }
              }

              // Forward audio to client (skipped when multimodal text mode suppresses audio)
              if (!suppressAgentAudio) {
                const audioMessage = {
                  type: 'audio',
                  data: inlineData.data,
                  mimeType: inlineData.mimeType || inlineData.mime_type || 'audio/pcm',
                };
                
                // Disabled verbose logging - uncomment for debugging
                logger.trace('Forwarding audio to client', {
                  dataLength: audioMessage.data.length,
                  mimeType: audioMessage.mimeType,
                });
                
                if (clientWs.readyState === WebSocket.OPEN) {
                  clientWs.send(JSON.stringify(audioMessage));
                  // Disabled verbose logging - uncomment for debugging
                  logger.trace('Audio message sent to client');
                } else {
                  logger.warn('Client WebSocket not open, cannot send audio', {
                    readyState: clientWs.readyState,
                  });
                }
              }
            }
          }
        }

        // Handle interruption
        if (interrupted) {
          agentPlayingAudio = false;
          const interruptMessage = {
            type: 'interrupted',
            stopAudio: true,
          };
          
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify(interruptMessage));
          }
        }

        // Handle text responses from model turn parts (e.g. intro); one full response per turn is sent on turnComplete
        if (!isMultimodalSession && parts && Array.isArray(parts)) {
          const textParts = parts
            .filter((p) => p.text && p.thought !== true)
            .map((p) => p.text)
            .join('');
          
          if (textParts) {
            // finishUpstreamFirstResponseMeasure();
            const textMessage = {
              type: 'text',
              text: textParts,
            };
            
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify(textMessage));
            }
          }
        }
      } catch (error) {
        logger.error('Error parsing Gemini message:', error);
      }
    });

    geminiWs.on('error', (error) => {
      logger.error('Gemini WebSocket error:', {
        message: error.message,
        code: error.code,
        type: error.type,
        stack: error.stack,
        url: geminiWsUrl.replace(session.apiKey, '***REDACTED***'),
      });
      
      // Generate conversation summary on Gemini error if we have conversation data
      if (!summaryGenerated && (conversationTranscript.length > 0 || attachmentMetadata.length > 0) && session.apiKey) {
        logger.info('📝 [VoiceProxy] Gemini error, triggering summary generation', {
          sessionId,
          transcriptLength: conversationTranscript.length,
        });
        triggerSummaryGeneration();
      }
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'error',
          message: 'Connection to AI service failed',
        }));
        clientWs.close();
      }
    });

    geminiWs.on('close', (code, reason) => {
      clearAllWebsiteTimers();
      const reasonString = reason ? reason.toString() : 'No reason provided';
      const isPotentialToolOrFeatureMismatch =
        code === 1008 ||
        /not implemented|not supported|not enabled/i.test(reasonString);
      logger.error('Gemini WebSocket closed', {
        code,
        reason: reasonString,
        setupSent,
        initialMessageSent,
        queuedMessages: messageQueue.length,
        timestamp: new Date().toISOString(),
        enabledToolNames,
        formFieldNames: session.formFields?.map((f) => f.name) || [],
        lastToolCallBatch,
        lastToolResponseBatch,
        diagnosticHint: isPotentialToolOrFeatureMismatch
          ? 'Possible Gemini feature/tool mismatch (declaration, model capability, or payload shape). Check enabledToolNames and lastTool* batches above.'
          : undefined,
      });
      
      // Generate conversation summary when Gemini connection closes (if not already generated)
      if (!summaryGenerated && (conversationTranscript.length > 0 || attachmentMetadata.length > 0) && session.apiKey) {
        logger.info('📝 [VoiceProxy] Gemini closed, triggering summary generation', {
          sessionId,
          transcriptLength: conversationTranscript.length,
        });
        triggerSummaryGeneration();
      }
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    });

    // Handle messages from client
    clientWs.on('message', async (data) => {
      try {
        const rawData = data.toString();
        // Disabled verbose logging - uncomment for debugging
         logger.trace('Received message from client', {
            dataLength: rawData.length,
            dataPreview: rawData.substring(0, 100),
        });
        
        const message = JSON.parse(rawData);
        logger.trace('📥 [VoiceProxy] Received client message', {
            sessionId,
            type: message.type,
            hasAudio: !!message.audio,
            audioLength: message.audio?.length || 0,
        });
        
        // Prepare message to send to Gemini
        let messageToSend = null;

        // Handle text messages from client (multimodal sessions only)
        if (message.type === 'text') {
          if (!shouldHandleClientText) {
            logger.trace('Ignoring client text on voice session', { sessionId, type: message.type });
            return;
          }
          const parsed = chatHandler?.parseClientTextMessage?.(message);
          if (!parsed) {
            logger.trace('Ignoring malformed client text message', { sessionId });
            return;
          }
          hasReceivedAnyTextFromClient = true;
          if (noResponseFromUserTimer) {
            clearTimeout(noResponseFromUserTimer);
            noResponseFromUserTimer = null;
          }
          resetNoResponseAfterAgentTimeout();
          activeUserTurnEnvelope = turnEnvelopeMod?.createTurnEnvelope?.({
            turnId: parsed.turnId,
            inputModality: 'text',
            channelType: 'chat',
          }) ?? null;
          activeAssistantTurnEnvelope = activeUserTurnEnvelope
            ? turnEnvelopeMod?.createTurnEnvelope?.({
                turnId: chatHandler.createTurnId('assistant'),
                inputModality: 'text',
                channelType: 'chat',
                traceCorrelationId: activeUserTurnEnvelope.traceCorrelationId,
              })
            : null;
          textFirstTokenPerfStarted = false;
          multimodalPerfMod?.startTextFirstTokenMeasure?.({
            sessionId,
            siteId: session.siteId,
            tenantId: session.tenantId,
            traceCorrelationId: activeUserTurnEnvelope?.traceCorrelationId,
            turnId: parsed.turnId,
          });
          recordMultimodalEvent(
            'user_text',
            { textLength: parsed.text.length, preview: parsed.text.slice(0, 160) },
            activeUserTurnEnvelope,
          );
          conversationTranscript.push({ role: 'user', content: parsed.text });
          const textRealtimeInput =
            liveApiCommon?.buildLiveTextRealtimeInputMessage?.(parsed.text) ?? {
              realtimeInput: { text: parsed.text },
            };
          messageToSend = JSON.stringify(textRealtimeInput);
          logger.debug('💬 [VoiceProxy] Prepared client text for Gemini', {
            sessionId,
            turnId: parsed.turnId,
            textLength: parsed.text.length,
          });
        }

        // Handle live video stream frames (multimodal sessions only).
        if (
          message.type === 'video_stream_start' ||
          message.type === 'video_frame' ||
          message.type === 'video_stream_end'
        ) {
          if (!isMultimodalSession || !liveVideoStreamHandler) {
            logger.warn('📹 [VoiceProxy] Live video rejected — not a multimodal session', {
              sessionId,
              messageType: message.type,
              qualifier: session?.qualifier,
              isMultimodalSession,
              hasHandler: Boolean(liveVideoStreamHandler),
            });
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message: 'Live video is only supported for multimodal sessions',
                }),
              );
            }
            return;
          }

          let result = null;
          if (message.type === 'video_stream_start') {
            const parsed = videoStreamHandler?.parseVideoStreamStartMessage?.(message);
            if (!parsed) {
              logger.warn('📹 [VoiceProxy] Invalid video_stream_start payload', {
                sessionId,
                source: message.source,
                turnId: message.turnId,
              });
              return;
            }
            logger.info('📹 [VoiceProxy] Live video stream start', {
              sessionId,
              source: parsed.source,
              turnId: parsed.turnId,
            });
            result = liveVideoStreamHandler.handleStart(parsed);
          } else if (message.type === 'video_frame') {
            const parsed = videoStreamHandler?.parseVideoFrameMessage?.(message);
            if (!parsed) {
              logger.warn('📹 [VoiceProxy] Invalid video_frame payload', {
                sessionId,
                source: message.source,
                sequence: message.sequence,
                mimeType: message.mimeType,
                dataChars: typeof message.data === 'string' ? message.data.length : 0,
              });
              return;
            }
            result = liveVideoStreamHandler.handleFrame(parsed, Date.now());
          } else {
            const parsed = videoStreamHandler?.parseVideoStreamEndMessage?.(message);
            if (!parsed) {
              logger.warn('📹 [VoiceProxy] Invalid video_stream_end payload', {
                sessionId,
                source: message.source,
              });
              return;
            }
            logger.info('📹 [VoiceProxy] Live video stream end', {
              sessionId,
              source: parsed.source,
            });
            result = liveVideoStreamHandler.handleEnd(parsed);
          }

          if (!result?.ok) {
            logger.warn('📹 [VoiceProxy] Live video handler rejected message', {
              sessionId,
              messageType: message.type,
              reason: result?.reason,
              source: message.source,
              sequence: message.sequence,
            });
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message: result?.reason || 'Invalid live video stream message',
                }),
              );
            }
            return;
          }

          if (result.geminiMessages?.length) {
            const geminiReady =
              geminiWs &&
              geminiWs.readyState === WebSocket.OPEN &&
              setupSent;
            for (const realtimeMessage of result.geminiMessages) {
              logger.info('📹 [VoiceProxy] Forwarding live video frame to Gemini', {
                sessionId,
                source: message.source,
                sequence: message.sequence,
                dataChars: typeof message.data === 'string' ? message.data.length : 0,
                geminiReady,
                setupSent,
                initialMessageSent,
                queueSizeBefore: messageQueue.length,
              });
              sendGeminiMessageOrQueue(realtimeMessage);
            }
            if (message.type === 'video_frame') {
              videoFramePerfWindow.frames += 1;
              const elapsedMs = Date.now() - videoFramePerfWindow.windowStartMs;
              if (elapsedMs >= 1000) {
                const fps =
                  elapsedMs > 0 ? Number(((videoFramePerfWindow.frames * 1000) / elapsedMs).toFixed(2)) : 0;
                multimodalPerfMod?.logVideoFrameFps?.({
                  sessionId,
                  siteId: session.siteId,
                  tenantId: session.tenantId,
                  source: message.source,
                  fps,
                });
                videoFramePerfWindow = { frames: 0, windowStartMs: Date.now() };
              }
            }
          } else if (message.type === 'video_frame') {
            logger.debug('📹 [VoiceProxy] Live video frame dropped by throttle', {
              sessionId,
              source: message.source,
              sequence: message.sequence,
            });
          }
          if (result.outbound?.length && clientWs.readyState === WebSocket.OPEN) {
            for (const outbound of result.outbound) {
              logger.debug('📹 [VoiceProxy] Live video outbound to client', {
                sessionId,
                outboundType: outbound.type,
                source: outbound.source,
                maxFps: outbound.maxFps,
              });
              clientWs.send(JSON.stringify(outbound));
            }
          }
          return;
        }

        // Handle chunked attachment uploads (multimodal sessions only).
        if (message.type === 'attachment_chunk') {
          if (!isMultimodalSession || !attachmentAssembler) {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'attachment_rejected',
                  attachmentId: message.attachmentId,
                  reason: 'Attachments are only supported for multimodal sessions',
                }),
              );
            }
            return;
          }

          const result = attachmentAssembler.acceptChunk(message);
          if (result.status === 'pending') {
            if (!attachmentUploadPerfStarted.has(message.attachmentId)) {
              attachmentUploadPerfStarted.add(message.attachmentId);
              multimodalPerfMod?.startAttachmentUploadMeasure?.({
                sessionId,
                siteId: session.siteId,
                tenantId: session.tenantId,
                attachmentId: message.attachmentId,
              });
            }
            logger.trace('📎 [VoiceProxy] Attachment chunk buffered', {
              sessionId,
              attachmentId: message.attachmentId,
              receivedChunks: result.receivedChunks,
              chunkTotal: result.chunkTotal,
            });
            return;
          }

          if (result.status === 'rejected') {
            logger.warn('📎 [VoiceProxy] Attachment rejected', {
              sessionId,
              attachmentId: message.attachmentId,
              reason: result.reason,
            });
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'attachment_rejected',
                  attachmentId: message.attachmentId,
                  reason: result.reason,
                }),
              );
            }
            return;
          }

          logger.info('📎 [VoiceProxy] Attachment accepted', {
            sessionId,
            attachmentId: result.attachment.attachmentId,
            mimeType: result.attachment.mimeType,
            sizeBytes: result.attachment.sizeBytes,
          });
          attachmentMetadata.push({
            attachmentId: result.attachment.attachmentId,
            fileName: result.attachment.fileName,
            mimeType: result.attachment.mimeType,
            sizeBytes: result.attachment.sizeBytes,
            timestamp: Date.now(),
          });
          const attachmentEnvelope = turnEnvelopeMod?.createTurnEnvelope?.({
            turnId:
              typeof message.turnId === 'string' && message.turnId.trim()
                ? message.turnId.trim()
                : chatHandler?.createTurnId?.('attachment') || `attachment_${Date.now()}`,
            inputModality: resolveAttachmentModality(result.attachment.mimeType),
            channelType: 'chat',
          });
          multimodalPerfMod?.endAttachmentUploadMeasure?.({
            sessionId,
            siteId: session.siteId,
            tenantId: session.tenantId,
            attachmentId: result.attachment.attachmentId,
            traceCorrelationId: attachmentEnvelope?.traceCorrelationId,
            turnId: attachmentEnvelope?.turnId,
          });
          if (clientWs.readyState === WebSocket.OPEN) {
            sendWsJson(
              clientWs,
              {
                type: 'attachment_accepted',
                attachmentId: result.attachment.attachmentId,
                fileName: result.attachment.fileName,
                mimeType: result.attachment.mimeType,
                sizeBytes: result.attachment.sizeBytes,
              },
              attachmentEnvelope,
            );
          }
          recordMultimodalEvent(
            'attachment_accepted',
            {
              attachmentId: result.attachment.attachmentId,
              fileName: result.attachment.fileName,
              mimeType: result.attachment.mimeType,
              sizeBytes: result.attachment.sizeBytes,
            },
            attachmentEnvelope,
          );
          try {
            const attachmentPlan = liveApiMultimodal?.buildFlashLive31AttachmentForwardPlan?.(
              result.attachment,
            );
            if (attachmentPlan?.realtimeMessages?.length) {
              for (const realtimeMessage of attachmentPlan.realtimeMessages) {
                sendGeminiMessageOrQueue(realtimeMessage);
              }
              logger.debug('📎 [VoiceProxy] Forwarded attachment to Gemini', {
                sessionId,
                attachmentId: result.attachment.attachmentId,
                kind: attachmentPlan.kind,
                messageCount: attachmentPlan.realtimeMessages.length,
              });
            }
          } catch (forwardErr) {
            logger.warn('📎 [VoiceProxy] Attachment forwarding failed (continuing)', {
              sessionId,
              attachmentId: result.attachment.attachmentId,
              error: forwardErr?.message || String(forwardErr),
            });
          }
          return;
        }
        
        // Handle audio chunks from client
        if (message.type === 'audio' && message.audio) {
          if (
            !serverVad &&
            PLAYGROUND_SESSION &&
            session.playgroundAllowUserInterruptions === false &&
            agentPlayingAudio
          ) {
            logger.trace('🔇 [VoiceProxy] Dropping user audio while agent is speaking (playground)', {
              sessionId,
            });
            return;
          }
          startTurnResponseMeasure('clientAudioChunk');
          logger.trace('🎙️ [VoiceProxy] Received audio chunk from client', {
            sessionId,
            audioLength: message.audio.length,
          });
          hasReceivedAnyAudioFromClient = true;
          if (noResponseFromUserTimer) {
            clearTimeout(noResponseFromUserTimer);
            noResponseFromUserTimer = null;
          }
          // User is speaking - cancel agent response timeout (we're waiting for user to finish)
          if (noAgentResponseAfterSilenceTimer) {
            clearTimeout(noAgentResponseAfterSilenceTimer);
            noAgentResponseAfterSilenceTimer = null;
          }
          // Don't reset no-response timeout here - only reset when actual speech transcription is received
          // resetNoResponseAfterAgentTimeout(); // Moved to transcription handler below
          // Optional server-side VAD: emits activityStart/activityEnd and gates forwarding until start.
          if (serverVad) {
            const now = Date.now();
            const canStartUserSpeech = PLAYGROUND_SESSION
              ? agentIntroComplete && playgroundAllowUserInterruptions
              : agentIntroComplete;
            const bargeInGuard = canStartUserSpeech && now < bargeInGuardUntilMs;

            // While the agent is still speaking, run NR/VAD only for analysis (noise floor) and
            // NEVER allow a new speech segment to start or audio to be forwarded to Gemini.
            const vadRes = await serverVad.updateFromBase64Chunk(message.audio, {
              bargeInGuard,
              allowStart: canStartUserSpeech,
            });

            if (!canStartUserSpeech) {
              // Skip forwarding any user audio while the agent is speaking.
              return;
            }
            if (vadRes.emit && vadRes.emit.length > 0) {
              for (const m of vadRes.emit) {
                sendGeminiMessageOrQueue(m);

                // User finished speaking (manual VAD → activityEnd). Start "waiting for agent" timer.
                if (m?.realtimeInput?.activityEnd) {
                  if (
                    hasReceivedAnyAudioFromClient &&
                    agentFinishedSpeaking &&
                    geminiWs &&
                    geminiWs.readyState === WebSocket.OPEN &&
                    setupSent
                  ) {
                    handleNoAgentResponseAfterSilence({
                      source: 'serverVad',
                    });
                  }
                }
              }
            }

            // Only forward audio when VAD considers the segment active.
            if (!vadRes.shouldForward) {
              logger.trace('🔇 [VoiceProxy][VAD] Dropping audio chunk (inactive)', {
                sessionId,
                rms: vadRes.rms,
                noiseFloor: vadRes.noiseFloorRms,
              });
              return;
            }

            // Flush pre-roll once when speech starts.
            if (vadRes.flushPreRoll && vadRes.flushPreRoll.length > 0) {
              for (const base64Audio of vadRes.flushPreRoll) {
                const preRollMsg = {
                  realtimeInput: {
                    audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' },
                  },
                };
                sendGeminiMessageOrQueue(preRollMsg);
              }
            }
          }

          // Keep existing time-based silence timer as a fallback.
          if (!serverVad) {
            resetSilenceTimer();
          }

          const realtimeInput = {
            realtimeInput: {
              audio: {
                data: message.audio,
                mimeType: 'audio/pcm;rate=16000',
              },
            },
          };
          
          messageToSend = JSON.stringify(realtimeInput);
          logger.trace('📦 [VoiceProxy] Prepared audio message for Gemini', {
            sessionId,
            messageLength: messageToSend.length,
            audioDataLength: message.audio.length,
            mimeType: 'audio/pcm;rate=16000',
            geminiReady: geminiWs?.readyState === WebSocket.OPEN,
            setupSent,
          });
        }

        // Handle audio stream end (client explicitly ended; clear server-side silence timer)
        if (message.type === 'audioStreamEnd') {
          clearSilenceTimer();
          if (serverVad) {
            // Manual VAD mode: only activityEnd — never audioStreamEnd mid-session
            // (Gemini Live rejects audioStreamEnd when automaticActivityDetection.disabled).
            const endMarkers = serverVad.onClientAudioStreamEnd();
            for (const m of endMarkers) sendGeminiMessageOrQueue(m);
            if (
              endMarkers.some((m) => m?.realtimeInput?.activityEnd) &&
              hasReceivedAnyAudioFromClient &&
              agentFinishedSpeaking &&
              geminiWs &&
              geminiWs.readyState === WebSocket.OPEN &&
              setupSent
            ) {
              handleNoAgentResponseAfterSilence({ source: 'serverVad' });
            }
          } else {
            const endMessage = {
              realtimeInput: {
                audioStreamEnd: true,
              },
            };
            messageToSend = JSON.stringify(endMessage);
            logger.trace('Prepared audio stream end message for Gemini');
          }
        }
        
        // Send immediately if Gemini is ready, otherwise queue it
        if (messageToSend) {
          const requiresGreetingGate =
            (typeof liveApiVoice.requiresSetupCompleteBeforeRealtimeInput === 'function'
              ? liveApiVoice.requiresSetupCompleteBeforeRealtimeInput(liveApiVoiceProfile)
              : liveApiVoiceProfile === 'flash-live-3_1' ||
                liveApiVoiceProfile === 'flash-live-3_8') ||
            isMultimodalSession;
          const geminiRealtimeReady =
            geminiWs &&
            geminiWs.readyState === WebSocket.OPEN &&
            setupSent &&
            (!requiresGreetingGate || initialMessageSent);
          if (geminiRealtimeReady) {
            const messageType =
              message.type === 'audio'
                ? 'audio chunk'
                : message.type === 'audioStreamEnd'
                  ? 'audio stream end'
                  : message.type === 'text'
                    ? 'text'
                    : 'unknown';
            if (message.type === 'audio') {
              startUpstreamFirstResponseMeasure();
            }
            if (message.type === 'text') {
              startTurnResponseMeasure('clientText');
            }
            logger.trace('📤 [VoiceProxy] Sending message to Gemini', {
              sessionId,
              messageType,
              audioLength: message.audio?.length || 0,
              messageLength: messageToSend.length,
              queueSize: messageQueue.length,
            });
            geminiWs.send(messageToSend);
            logger.trace('✅ [VoiceProxy] Message sent to Gemini successfully', {
              sessionId,
              messageType,
            });
          } else {
            // Queue message for later
            messageQueue.push(messageToSend);
            const messageType =
              message.type === 'audio'
                ? 'audio chunk'
                : message.type === 'audioStreamEnd'
                  ? 'audio stream end'
                  : message.type === 'text'
                    ? 'text'
                    : 'unknown';
            logger.trace('Queued message for Gemini (not ready yet)', {
              sessionId,
              messageType,
              queueSize: messageQueue.length,
              geminiReadyState: geminiWs?.readyState,
              setupSent,
              audioLength: message.type === 'audio' ? message.audio?.length : undefined,
            });
            // Try to process queue in case Gemini just became ready
            // This helps in dev mode where there may be timing delays
            if (geminiWs && geminiWs.readyState === WebSocket.OPEN && setupSent) {
              processMessageQueue();
            }
          }
        }
      } catch (error) {
        logger.error('Error handling client message:', error);
      }
    });

    clientWs.on('close', () => {
      clearAllWebsiteTimers();
      logger.info('Client disconnected', {
        sessionId,
        transcriptLength: conversationTranscript.length,
        summaryGenerated,
        hasApiKey: !!session.apiKey,
      });

      // Ensure we record a session_end event even if termination was driven by client close.
      sendSessionEndAnalytics('Client disconnected');
      
      // Generate conversation summary when client disconnects (if not already generated)
      if (!summaryGenerated && (conversationTranscript.length > 0 || attachmentMetadata.length > 0) && session.apiKey) {
        logger.info('📝 [VoiceProxy] Client disconnected, triggering summary generation', {
          sessionId,
          transcriptLength: conversationTranscript.length,
        });
        triggerSummaryGeneration();
      }
      
      if (geminiWs) {
        geminiWs.close();
      }
    });

    clientWs.on('error', (error) => {
      logger.error('Client WebSocket error:', error);

      // Ensure we record a session_end event on error paths as well.
      sendSessionEndAnalytics('Client WebSocket error');
      
      // Generate conversation summary on error if we have conversation data
      if (!summaryGenerated && (conversationTranscript.length > 0 || attachmentMetadata.length > 0) && session.apiKey) {
        logger.info('📝 [VoiceProxy] Client error, triggering summary generation', {
          sessionId,
          transcriptLength: conversationTranscript.length,
        });
        triggerSummaryGeneration();
      }
      
      if (geminiWs) {
        geminiWs.close();
      }
    });

  } catch (error) {
    logger.error('Error creating Gemini connection:', error);
    clientWs.close(1011, 'Failed to connect to AI service');
  }
}

module.exports = {
  storeSession,
  getSession,
  handleClientConnection,
  detectProtocol,
  // Test-only helpers for unit coverage; not used in production code paths.
  __testExports: {
    getEffectiveLogLevel,
    createLogger,
    formatToolCallArgsForLog,
  },
};

