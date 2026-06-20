/**
 * Exotel Protocol Handler (JavaScript version)
 * 
 * Handles WebSocket connections from Exotel IP telephony.
 * Protocol: Exotel event-based messages with audio in 8kHz PCM format.
 */

const WebSocket = require('ws');

// Dynamic imports for TypeScript modules (ES modules can't be require'd)
let createLogger, getAgentConfigBySiteId, storeSession, buildVoiceSessionSystemPrompt, createGeminiConnection;
let getNativeAudioLiveModelResource;
let modulesLoaded = false;

// Simple logger placeholder (will be replaced after modules load)
const logger = {
  debug: (...args) => console.debug('[exotel-protocol]', ...args),
  info: (...args) => console.info('[exotel-protocol]', ...args),
  warn: (...args) => console.warn('[exotel-protocol]', ...args),
  error: (...args) => console.error('[exotel-protocol]', ...args),
};

// Load all TypeScript modules at once
async function loadTypeScriptModules() {
  if (modulesLoaded) {
    return;
  }
  
  try {
    logger.info('📦 Loading TypeScript modules...');
    
    // Load all TypeScript modules in parallel
    const [loggerModule, agentConfigModule, sessionStorageModule, voiceSessionPromptModule, geminiModule, exotelTsModule, aiConfigModule] = await Promise.all([
      import('../../utils/logger.ts'),
      import('../../db/agentConfig.ts'),
      import('../session-storage.ts'),
      import('../../user-section/build-voice-session-prompt.ts'),
      import('./gemini-connection.ts'),
      import('./exotel-handler.ts'),
      import('../../config/ai.ts'),
    ]);
    
    createLogger = loggerModule.createLogger || loggerModule.default?.createLogger;
    getAgentConfigBySiteId = agentConfigModule.getAgentConfigBySiteId || agentConfigModule.default?.getAgentConfigBySiteId;
    storeSession = sessionStorageModule.storeSession || sessionStorageModule.default?.storeSession;
    buildVoiceSessionSystemPrompt = voiceSessionPromptModule.buildVoiceSessionSystemPrompt || voiceSessionPromptModule.default?.buildVoiceSessionSystemPrompt;
    createGeminiConnection = geminiModule.createGeminiConnection || geminiModule.default?.createGeminiConnection;
    getNativeAudioLiveModelResource =
      aiConfigModule.getNativeAudioLiveModelResource ||
      aiConfigModule.default?.getNativeAudioLiveModelResource;
    
    // Re-export selected pure helpers from the TypeScript module so tests can import from JS entrypoint
    module.exports.validateExotelWebhookMessage = exotelTsModule.validateExotelWebhookMessage;
    module.exports.mapExotelToInternalEvent = exotelTsModule.mapExotelToInternalEvent;
    module.exports.isConversationClosureMessage = exotelTsModule.isConversationClosureMessage;
    
    if (!createLogger || !getAgentConfigBySiteId || !storeSession || !buildVoiceSessionSystemPrompt || !createGeminiConnection || !getNativeAudioLiveModelResource) {
      const missing = [];
      if (!createLogger) missing.push('createLogger');
      if (!getAgentConfigBySiteId) missing.push('getAgentConfigBySiteId');
      if (!storeSession) missing.push('storeSession');
      if (!buildVoiceSessionSystemPrompt) missing.push('buildVoiceSessionSystemPrompt');
      if (!createGeminiConnection) missing.push('createGeminiConnection');
      if (!getNativeAudioLiveModelResource) missing.push('getNativeAudioLiveModelResource');
      throw new Error(`Failed to load required functions: ${missing.join(', ')}`);
    }
    
    // Replace logger with actual logger instance
    const actualLogger = createLogger('exotel-protocol');
    Object.assign(logger, actualLogger);
    
    modulesLoaded = true;
    logger.info('✅ TypeScript modules loaded successfully');
  } catch (error) {
    logger.error('❌ Failed to load TypeScript modules:', error);
    throw new Error(`Failed to load TypeScript modules: ${error.message}`);
  }
}

// Exotel chunking requirements
const EXOTEL_MIN_CHUNK_SIZE = 3200; // 3.2k bytes (100ms of data)
const EXOTEL_MAX_CHUNK_SIZE = 100000; // 100k bytes
const EXOTEL_CHUNK_MULTIPLE = 320; // Chunks must be multiples of 320 bytes

/**
 * Round down to nearest multiple of 320 bytes
 */
function roundDownToMultiple(size, multiple) {
  return Math.floor(size / multiple) * multiple;
}

/**
 * Audio buffer for Exotel chunking
 */
class ExotelAudioBuffer {
  constructor() {
    this.buffer = Buffer.alloc(0);
    this.minChunkSize = EXOTEL_MIN_CHUNK_SIZE;
    this.maxChunkSize = EXOTEL_MAX_CHUNK_SIZE;
    this.chunkMultiple = EXOTEL_CHUNK_MULTIPLE;
  }

  /**
   * Add audio data to buffer (base64 encoded)
   * Returns array of chunks ready to send (each is base64 encoded)
   */
  addAudio(base64Audio) {
    // Decode base64 to raw bytes
    const audioBytes = Buffer.from(base64Audio, 'base64');
    
    // Append to buffer
    this.buffer = Buffer.concat([this.buffer, audioBytes]);
    
    const chunks = [];
    
    // While we have enough data for at least one chunk
    while (this.buffer.length >= this.minChunkSize) {
      // Determine chunk size (round down to multiple of 320, but don't exceed max)
      let chunkSize = Math.min(this.buffer.length, this.maxChunkSize);
      chunkSize = roundDownToMultiple(chunkSize, this.chunkMultiple);
      
      // Ensure we have at least minChunkSize (rounded down)
      if (chunkSize < this.minChunkSize) {
        // If we don't have enough for min chunk, wait for more data
        break;
      }
      
      // Extract chunk
      const chunk = this.buffer.subarray(0, chunkSize);
      this.buffer = this.buffer.subarray(chunkSize);
      
      // Encode back to base64
      chunks.push(chunk.toString('base64'));
    }
    
    return chunks;
  }

  /**
   * Flush remaining buffer (for end of stream)
   * Returns base64 encoded audio or null if buffer is empty
   */
  flush() {
    if (this.buffer.length === 0) {
      return null;
    }
    
    // Round down to nearest multiple of 320
    const flushSize = roundDownToMultiple(this.buffer.length, this.chunkMultiple);
    
    if (flushSize === 0) {
      // If remaining data is less than 320 bytes, discard it
      // (as per Exotel requirements, this would cause audio gaps)
      logger.warn('⚠️ [Exotel] Discarding buffer remainder (less than 320 bytes)', {
        bufferSize: this.buffer.length,
      });
      this.buffer = Buffer.alloc(0);
      return null;
    }
    
    const chunk = this.buffer.subarray(0, flushSize);
    this.buffer = this.buffer.subarray(flushSize);
    
    logger.debug('📤 [Exotel] Flushing buffer remainder', {
      flushSize,
      discardedBytes: this.buffer.length,
    });
    
    // Clear remaining buffer
    this.buffer = Buffer.alloc(0);
    
    return chunk.toString('base64');
  }

  /**
   * Get current buffer size
   */
  getSize() {
    return this.buffer.length;
  }

  /**
   * Clear buffer
   */
  clear() {
    this.buffer = Buffer.alloc(0);
  }
}

// Audio conversion utilities
// Note: For production, you may want to use a proper audio resampling library
// This is a simplified placeholder - Exotel uses 8kHz, Gemini expects 16kHz

/**
 * Simple audio resampling from 8kHz to 16kHz using linear interpolation
 * This is a basic implementation - for production, consider using a proper audio library
 */
function resampleAudio8kTo16k(base64Audio) {
  try {
    // Decode base64 to PCM16 buffer
    const audioBuffer = Buffer.from(base64Audio, 'base64');
    const inputSamples = new Int16Array(audioBuffer.buffer);
    
    // Upsample: 8kHz -> 16kHz (2x samples)
    const outputSamples = new Int16Array(inputSamples.length * 2);
    
    for (let i = 0; i < inputSamples.length; i++) {
      const sample = inputSamples[i];
      // Simple linear interpolation: duplicate each sample
      outputSamples[i * 2] = sample;
      outputSamples[i * 2 + 1] = sample;
    }
    
    // Encode back to base64
    const outputBuffer = Buffer.from(outputSamples.buffer);
    return outputBuffer.toString('base64');
  } catch (error) {
    logger.error('Error resampling audio:', error);
    // Return original if resampling fails
    return base64Audio;
  }
}

/**
 * Downsample audio from 16kHz to 8kHz for Exotel
 */
function resampleAudio16kTo8k(base64Audio) {
  try {
    const audioBuffer = Buffer.from(base64Audio, 'base64');
    const inputSamples = new Int16Array(audioBuffer.buffer);
    
    // Downsample: 16kHz -> 8kHz (take every other sample)
    const outputSamples = new Int16Array(Math.floor(inputSamples.length / 2));
    
    for (let i = 0; i < outputSamples.length; i++) {
      outputSamples[i] = inputSamples[i * 2];
    }
    
    const outputBuffer = Buffer.from(outputSamples.buffer);
    return outputBuffer.toString('base64');
  } catch (error) {
    logger.error('Error downsampling audio:', error);
    return base64Audio;
  }
}

/**
 * Create session from Exotel custom parameters
 */
async function createSessionFromExotelParams(customParams) {
  await loadTypeScriptModules();

  const siteId = customParams?.siteId || customParams?.agentId;
  if (!siteId) {
    logger.error('❌ [Exotel] No siteId in custom parameters');
    return null;
  }

  // Get agent configuration
  const agentConfig = await getAgentConfigBySiteId(siteId);
  if (!agentConfig) {
    logger.error('❌ [Exotel] Agent not found', { siteId });
    return null;
  }

  const language = customParams?.language || 'en';
  const exotelFingerprint = `exotel_${customParams?.callSid || 'unknown'}`;
  const sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;

  const enhancedSystemPrompt = await buildVoiceSessionSystemPrompt({
    siteId,
    sessionId,
    userId: exotelFingerprint,
    leadsQualConfig: agentConfig.leadsQualConfig ?? undefined,
    preSalesConfig: agentConfig.preSalesConfig ?? undefined,
    mergeCtx: { siteId, source: 'voice_proxy' },
  });
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  if (!apiKey) {
    logger.error('❌ [Exotel] API key not set');
    return null;
  }

  const session = {
    sessionId,
    siteId,
    fingerprint: exotelFingerprint,
    systemPrompt: enhancedSystemPrompt,
    apiKey,
    model: getNativeAudioLiveModelResource(),
    language,
  };

  // Store session
  await storeSession(sessionId, session);
  logger.info('✅ [Exotel] Session created', { sessionId, siteId });
  
  return session;
}

async function handleExotelConnection(clientWs, session, onSessionCreated, sampleRate) {
  // Load all TypeScript modules first
  await loadTypeScriptModules();
  
  // Import and use the TypeScript version
  const tsHandler = await import('./exotel-handler.ts');
  const handleExotelConnectionTS = tsHandler.handleExotelConnection || tsHandler.default?.handleExotelConnection;
  
  if (!handleExotelConnectionTS) {
    throw new Error('Failed to load handleExotelConnection from TypeScript module');
  }
  
  // Delegate to TypeScript version with sample rate
  return handleExotelConnectionTS(clientWs, session, onSessionCreated, sampleRate);
}

module.exports = {
  handleExotelConnection,
};
