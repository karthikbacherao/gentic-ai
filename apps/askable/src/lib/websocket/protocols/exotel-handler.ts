/**
 * Exotel Protocol Handler
 * 
 * Handles WebSocket connections from Exotel IP telephony.
 * Protocol: Exotel event-based messages with audio in 8kHz PCM format.
 * 
 * TODO: Support 16kHz and 24kHz sample rates for Exotel
 * - Currently hardcoded to 8kHz output for Exotel
 * - Need to detect Exotel's supported sample rates from media_format in start message
 * - Update resampling functions to handle 16kHz and 24kHz output formats
 * - Update chunk size calculations for different sample rates
 * - Verify Exotel's requirements for 16kHz and 24kHz formats
 */

import WebSocket from 'ws';
import { getNativeAudioLiveModelResource } from '@/lib/config/ai';
import { createLogger, formatToolCallArgsForLog } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import {
  createGeminiConnection,
  GeminiConnection,
  type GeminiFunctionCall,
  type GeminiFunctionResponse,
} from './gemini-connection';
import {
  ExotelIncomingMessage,
  ExotelOutgoingMediaMessage,
  ExotelOutgoingMarkMessage,
  ExotelOutgoingClearMessage,
  ExotelConnectedMessage,
  ExotelStartMessage,
  ExotelStopMessage,
} from './types';
import { getTelephonySetupAgentConfig } from '@/lib/db/telephony-agent-config';
import { storeSession, updateSession } from '../session-storage';
import { runInitiateSalesCallbackWorkflow } from '@/lib/workflow/sales-handoff';
import { buildVoiceSessionSystemPrompt } from '@/lib/user-section/build-voice-session-prompt';
import { getTwilioHandoffAdapter, buildWhisperText } from '@/lib/handoff';
import { resample } from 'wave-resampler';
import { normalizePhoneNumber, storeCallSidToPhoneMapping, getPhoneNumberFromCallSid } from '@/lib/phone';
import { handleEcommerceToolCall } from '@/lib/ecommerce/tool-handlers';
import { handleWorkflowToolCall, isWorkflowToolName } from '@/lib/workflow/execute-workflow-tool-call';
import { PERF } from '@/lib/perf/perf-instrumentation';
import {
  prepareAgentPreamblePcm,
  resolveBusinessLinePhone,
  type TelephonyProvider,
} from './agent-preamble';
// Note: mulaw import removed - we no longer encode to μ-law (Exotel expects 16-bit PCM)
// Exotel sends 16-bit PCM (raw/slin), not μ-law, so we process it directly

const logger = createLogger('exotel-protocol');

/** Trim to whole 100 ms Exotel chunks (and 20 ms alignment) so the pacer never stalls on a partial tail */
function alignPcmForExotelPreamble(pcm: Buffer, sampleRate: number): Buffer {
  const c = getChunkSizeConstants(sampleRate);
  const min = c.minChunkSize;
  const cm = c.chunkMultiple;
  if (pcm.length < min) {
    return Buffer.alloc(0);
  }
  const truncated = Math.floor(pcm.length / min) * min;
  if (truncated === 0) {
    return Buffer.alloc(0);
  }
  let out = pcm.subarray(0, truncated);
  const rem = out.length % cm;
  if (rem !== 0) {
    out = out.subarray(0, out.length - rem);
  }
  return out;
}

/**
 * Internal representation of high-level call lifecycle events derived from Exotel messages.
 */
export type ExotelInternalEvent =
  | { type: 'CALL_CONNECTED' }
  | { type: 'CALL_STARTED'; callSid: string }
  | { type: 'CALL_COMPLETED'; callSid: string; reason: string }
  | { type: 'CALL_NO_RESPONSE'; reason: string };

/**
 * Validate basic structure of an Exotel webhook message.
 * Throws an Error when required fields are missing so callers can treat it as invalid.
 */
export function validateExotelWebhookMessage(message: any): ExotelIncomingMessage {
  if (!message || typeof message !== 'object') {
    throw new Error('Invalid Exotel message: expected object');
  }

  if (!message.event || typeof message.event !== 'string') {
    throw new Error('Invalid Exotel message: missing event type');
  }

  switch (message.event) {
    case 'start': {
      const start = message.start;
      if (!start || typeof start !== 'object') {
        throw new Error('Invalid Exotel start message: missing start payload');
      }
      if (!start.call_sid) {
        throw new Error('Invalid Exotel start message: missing call_sid');
      }
      if (!start.stream_sid && !message.stream_sid) {
        throw new Error('Invalid Exotel start message: missing stream_sid');
      }
      return message as ExotelStartMessage;
    }
    case 'connected':
    case 'media':
    case 'dtmf':
    case 'stop':
    case 'mark':
    case 'clear':
    case 'error':
      // For these events we rely mostly on Exotel types; basic event presence is sufficient here
      return message as ExotelIncomingMessage;
    default:
      throw new Error(`Invalid Exotel message: unknown event "${message.event}"`);
  }
}

/**
 * Map a validated ExotelIncomingMessage to a simplified internal call event.
 */
export function mapExotelToInternalEvent(message: ExotelIncomingMessage): ExotelInternalEvent | null {
  if (message.event === 'connected') {
    return { type: 'CALL_CONNECTED' };
  }

  if (message.event === 'start') {
    const start = (message as ExotelStartMessage).start;
    return { type: 'CALL_STARTED', callSid: start.call_sid };
  }

  if (message.event === 'stop') {
    const stop = (message as ExotelStopMessage).stop;
    return { type: 'CALL_COMPLETED', callSid: stop.call_sid, reason: stop.reason };
  }

  return null;
}

/**
 * Heuristic decision helper to detect when an agent message indicates conversation closure.
 * This is used at unit-test level to keep decision logic explicit and testable.
 */
export function isConversationClosureMessage(agentText: string): boolean {
  const text = agentText.toLowerCase();
  const closurePhrases = [
    'thank you for calling',
    'thanks for calling',
    'have a great day',
    'have a nice day',
    'goodbye',
    'bye for now',
    'disconnecting this call',
    'i will end this call',
  ];

  return closurePhrases.some((phrase) => text.includes(phrase));
}

/** Forward Gemini transcripts to telephony WS clients (benchmarks, debug tooling). */
export function sendTelephonyTranscriptToClient(
  clientWs: WebSocket,
  role: 'assistant' | 'user',
  text: string,
): void {
  const trimmed = text?.trim();
  if (!trimmed || clientWs.readyState !== WebSocket.OPEN) return;

  const payload =
    role === 'assistant'
      ? { type: 'text', text: trimmed, role: 'assistant' }
      : { type: 'userTranscript', text: trimmed, role: 'user' };

  clientWs.send(JSON.stringify(payload));
}

// 🧪 QUICK TEST: Pre-recorded audio "Hello" base64 string (legacy support for μ-law)
// Replace this with your actual "Hello" audio sample if you have one
// Format: 8kHz, 16-bit PCM (raw/slin) preferred, or legacy 8-bit μ-law (PCMU/G.711)
// Must be at least 3200 bytes and multiple of 320 bytes
const TEST_HELLO_MULAW_BASE64: string | null = null; // Set to your base64 string to use pre-recorded "Hello" (legacy μ-law format supported)

// Exotel chunking requirements
// Minimum: 3.2k (3200 bytes) = 100ms of data at 8kHz 16-bit PCM
// Maximum: 100k bytes
// Chunk size must be a multiple of 320 bytes (20ms at 8kHz), 640 bytes (20ms at 16kHz), or 960 bytes (20ms at 24kHz)

// Conversion ratio: 24kHz 16-bit PCM → target sample rate
// 24kHz * 2 bytes = 48000 bytes/sec
const PCM24K_BYTES_PER_SEC = 48000; // 24kHz * 2 bytes/sample

/**
 * Calculate chunk size constants based on target sample rate
 * @param sampleRate Target sample rate (8000, 16000, or 24000)
 * @returns Object with chunk size constants
 */
function getChunkSizeConstants(sampleRate: number) {
  // 20ms chunk multiple: samples per 20ms * 2 bytes per sample
  // 8kHz: 160 samples * 2 = 320 bytes
  // 16kHz: 320 samples * 2 = 640 bytes
  // 24kHz: 480 samples * 2 = 960 bytes
  const chunkMultiple = (sampleRate / 1000) * 20 * 2; // (sampleRate / 1000) samples/ms * 20ms * 2 bytes
  
  // Minimum: 100ms of data = 5 * 20ms chunks
  const minChunkSize = chunkMultiple * 5; // 3200, 6400, or 9600 bytes
  
  // Maximum: 100k bytes (same for all sample rates)
  const maxChunkSize = 100000;
  
  // Conversion ratio from 24kHz input to target sample rate
  const inputToOutputRatio = 24000 / sampleRate; // 3.0, 1.5, or 1.0
  
  return {
    chunkMultiple,
    minChunkSize,
    maxChunkSize,
    inputToOutputRatio,
    // Input buffer constants (for 24kHz input)
    minChunkSizeInput: minChunkSize * inputToOutputRatio,
    maxChunkSizeInput: maxChunkSize * inputToOutputRatio,
    chunkMultipleInput: chunkMultiple * inputToOutputRatio,
  };
}

/**
 * Round down to nearest multiple
 */
function roundDownToMultiple(size: number, multiple: number): number {
  return Math.floor(size / multiple) * multiple;
}

/**
 * Generate a test 16-bit PCM audio chunk for quick testing
 * Creates a simple tone that meets Exotel requirements
 * Minimum: 100ms of data, must be multiple of 20ms chunk size
 * 
 * If TEST_HELLO_MULAW_BASE64 is set, uses that pre-recorded "Hello" sample (legacy support).
 * Otherwise, generates a test tone to verify the protocol is working.
 */
function generateTestPcmChunk(sampleRate: number = 8000): string {
  // If pre-recorded "Hello" is provided (legacy), use it
  if (TEST_HELLO_MULAW_BASE64) {
    const testChunkSize = Buffer.from(TEST_HELLO_MULAW_BASE64, 'base64').length;
    const chunkConstants = getChunkSizeConstants(sampleRate);
    logger.debug('🧪 [Exotel] Using pre-recorded "Hello" test chunk (legacy μ-law format)', {
      chunkSize: testChunkSize,
      meetsMinSize: testChunkSize >= chunkConstants.minChunkSize,
      isMultipleOfChunkSize: testChunkSize % chunkConstants.chunkMultiple === 0,
      warning: 'Legacy μ-law format - should be updated to 16-bit PCM',
    });
    return TEST_HELLO_MULAW_BASE64;
  }
  
  // Otherwise, generate a test tone in 16-bit PCM format
  // Generate 400ms of audio - ensures we have a valid chunk that's well above the minimum
  const durationMs = 400;
  const bytesPerSample = 2; // 16-bit PCM = 2 bytes per sample
  const sampleCount = Math.floor((durationMs / 1000) * sampleRate);
  const chunkSizeBytes = sampleCount * bytesPerSample;
  
  // Get chunk size constants for this sample rate
  const chunkConstants = getChunkSizeConstants(sampleRate);
  
  // Round to nearest multiple of chunk size (320/640/960 bytes depending on sample rate)
  const validChunkSizeBytes = roundDownToMultiple(chunkSizeBytes, chunkConstants.chunkMultiple);
  const validSampleCount = validChunkSizeBytes / bytesPerSample;
  
  // Generate a simple 440Hz tone (A note) in 16-bit PCM format
  // Using lower amplitude to avoid loud beeps - 10% volume is more pleasant
  const pcmSamples = new Int16Array(validSampleCount);
  const frequency = 440; // Hz (A note - standard tuning pitch)
  const amplitude = 0.1; // 10% volume - reduced from 30% to avoid loud beeps
  
  for (let i = 0; i < validSampleCount; i++) {
    // Generate sine wave sample
    const time = i / sampleRate;
    const sampleValue = Math.sin(2 * Math.PI * frequency * time) * amplitude;
    
    // Convert to 16-bit PCM (signed integer)
    let pcmSample = Math.floor(sampleValue * 32767);
    
    // Clamp to valid range
    pcmSample = Math.max(-32768, Math.min(32767, pcmSample));
    
    pcmSamples[i] = pcmSample;
  }
  
  // Return as base64 (16-bit PCM, Little Endian)
  return Buffer.from(pcmSamples.buffer).toString('base64');
}

/**
 * Send a continuous test audio stream to Exotel (5 seconds)
 * This is a diagnostic function to verify protocol is working
 * Sends multiple chunks with proper sequence numbers to avoid warm-up issues
 */
function sendContinuousTestAudioStream(
  clientWs: WebSocket,
  streamSid: string,
  startSequenceNumber: number,
  sampleRate: number = 8000,
  onComplete?: (finalSequenceNumber: number) => void
): void {
  if (clientWs.readyState !== WebSocket.OPEN) {
    logger.warn('⚠️ [Exotel] Cannot send test stream - WebSocket not open');
    return;
  }
  
  // Generate test audio chunk (400ms)
  const testAudioChunk = generateTestPcmChunk(sampleRate);
  const chunkSize = Buffer.from(testAudioChunk, 'base64').length;
  const chunkDurationMs = (chunkSize / (sampleRate * 2)) * 1000; // Duration in milliseconds (samples/sec * 2 bytes/sample)
  
  // Send 5 seconds of audio (5000ms / chunkDurationMs chunks)
  const totalDurationMs = 5000;
  const chunkCount = Math.ceil(totalDurationMs / chunkDurationMs);
  
  logger.info('🧪 [Exotel] SENDING CONTINUOUS TEST AUDIO STREAM', {
    streamSid,
    startSequenceNumber,
    chunkCount,
    chunkSize,
    chunkDurationMs: Math.floor(chunkDurationMs),
    totalDurationMs,
    format: `${sampleRate}Hz 16-bit PCM (raw/slin)`,
    meetsMinSize: chunkSize >= getChunkSizeConstants(sampleRate).minChunkSize,
    isMultipleOfChunkSize: chunkSize % getChunkSizeConstants(sampleRate).chunkMultiple === 0,
    expectedAudio: `You should hear ${chunkCount} beeps (440Hz tone, 400ms each) spaced 400ms apart, totaling ${totalDurationMs}ms`,
    note: 'Each beep = 1 chunk successfully received by Exotel. If you hear beeps, the protocol is working!',
  });
  logger.info('🧪 [Exotel] SENDING CONTINUOUS TEST AUDIO STREAM', {
    streamSid,
    startSequenceNumber,
    chunkCount,
    chunkSize,
    totalDurationMs,
    format: '8kHz 16-bit PCM (raw/slin)',
  });
  
  let currentSequenceNumber = startSequenceNumber;
  let totalBytesSent = 0;
  let chunksSent = 0;
  
  const sendNextChunk = () => {
    // Check if WebSocket is still open
    if (clientWs.readyState !== WebSocket.OPEN) {
      logger.warn('⚠️ [Exotel] WebSocket closed, stopping test stream');
      if (onComplete) {
        onComplete(currentSequenceNumber);
      }
      return;
    }
    
    // Check if we've sent all chunks
    if (chunksSent >= chunkCount) {
      logger.info('✅ [Exotel] Test audio stream completed', {
        chunksSent,
        totalBytesSent,
        finalSequenceNumber: currentSequenceNumber,
      });
      logger.info('✅ [Exotel] Test audio stream completed', {
        chunksSent,
        totalBytesSent,
        finalSequenceNumber: currentSequenceNumber,
      });
      if (onComplete) {
        onComplete(currentSequenceNumber);
      }
      return;
    }
    
    // Create media message with minimal structure (CRITICAL: Exotel only accepts 'payload' in media object)
    // DO NOT include 'chunk' or 'timestamp' in media object - Exotel will reject malformed packets
    // Using plain object instead of ExotelOutgoingMediaMessage type since we're using minimal structure
    const testMediaMessage: {
      event: 'media';
      sequence_number: string;
      stream_sid: string;
      media: {
        payload: string;
      };
    } = {
      event: 'media',
      sequence_number: currentSequenceNumber.toString(), // ✅ Must be string, must increment for each packet
      stream_sid: streamSid, // ✅ snake_case (NOT streamSid - Exotel is strict about this)
      media: {
        payload: testAudioChunk, // ✅ ONLY payload - no 'chunk' or 'timestamp' keys allowed
      },
    };
    
    // Log first chunk's JSON structure for verification
    if (chunksSent === 0) {
      logger.debug('🔍 [Exotel] Test message JSON structure:', JSON.stringify(testMediaMessage, null, 2));
      logger.debug('⚠️ [Exotel] CRITICAL: Media object contains ONLY payload (no chunk/timestamp keys)');
    }
    
    try {
      clientWs.send(JSON.stringify(testMediaMessage), (error) => {
        if (error) {
          logger.error('❌ [Exotel] Failed to send test chunk', {
            error: error.message,
            chunk: chunksSent + 1,
            sequenceNumber: currentSequenceNumber,
          });
          logger.error('❌ [Exotel] Failed to send test chunk', {
            error: error.message,
            chunk: chunksSent + 1,
            sequenceNumber: currentSequenceNumber,
          });
          if (onComplete) {
            onComplete(currentSequenceNumber);
          }
        } else {
          chunksSent++;
          totalBytesSent += chunkSize;
          
          // Log all chunks to track which ones are being sent
          logger.debug('📤 [Exotel] Test chunk sent successfully', {
            chunk: chunksSent,
            sequenceNumber: currentSequenceNumber - 1, // Current sequence number that was just sent
            totalBytesSent,
            nextChunkIn: `${chunkDurationMs}ms`,
            progress: `${chunksSent}/${chunkCount} chunks`,
            note: chunksSent === 1 
              ? 'First chunk sent - if you hear a beep, audio is working! Each beep = 1 chunk (400ms of 440Hz tone)' 
              : undefined,
          });
          
          // Also log summary every 5 chunks
          if (chunksSent % 5 === 0) {
            logger.info('📤 [Exotel] Test chunk progress', {
              chunksSent,
              totalChunks: chunkCount,
              progress: `${Math.round((chunksSent / chunkCount) * 100)}%`,
            });
          }
          
          // Increment sequence number for next chunk (CRITICAL: must increment!)
          currentSequenceNumber++;
          
          // ✅ CRITICAL FIX: Wait for the duration of the audio chunk before sending the next one
          // This prevents "machine gun" effect where all chunks are sent instantly
          // Each chunk is 400ms, so we wait 400ms before sending the next chunk
          setTimeout(sendNextChunk, chunkDurationMs);
        }
      });
    } catch (error) {
      logger.error('❌ [Exotel] Exception sending test chunk', {
        error: error instanceof Error ? error.message : String(error),
        chunk: chunksSent + 1,
        sequenceNumber: currentSequenceNumber,
      });
      logger.error('❌ [Exotel] Exception sending test chunk', {
        error: error instanceof Error ? error.message : String(error),
        chunk: chunksSent + 1,
        sequenceNumber: currentSequenceNumber,
      });
      if (onComplete) {
        onComplete(currentSequenceNumber);
      }
    }
  };
  
  // Start sending chunks
  sendNextChunk();
}

/**
 * Audio buffer for Exotel chunking
 */
class ExotelAudioBuffer {
  private buffer: Buffer = Buffer.alloc(0);
  private readonly minChunkSize: number;
  private readonly maxChunkSize: number;
  private readonly chunkMultiple: number;
  private readonly sampleRate: number;

  constructor(sampleRate: number = 8000) {
    this.sampleRate = sampleRate;
    // Buffer works with INPUT format (24kHz 16-bit PCM)
    const chunkConstants = getChunkSizeConstants(sampleRate);
    this.minChunkSize = chunkConstants.minChunkSizeInput;
    this.maxChunkSize = chunkConstants.maxChunkSizeInput;
    this.chunkMultiple = chunkConstants.chunkMultipleInput;
  }

  /**
   * Add audio data to buffer (base64 encoded)
   * Returns array of chunks ready to send (each is base64 encoded)
   */
  addAudio(base64Audio: string): string[] {
    // Decode base64 to raw bytes
    const audioBytes = Buffer.from(base64Audio, 'base64');
    
    // Append to buffer
    this.buffer = Buffer.concat([this.buffer, audioBytes]);
    
    const chunks: string[] = [];
    
      // While we have enough data for at least one chunk
      while (this.buffer.length >= this.minChunkSize) {
        // For real-time streaming, prefer smaller chunks (closer to minimum) for lower latency
        // Aim for chunks around 100-150ms of audio for lower latency
        const chunkConstants = getChunkSizeConstants(this.sampleRate);
        const preferredMaxChunkSize = chunkConstants.minChunkSize * 1.5; // 150ms
        const preferredMaxChunkSizeInput = preferredMaxChunkSize * chunkConstants.inputToOutputRatio;
      
      // Determine chunk size: use preferred max if we have enough, otherwise use what we have
      let chunkSize = Math.min(this.buffer.length, preferredMaxChunkSizeInput);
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
  flush(): string | null {
    if (this.buffer.length === 0) {
      return null;
    }
    
    // Round down to nearest multiple of 320
    const flushSize = roundDownToMultiple(this.buffer.length, this.chunkMultiple);
    
    if (flushSize === 0) {
      this.buffer = Buffer.alloc(0);
      return null;
    }
    
    const chunk = this.buffer.subarray(0, flushSize);
    this.buffer = Buffer.alloc(0);
    
    return chunk.toString('base64');
  }

  /**
   * Get current buffer size
   */
  getSize(): number {
    return this.buffer.length;
  }

  /**
   * Clear buffer
   */
  clear(): void {
    this.buffer = Buffer.alloc(0);
  }
}

// Audio conversion utilities
// Note: For production, you may want to use a proper audio resampling library
// This is a simplified placeholder - Exotel uses 8kHz, Gemini expects 16kHz

// Track conversion logging to avoid spam
let audioConversionLogCount = 0;

/**
 * Convert Exotel 16-bit PCM (8kHz) to Gemini PCM (16kHz or 24kHz)
 * CRITICAL: Exotel sends 16-bit PCM (raw/slin), not μ-law
 * - Input: 8kHz, 16-bit PCM (Little Endian) from Exotel
 * - Upsample: 8kHz → 16kHz (or 24kHz) using wave-resampler
 * - Output: 16kHz (or 24kHz), 16-bit PCM for Gemini
 * 
 * Uses proper resampling with anti-aliasing filter (not simple duplication)
 */
function resampleAudio8kTo16k(base64Audio: string, targetSampleRate: number = 16000): string {
  try {
    // 1. Decode base64 to PCM buffer (16-bit, 8kHz from Exotel)
    const pcmBuffer8k = Buffer.from(base64Audio, 'base64');
    const inputSize = pcmBuffer8k.length;
    
    // Ensure buffer length is even (16-bit samples = 2 bytes per sample)
    if (pcmBuffer8k.length % 2 !== 0) {
      logger.warn('⚠️ [Exotel] Input audio buffer length is odd, truncating last byte', {
        bufferLength: pcmBuffer8k.length,
      });
      const truncatedBuffer = pcmBuffer8k.subarray(0, pcmBuffer8k.length - 1);
      return resampleAudio8kTo16k(truncatedBuffer.toString('base64'), targetSampleRate);
    }
    
    // 2. Convert Buffer to Int16Array (Exotel sends Little Endian)
    // CRITICAL: Int16Array automatically handles Little Endian byte order from Buffer
    const samples8k = new Int16Array(
      pcmBuffer8k.buffer,
      pcmBuffer8k.byteOffset,
      pcmBuffer8k.length / 2  // 16-bit = 2 bytes per sample
    );
    
    const inputSampleCount = samples8k.length;
    const inputDurationMs = (inputSampleCount / 8000) * 1000; // Duration at 8kHz
    
    // 3. Upsample from 8000Hz to target sample rate using wave-resampler
    // CRITICAL: This library handles the anti-aliasing filter automatically
    // Without proper filtering, upsampling can introduce artifacts
    const resampledSamples = resample(samples8k, 8000, targetSampleRate) as Int16Array;
    
    const outputSampleCount = resampledSamples.length;
    const outputDurationMs = (outputSampleCount / targetSampleRate) * 1000; // Duration at target rate
    
    // 4. Convert Int16Array to Buffer with explicit Little Endian byte order
    // Gemini expects Little Endian (s16le) format
    const outputBuffer = Buffer.allocUnsafe(outputSampleCount * 2);
    for (let i = 0; i < outputSampleCount; i++) {
      outputBuffer.writeInt16LE(resampledSamples[i], i * 2);
    }
    const outputSize = outputBuffer.length;
    
    // Verify output size matches expected (16-bit PCM = 2 bytes per sample)
    const expectedSize = outputSampleCount * 2;
    if (outputSize !== expectedSize) {
      logger.warn('⚠️ [Exotel] Upsampled output size mismatch', {
        expectedSize,
        actualSize: outputSize,
        sampleCount: outputSampleCount,
        difference: Math.abs(outputSize - expectedSize),
      });
    }
    
    // Calculate ratios for logging
    const resamplingRatio = (targetSampleRate / 8000).toFixed(2);
    const sizeRatio = (outputSize / inputSize).toFixed(2);
    
    // Log conversion details (only for first few chunks to avoid spam)
    if (audioConversionLogCount < 5) {
      audioConversionLogCount++;
      logger.debug('🎤 [Exotel] Audio upsampling (inbound from Exotel to Gemini)', {
        inputFormat: '8kHz 16-bit PCM (raw/slin, Little Endian)',
        outputFormat: `${targetSampleRate}Hz 16-bit PCM (Little Endian)`,
        inputSize,
        outputSize,
        inputSamples: inputSampleCount,
        outputSamples: outputSampleCount,
        resamplingRatio: `1:${resamplingRatio}`,
        inputDurationMs: Math.floor(inputDurationMs),
        outputDurationMs: Math.floor(outputDurationMs),
        sizeRatio: `${sizeRatio}x`,
        conversionCount: audioConversionLogCount,
        durationMatch: Math.abs(inputDurationMs - outputDurationMs) < 5 ? '✅' : '❌',
        libraries: {
          resampling: 'wave-resampler (with anti-aliasing filter)',
        },
        fixes: {
          endianness: '✅ Correctly handled via writeInt16LE (Little Endian)',
          antiAliasing: '✅ Applied via wave-resampler low-pass filter',
          format: '✅ Input is 16-bit PCM from Exotel (not μ-law)',
        },
      });
      logger.info('🎤 [Exotel] Audio upsampling (inbound from Exotel to Gemini)', {
        inputFormat: '8kHz 16-bit PCM',
        outputFormat: `${targetSampleRate}Hz 16-bit PCM`,
        inputSize,
        outputSize,
        resamplingRatio: `1:${resamplingRatio}`,
        sizeRatio: `${sizeRatio}x`,
        durationMatch: Math.abs(inputDurationMs - outputDurationMs) < 5,
        libraries: ['wave-resampler'],
      });
    }
    
    // 5. Return as base64 for Gemini
    return outputBuffer.toString('base64');
  } catch (error) {
    logger.error('❌ [Exotel] Error converting Exotel 8kHz PCM to Gemini PCM:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      targetSampleRate,
    });
    // Return original if conversion fails (will likely cause issues, but prevents crash)
    return base64Audio;
  }
}

/**
 * Decode μ-law (G.711) byte to 16-bit PCM sample
 * Standard G.711 μ-law decoding algorithm
 */
function decodeMuLaw(uByte: number): number {
  // Invert bits (μ-law encoding inverts all bits)
  uByte = ~uByte & 0xFF;
  
  // Extract sign bit (bit 7)
  const sign = (uByte & 0x80) ? -1 : 1;
  
  // Extract exponent (bits 6-4)
  const exponent = (uByte >> 4) & 0x07;
  
  // Extract mantissa (bits 3-0)
  const mantissa = uByte & 0x0F;
  
  // Reconstruct PCM sample
  // Formula: ((mantissa << 3) + 0x84) << exponent) - 0x84
  let sample = ((mantissa << 3) + 0x84) << exponent;
  sample -= 0x84;
  
  // Apply sign
  return sign * sample;
}

  /**
   * Convert 24kHz 16-bit Linear PCM to target sample rate (8/16/24 kHz) 16-bit PCM (raw/slin) for Exotel
   * CRITICAL: Proper transformation layer with anti-aliasing resampling
   * Exotel requires: 8/16/24 kHz, 16-bit PCM (raw/slin, little-endian)
   * 
   * Steps:
   * 1. Convert Base64 to Buffer
   * 2. Convert Buffer to Int16Array (Gemini is 16-bit Little Endian)
   * 3. Resample from 24000Hz to target rate using wave-resampler (handles anti-aliasing)
   * 4. Keep as 16-bit PCM (no encoding needed - Exotel expects raw PCM)
   * 5. Base64 encode for Exotel
   * 
   * Key Fixes:
   * - Endianness: Int16Array automatically handles Little Endian from Buffer
   * - Anti-aliasing: wave-resampler applies proper low-pass filter to prevent aliasing distortion
   * - Format: Output is 16-bit PCM (not μ-law) to match Exotel requirements
   */
function resampleAudio24kToTarget(base64Audio: string, targetSampleRate: number): string {
  try {
    // 1. Convert Base64 string from Gemini to Buffer
    const pcmBuffer = Buffer.from(base64Audio, 'base64');
    const inputSize = pcmBuffer.length;
    
    // Ensure buffer length is even (16-bit samples = 2 bytes per sample)
    if (pcmBuffer.length % 2 !== 0) {
      logger.warn('⚠️ [Exotel] Audio buffer length is odd, truncating last byte', {
        bufferLength: pcmBuffer.length,
      });
      // Truncate to even length
      const truncatedBuffer = pcmBuffer.subarray(0, pcmBuffer.length - 1);
      return resampleAudio24kToTarget(truncatedBuffer.toString('base64'), targetSampleRate);
    }
    
    // 2. Convert Buffer to Int16Array (Gemini is 16-bit Little Endian)
    // CRITICAL: Int16Array automatically handles Little Endian byte order from Buffer
    // This ensures we read [0x01, 0x02] as 513 (Little Endian), not 258 (Big Endian)
    const samples = new Int16Array(
      pcmBuffer.buffer,
      pcmBuffer.byteOffset,
      pcmBuffer.length / 2  // 16-bit = 2 bytes per sample
    );
    
    const inputSampleCount = samples.length;
    const inputDurationMs = (inputSampleCount / 24000) * 1000; // Duration at 24kHz
    
    // 3. Resample from 24000Hz to target sample rate using wave-resampler
    // CRITICAL: This library handles the anti-aliasing filter automatically
    // Without proper filtering, frequencies above Nyquist "fold back" causing garbled/robotic sound
    const resampledSamples = resample(samples, 24000, targetSampleRate);
    
    const outputSampleCount = resampledSamples.length;
    const outputDurationMs = (outputSampleCount / targetSampleRate) * 1000; // Duration at target rate
    
    // 4. Keep as 16-bit PCM (Exotel expects raw/slin format, not μ-law)
    // CRITICAL: Convert resampled samples to Buffer with explicit Little Endian byte order
    // Exotel requires: 16-bit PCM (little-endian) = s16le format
    // The resampler may return Float32Array or Int16Array, so we need to handle both
    const processedData = Buffer.allocUnsafe(outputSampleCount * 2);
    const MIN_INT16 = -32768;
    const MAX_INT16 = 32767;
    
    let clampedCount = 0;
    let outOfRangeValues: number[] = [];
    
    for (let i = 0; i < outputSampleCount; i++) {
      // Get the sample value (may be float or int)
      let sampleValue = resampledSamples[i];
      const originalValue = sampleValue;
      
      // Convert to integer if it's a float
      if (typeof sampleValue === 'number' && !Number.isInteger(sampleValue)) {
        sampleValue = Math.round(sampleValue);
      }
      
      // Check if value is out of range before clamping
      if (sampleValue < MIN_INT16 || sampleValue > MAX_INT16) {
        clampedCount++;
        if (outOfRangeValues.length < 5) {
          outOfRangeValues.push(originalValue);
        }
      }
      
      // Clamp to valid 16-bit signed integer range
      sampleValue = Math.max(MIN_INT16, Math.min(MAX_INT16, sampleValue));
      
      // Write as Little Endian (s16le) - low byte first, high byte second
      processedData.writeInt16LE(sampleValue, i * 2);
    }
    
    // Log if we had to clamp values (only first few times to avoid spam)
    if (clampedCount > 0 && audioConversionLogCount < 3) {
      logger.warn('⚠️ [Exotel] Clamped out-of-range audio samples', {
        clampedCount,
        totalSamples: outputSampleCount,
        clampedPercentage: ((clampedCount / outputSampleCount) * 100).toFixed(2) + '%',
        exampleOutOfRangeValues: outOfRangeValues,
        note: 'This can happen during resampling - values are clamped to valid 16-bit range',
      });
    }
    const outputSize = processedData.length;
    
    // Verify output size matches expected (8kHz 16-bit PCM = 2 bytes per sample)
    const expectedSize = outputSampleCount * 2; // 16-bit = 2 bytes per sample
    if (outputSize !== expectedSize) {
      logger.warn('⚠️ [Exotel] PCM output size mismatch', {
        expectedSize,
        actualSize: outputSize,
        sampleCount: outputSampleCount,
        difference: Math.abs(outputSize - expectedSize),
      });
    }
    
    // Calculate ratios for logging
    const resamplingRatio = (inputSampleCount / outputSampleCount).toFixed(2);
    const compressionRatio = (inputSize / outputSize).toFixed(2);
    
    // Log conversion details (only for first few chunks to avoid spam)
    if (audioConversionLogCount < 5) {
      audioConversionLogCount++;
      logger.info('🔍 [Sample Rate Debug] Audio resampling conversion', {
        inputFormat: '24kHz 16-bit Linear PCM (Little Endian)',
        outputFormat: `${targetSampleRate}Hz 16-bit PCM (raw/slin, Little Endian)`,
        inputSize,
        outputSize,
        inputSamples: inputSampleCount,
        outputSamples: outputSampleCount,
        resamplingRatio: `${resamplingRatio}:1`,
        inputDurationMs: Math.floor(inputDurationMs),
        outputDurationMs: Math.floor(outputDurationMs),
        sizeRatio: `${compressionRatio}x`,
        conversionCount: audioConversionLogCount,
        durationMatch: Math.abs(inputDurationMs - outputDurationMs) < 5 ? '✅' : '❌',
        durationMatchMs: Math.abs(inputDurationMs - outputDurationMs),
        targetSampleRate,
        libraries: {
          resampling: 'wave-resampler (with anti-aliasing filter)',
          encoding: 'None (raw 16-bit PCM as required by Exotel)',
        },
        fixes: {
          endianness: '✅ Correctly handled via Int16Array (Little Endian)',
          antiAliasing: '✅ Applied via wave-resampler low-pass filter',
          format: '✅ Output is 16-bit PCM (matches Exotel raw/slin requirement)',
        },
      });
      logger.debug('🎵 [Exotel] Audio format conversion (proper resampling with anti-aliasing)', {
        inputFormat: '24kHz 16-bit Linear PCM (Little Endian)',
        outputFormat: `${targetSampleRate}Hz 16-bit PCM (raw/slin, Little Endian)`,
        inputSize,
        outputSize,
        inputSamples: inputSampleCount,
        outputSamples: outputSampleCount,
        resamplingRatio: `${resamplingRatio}:1`,
        inputDurationMs: Math.floor(inputDurationMs),
        outputDurationMs: Math.floor(outputDurationMs),
        sizeRatio: `${compressionRatio}x`,
        conversionCount: audioConversionLogCount,
        durationMatch: Math.abs(inputDurationMs - outputDurationMs) < 5 ? '✅' : '❌',
        libraries: {
          resampling: 'wave-resampler (with anti-aliasing filter)',
          encoding: 'None (raw 16-bit PCM as required by Exotel)',
        },
        fixes: {
          endianness: '✅ Correctly handled via Int16Array (Little Endian)',
          antiAliasing: '✅ Applied via wave-resampler low-pass filter',
          format: '✅ Output is 16-bit PCM (matches Exotel raw/slin requirement)',
        },
      });
    }
    
    // 6. Return as base64 for Exotel
    return processedData.toString('base64');
  } catch (error) {
    logger.error('❌ [Exotel] Error converting audio from 24kHz PCM to 8kHz PCM:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    // Return original if conversion fails (will likely cause issues, but prevents crash)
    return base64Audio;
  }
}

/**
 * Create session from Exotel custom parameters
 */
async function createSessionFromExotelParams(
  customParams: Record<string, string> | undefined
): Promise<SessionInfo | null> {
  logger.info('📝 [Exotel] Creating session from custom parameters', {
    status: 'SESSION_CREATION_START',
    customParams: customParams || {},
    hasCustomParams: !!customParams,
    customParamsKeys: customParams ? Object.keys(customParams) : [],
  });
  
  const siteId = customParams?.siteId || customParams?.agentId;
  if (!siteId) {
    logger.error('❌ [Exotel] No siteId in Exotel custom parameters', {
      status: 'SESSION_CREATION_FAILED',
      customParams: customParams || {},
      availableKeys: customParams ? Object.keys(customParams) : [],
    });
    return null;
  }

  logger.info('🔍 [Exotel] Looking up agent configuration', {
    siteId,
    status: 'FETCHING_AGENT_CONFIG',
  });

  // Get agent configuration (in-flight dedupe for concurrent fallback setups — C3)
  const agentConfig = await getTelephonySetupAgentConfig(siteId);
  if (!agentConfig) {
    logger.error('❌ [Exotel] Agent not found for siteId', {
      status: 'AGENT_NOT_FOUND',
      siteId,
    });
    return null;
  }

  logger.info('✅ [Exotel] Agent configuration found', {
    status: 'AGENT_CONFIG_FOUND',
    siteId,
    hasSystemPrompt: !!agentConfig.systemPrompt,
    systemPromptLength: agentConfig.systemPrompt?.length || 0,
    allowedDomains: agentConfig.allowedDomains || [],
    languageCode: agentConfig.languageCode,
  });

  // Use languageCode from agent config, fallback to custom params, then default to 'en'
  const language = agentConfig.languageCode || customParams?.language || 'en';
  logger.debug('📝 [Exotel] Building system prompt', {
    language,
    languageSource: agentConfig.languageCode ? 'agent-config' : customParams?.language ? 'custom-params' : 'default',
    hasSystemPrompt: !!agentConfig.systemPrompt,
  });
  
  const sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const exotelFingerprint = `exotel_${customParams?.callSid || 'unknown'}`;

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
    logger.error('❌ [Exotel] GOOGLE_GENERATIVE_AI_API_KEY not set', {
      status: 'API_KEY_MISSING',
    });
    return null;
  }

  logger.debug('✅ [Exotel] API key found', {
    apiKeyLength: apiKey.length,
    hasApiKey: !!apiKey,
  });

  const session: SessionInfo = {
    sessionId,
    siteId,
    fingerprint: exotelFingerprint,
    tenantId: agentConfig.tenantId,
    systemPrompt: enhancedSystemPrompt,
    apiKey,
    model: getNativeAudioLiveModelResource(),
    language,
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
  };

  logger.info('💾 [Exotel] Storing session in Redis', {
    status: 'STORING_SESSION',
    sessionId,
    siteId,
    language,
    model: session.model,
  });

  // Store session
  await storeSession(sessionId, session);
  
  logger.info('✅ [Exotel] Session created and stored', {
    status: 'SESSION_CREATED',
    sessionId,
    siteId,
    language,
  });
  
  return session;
}

export async function handleExotelConnection(
  clientWs: WebSocket,
  session: SessionInfo | null,
  onSessionCreated?: (session: SessionInfo) => void,
  sampleRate: number = 8000,
  phoneNumberFromUrl?: string | null,
  telephonyProvider: TelephonyProvider = 'exotel'
): Promise<void> {
  // CRITICAL FIX: Get sample rate from session first (since Exotel strips query params)
  // Fall back to provided parameter, then default to 8000
  const sessionSampleRate = session?.sampleRate;
  const effectiveSampleRate = sessionSampleRate || sampleRate;
  
  // Validate and normalize sample rate
  const validSampleRates = [8000, 16000, 24000];
  const finalSampleRate = validSampleRates.includes(effectiveSampleRate) ? effectiveSampleRate : 8000;
  
  // Extract phone number from WebSocket URL path if not provided
  // URL format: /api/voice/ws/{sessionId}/{callSid}/{from}
  let extractedPhoneNumber: string | null = phoneNumberFromUrl || null;
  if (!extractedPhoneNumber && (clientWs as any).url) {
    try {
      const urlPath = (clientWs as any).url.split('?')[0]; // Remove query params
      const pathMatch = urlPath.match(/^\/api\/voice\/ws\/[^\/]+\/[^\/]+\/([^\/]+)/);
      if (pathMatch && pathMatch[1]) {
        extractedPhoneNumber = decodeURIComponent(pathMatch[1]);
        logger.debug('📞 [Exotel] Phone number extracted from WebSocket URL path', {
          phoneNumber: extractedPhoneNumber,
          urlPath,
        });
      }
    } catch (error) {
      logger.debug('⚠️ [Exotel] Could not extract phone number from URL', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  
  logger.info('🔍 [Sample Rate Debug] Exotel handler initialized with sample rate', {
    sessionSampleRate: sessionSampleRate || 'not in session',
    providedSampleRate: sampleRate,
    effectiveSampleRate,
    finalSampleRate,
    isValid: validSampleRates.includes(effectiveSampleRate),
    source: sessionSampleRate ? 'session (stored)' : (sampleRate === 8000 && !validSampleRates.includes(sampleRate) ? 'default' : 'query-param'),
    note: sessionSampleRate 
      ? '✅ Using sample rate from session (Exotel stripped query params)' 
      : '⚠️ Sample rate not in session, using query param or default',
  });
  
  if (effectiveSampleRate !== finalSampleRate) {
    logger.warn('⚠️ [Exotel] Invalid sample rate, using default', {
      sessionSampleRate,
      provided: sampleRate,
      effective: effectiveSampleRate,
      using: finalSampleRate,
    });
  }
  
  logger.info('🔌 [Exotel] Connection handler initialized', {
    hasSession: !!session,
    sessionId: session?.sessionId,
    clientWsReadyState: clientWs.readyState,
    sampleRate: finalSampleRate,
    sampleRateSource: 'handler-param',
  });
  logger.info('🔌 [Exotel] Connection handler initialized', {
    hasSession: !!session,
    sessionId: session?.sessionId,
    sampleRate: finalSampleRate,
  });

  let currentSession = session;
  let geminiConnection: GeminiConnection | null = null;
  let streamSid: string | null = null;
  let callSid: string | null = null; // Track call SID for phone number lookup
  let sequenceNumber = 0;
  let mediaChunkCounter = 0;
  let startTimestamp: number | null = null;
  let audioBuffer: ExotelAudioBuffer | null = null;
  let startMessageReceived = false; // Track if we've received the "start" message from Exotel
  let totalAudioBytesSent = 0; // Track cumulative bytes for timestamp calculation
  let rawMessageCounter = 0; // Track raw messages for logging
  let testChunkSent = false; // Track if we've sent the test chunk
  let agentPreamblePrepended = false; // Pre-recorded intro PCM (once per call, on Exotel start)
  
  // Exotel alignment buffer: accumulates converted audio until we have aligned chunks
  // CRITICAL: Exotel requires chunks to be multiples of 320 bytes (20ms at 8kHz 16-bit PCM = 160 samples * 2 bytes)
  // We buffer here to ensure we only send perfectly aligned chunks to the pacer
  let exotelBuffer: Buffer = Buffer.alloc(0);
  
  // Audio pacing queue: stores aligned 8kHz 16-bit PCM audio bytes ready to send
  // This prevents "buffer flood" by releasing audio at real-time rate (16000 bytes/sec = 8000 samples/sec * 2 bytes/sample)
  let audioQueue: Buffer = Buffer.alloc(0);
  let isPacing = false; // Track if pacer is running
  let pacerInterval: NodeJS.Timeout | null = null; // Store interval ID for cleanup
  let geminiStreamClosed = false; // Track if Gemini stream has closed
  
  // Track all events received for debugging
  const eventsReceived: Array<{ event: string; messageNumber: number; timestamp: number }> = [];
  
  // Track connection time and first media message to detect in-progress streams
  const connectionStartTime = Date.now();
  let firstMediaMessageTime: number | null = null;
  let firstMediaChunkNumber: number | null = null;
  let streamInProgressDetected = false; // Flag to track if we detected an in-progress stream
  let startEventTimeout: NodeJS.Timeout | null = null;
  
  // Silence detection timer: sends audio_stream_end after silence period
  let silenceTimer: NodeJS.Timeout | null = null;
  let lastAudioReceivedTime: number | null = null;
  const SILENCE_TIMEOUT_MS = 750; // Send audio_stream_end after 750ms of silence (same as useGeminiNativeAudio)
  
  // Voicemail detection: timeout after agent finishes speaking
  let noResponseTimeout: NodeJS.Timeout | null = null;
  let agentFinishedSpeaking = false; // Track if agent has finished speaking
  const NO_RESPONSE_TIMEOUT_MS = 30000; // 30 seconds - terminate if no user response after agent speaks
  
  // Maximum call duration: prevent infinite sessions
  let maxCallDurationTimeout: NodeJS.Timeout | null = null;
  const MAX_CALL_DURATION_MS = 10 * 60 * 1000; // 10 minutes maximum call duration
  
  // Conversation tracking for call summary
  const conversationTranscript: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  let phoneNumber: string | null = extractedPhoneNumber || null; // Track phone number for summary storage (initialize from URL)
  let toPhoneNumber: string | null = null; // Track "To" phone number (called number)
  let fromPhoneNumber: string | null = null; // Track "From" (caller or outgoing line)
  let summaryGenerated = false; // Prevent duplicate summary generation
  let sessionEndedEventSent = false; // Ensure we emit at most one session_end analytics event
  /** Collected lead/customer data from send_collected_data tool (when agent has collectDataEnabled). */
  let collectedData: Record<string, unknown> | null = null;

  // API base URL for triggering call summary via HTTP (so summary runs in API process, not tied to socket lifecycle)
  let apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;
  if (!apiBaseUrl && (clientWs as any).upgradeReq) {
    const req = (clientWs as any).upgradeReq;
    const host = req.headers?.host || 'localhost:3000';
    const protocol = req.headers?.['x-forwarded-proto'] || (req.headers?.['x-forwarded-ssl'] === 'on' ? 'https' : 'http') || 'http';
    apiBaseUrl = `${protocol}://${host}`;
  }
  if (!apiBaseUrl) {
    apiBaseUrl = process.env.NODE_ENV === 'production' ? 'https://askable.gentic.in' : 'http://localhost:3000';
  }

  const triggerCallSummaryViaApi = async (payload: {
    sessionId: string;
    phoneNumber: string;
    toPhoneNumber?: string;
    transcript: Array<{ role: 'user' | 'assistant'; content: string }>;
    apiKey: string;
    duration?: number;
    agentId?: string;
    collectedData?: Record<string, unknown>;
    actionsTaken?: string[];
  }): Promise<void> => {
    const url = `${apiBaseUrl}/api/exotel/trigger-call-summary`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: payload.sessionId,
        phoneNumber: payload.phoneNumber,
        toPhoneNumber: payload.toPhoneNumber ?? undefined,
        transcript: payload.transcript,
        apiKey: payload.apiKey,
        duration: payload.duration,
        agentId: payload.agentId,
        collectedData: payload.collectedData ?? undefined,
        actionsTaken: payload.actionsTaken ?? undefined,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `HTTP ${res.status}`);
    }
  };

  /**
   * AS-WIDGET-2-2: Send sparse lifecycle analytics for Exotel calls using the shared
   * AskbWidgetAnalyticsEvent table. Best-effort only; failures are logged and ignored.
   */
  const sendExotelAnalyticsEvent = async (
    eventType: string,
    properties?: Record<string, unknown>,
  ): Promise<void> => {
    try {
      if (!currentSession?.siteId) {
        return;
      }
      const url = `${apiBaseUrl}/api/widget/analytics`;
      const body = {
        siteId: currentSession.siteId,
        sessionId: currentSession.sessionId,
        widgetType: 'exotel-call',
        eventType,
        properties: {
          ...(properties || {}),
          callDurationMs: startTimestamp ? Date.now() - startTimestamp : undefined,
          transcriptLength: conversationTranscript.length,
          hasUserInput: conversationTranscript.some((m) => m.role === 'user'),
          hasAssistantMessages: conversationTranscript.some((m) => m.role === 'assistant'),
        },
      };
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
      });
    } catch (error) {
      logger.debug('⚠️ [Exotel] Failed to send widget analytics event (ignored)', {
        eventType,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  // Emit a single session_end analytics event per call, regardless of how it ends.
  const sendSessionEndAnalytics = (reason: string) => {
    if (sessionEndedEventSent) return;
    sessionEndedEventSent = true;

    let resolutionStatus: string = 'completed';
    const reasonLower = reason.toLowerCase();
    if (reasonLower.includes('voicemail')) {
      resolutionStatus = 'voicemail_no_response';
    } else if (reasonLower.includes('no user response')) {
      resolutionStatus = 'no_response';
    } else if (reasonLower.includes('maximum call duration')) {
      resolutionStatus = 'max_duration';
    }

    void sendExotelAnalyticsEvent('session_end', {
      reason,
      resolutionStatus,
    });
  };

  // AS-W-2-6: After handoff decision, trigger call summary and close session cleanly so Exotel can invoke handoff-config post call completion.
  const triggerSummaryAndCloseHandoff = async (reason: string) => {
    summaryGenerated = true;
    let callPhoneNumber = phoneNumber;
    if (!callPhoneNumber && callSid) {
      try {
        const lookedUp = await getPhoneNumberFromCallSid(callSid);
        if (lookedUp) callPhoneNumber = normalizePhoneNumber(lookedUp);
      } catch (err) {
        logger.warn('⚠️ [Exotel] Handoff close: phone lookup failed', {
          error: err instanceof Error ? err.message : String(err),
          callSid,
        });
      }
    }
    if (!callPhoneNumber && (clientWs as any).url) {
      const urlPath = (clientWs as any).url.split('?')[0];
      const parts = urlPath.split('/');
      const fromIdx = parts.indexOf('from');
      if (fromIdx >= 0 && parts[fromIdx + 1]) {
        callPhoneNumber = normalizePhoneNumber(parts[fromIdx + 1]);
      }
    }
    if (currentSession?.apiKey && conversationTranscript.length > 0 && callPhoneNumber) {
      const callDuration = startTimestamp ? Date.now() - startTimestamp : undefined;
      try {
        await triggerCallSummaryViaApi({
          sessionId: currentSession.sessionId,
          phoneNumber: callPhoneNumber,
          toPhoneNumber: toPhoneNumber ?? undefined,
          transcript: conversationTranscript,
          apiKey: currentSession.apiKey,
          duration: callDuration,
          agentId: currentSession.siteId,
          collectedData: collectedData ?? undefined,
          actionsTaken: currentSession.handoffData?.workflowExecuted ?? undefined,
        });
        logger.info('📝 [Exotel] Call summary triggered after handoff decision', {
          sessionId: currentSession.sessionId,
          reason,
        });
      } catch (err) {
        logger.error('❌ [Exotel] Call summary failed after handoff decision', {
          error: err instanceof Error ? err.message : String(err),
          sessionId: currentSession?.sessionId,
        });
      }
    } else {
      logger.warn('⚠️ [Exotel] Skipping call summary on handoff close (missing phone or transcript)', {
        hasPhone: !!callPhoneNumber,
        transcriptLength: conversationTranscript.length,
        sessionId: currentSession?.sessionId,
      });
    }
    terminateCall(reason);
  };
  
  // Helper function to reset silence timer
  const resetSilenceTimer = () => {
    // Clear existing timer
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    
    // Update last audio received time
    lastAudioReceivedTime = Date.now();
    
    // Set new timer to send audio_stream_end after silence period
    if (geminiConnection && geminiConnection.isReady()) {
      silenceTimer = setTimeout(() => {
        const msSinceLastAudio = Date.now() - (lastAudioReceivedTime || 0);
        logger.debug('🔇 [Exotel] Silence detected, sending audio_stream_end to Gemini', {
          msSinceLastAudio,
          silenceTimeout: SILENCE_TIMEOUT_MS,
        });
        
        try {
          geminiConnection?.sendAudioStreamEnd();
          logger.info('✅ [Exotel] audio_stream_end sent to Gemini after silence', {
            msSinceLastAudio,
          });
        } catch (error) {
          logger.error('❌ [Exotel] Error sending audio_stream_end', {
            error: error instanceof Error ? error.message : String(error),
          });
        }
        
        silenceTimer = null;
      }, SILENCE_TIMEOUT_MS);
    }
  };
  
  // Helper function to terminate call gracefully
  const terminateCall = (reason: string) => {
    const callDuration = Date.now() - connectionStartTime;
    const hasUserInput = conversationTranscript.some((msg) => msg.role === 'user');
    logger.info('🛑 [Exotel] Terminating call', {
      reason,
      callDuration,
      agentFinishedSpeaking,
      hasUserInput,
    });

    // AS-WIDGET-2-2: session_end event for phone calls.
    sendSessionEndAnalytics(reason);

    // Clean up all timers
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (noResponseTimeout) {
      clearTimeout(noResponseTimeout);
      noResponseTimeout = null;
    }
    if (maxCallDurationTimeout) {
      clearTimeout(maxCallDurationTimeout);
      maxCallDurationTimeout = null;
    }
    
    // Close Gemini connection
    if (geminiConnection) {
      try {
        geminiConnection.close();
      } catch (error) {
        logger.error('❌ [Exotel] Error closing Gemini connection', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    
    // Close WebSocket connection
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.close(1000, reason);
    }
  };
  
  // Helper function to start no-response timeout after agent finishes speaking
  const startNoResponseTimeout = () => {
    // Clear existing timeout
    if (noResponseTimeout) {
      clearTimeout(noResponseTimeout);
      noResponseTimeout = null;
    }
    
    // Only start timeout if agent has finished speaking
    if (agentFinishedSpeaking) {
      logger.info('⏱️ [Exotel] Starting no-response timeout', {
        timeoutMs: NO_RESPONSE_TIMEOUT_MS,
        timeoutSeconds: NO_RESPONSE_TIMEOUT_MS / 1000,
      });
      
      noResponseTimeout = setTimeout(() => {
        logger.warn('⏰ [Exotel] No user response timeout expired - likely voicemail', {
          timeoutMs: NO_RESPONSE_TIMEOUT_MS,
          callDuration: Date.now() - connectionStartTime,
        });
        terminateCall('No user response - voicemail detected');
      }, NO_RESPONSE_TIMEOUT_MS);
    }
  };
  
  // Helper function to reset no-response timeout when user input is received
  const resetNoResponseTimeout = () => {
    if (noResponseTimeout) {
      clearTimeout(noResponseTimeout);
      noResponseTimeout = null;
      logger.debug('🔄 [Exotel] No-response timeout reset - user input received');
    }
    // Reset agent finished speaking flag since user responded
    agentFinishedSpeaking = false;
  };
  
  // Start maximum call duration timer
  logger.info('⏱️ [Exotel] Starting maximum call duration timer', {
    maxDurationMs: MAX_CALL_DURATION_MS,
    maxDurationMinutes: MAX_CALL_DURATION_MS / (60 * 1000),
  });
  
  maxCallDurationTimeout = setTimeout(() => {
    logger.warn('⏰ [Exotel] Maximum call duration exceeded - terminating call', {
      maxDurationMs: MAX_CALL_DURATION_MS,
      callDuration: Date.now() - connectionStartTime,
    });
    terminateCall('Maximum call duration exceeded');
  }, MAX_CALL_DURATION_MS);
  
  // Set a timeout to detect if we never receive a start event
  // If we receive media messages but no start event within 5 seconds, likely in-progress stream
  startEventTimeout = setTimeout(() => {
    if (!startMessageReceived && streamSid) {
      streamInProgressDetected = true;
      const timeSinceConnection = Date.now() - connectionStartTime;
      const timeSinceFirstMedia = firstMediaMessageTime 
        ? Date.now() - firstMediaMessageTime 
        : null;
      
      logger.warn('⚠️ [Exotel] DETECTED: Stream appears to be already in progress', {
        streamSid,
        timeSinceConnection,
        timeSinceFirstMedia,
        firstMediaChunkNumber,
        messageCount: rawMessageCounter,
        warning: 'No start event received - Exotel may treat us as passive monitor',
      });
    } else if (!startMessageReceived && !streamSid) {
      logger.warn('⚠️ [Exotel] No start event and no stream_sid received after 5 seconds', {
        messageCount: rawMessageCounter,
        timeSinceConnection: Date.now() - connectionStartTime,
      });
    }
  }, 5000); // 5 second timeout

  /**
   * Audio Pacer: Releases audio at real-time rate
   * CRITICAL: Exotel requires minimum 100ms of data per chunk to avoid network jitter
   * Chunks must be multiples of 20ms (320/640/960 bytes depending on sample rate)
   * This prevents "buffer flood" that causes Exotel to disconnect
   */
  const startPacing = () => {
    if (isPacing) {
      return; // Already running
    }
    
    isPacing = true;
    // Get chunk size constants for this sample rate
    const chunkConstants = getChunkSizeConstants(finalSampleRate);
    const MIN_CHUNK_SIZE = chunkConstants.minChunkSize; // 3200/6400/9600 bytes (100ms)
    const CHUNK_MULTIPLE = chunkConstants.chunkMultiple; // 320/640/960 bytes (20ms)
    const releaseInterval = 100; // ms - send every 100ms (matches chunk duration)
    const bytesPerSecond = finalSampleRate * 2; // samples/sec * 2 bytes/sample
    
    logger.info('🎚️ [Exotel] Starting audio pacer', {
      releaseInterval,
      minChunkSize: MIN_CHUNK_SIZE,
      chunkMultiple: CHUNK_MULTIPLE,
      sampleRate: finalSampleRate,
      rate: `${bytesPerSecond} bytes/sec (real-time for ${finalSampleRate}Hz 16-bit PCM)`,
      note: `Sending ${MIN_CHUNK_SIZE}+ byte chunks (100ms) every 100ms - meets Exotel minimum requirement to avoid jitter`,
    });
    logger.info('🎚️ [Exotel] Starting audio pacer', {
      releaseInterval,
      minChunkSize: MIN_CHUNK_SIZE,
      chunkMultiple: CHUNK_MULTIPLE,
      sampleRate: finalSampleRate,
    });
    
    pacerInterval = setInterval(() => {
      // Only send if we have streamSid and start message received
      if (!streamSid || !startMessageReceived) {
        // Log first few times we're waiting
        if (mediaChunkCounter < 3) {
          logger.debug('⏳ [Exotel] Pacer waiting for Exotel to be ready', {
            hasStreamSid: !!streamSid,
            startMessageReceived,
            queueLength: audioQueue.length,
          });
        }
        return; // Wait for Exotel to be ready
      }
      
      // CRITICAL: Exotel requires minimum chunk size to avoid network jitter
      // Only send if we have at least the minimum chunk size
      if (audioQueue.length >= MIN_CHUNK_SIZE) {
        // CRITICAL FIX: Send exactly MIN_CHUNK_SIZE (100ms) to match the 100ms interval
        // Sending more than 100ms every 100ms causes fast playback (e.g., 150ms every 100ms = 1.5x speed)
        // Always send exactly the minimum chunk size to ensure real-time playback
        const bytesToRelease = MIN_CHUNK_SIZE; // Exactly 100ms of audio
        
        const chunk = audioQueue.subarray(0, bytesToRelease);
        audioQueue = audioQueue.subarray(bytesToRelease);
        
        // Convert to base64 for Exotel
        const chunkBase64 = chunk.toString('base64');
        
        // Create media message with minimal structure (only payload)
        const mediaMessage: {
          event: 'media';
          sequence_number: string;
          stream_sid: string;
          media: {
            payload: string;
          };
        } = {
          event: 'media',
          sequence_number: sequenceNumber.toString(), // Must be string
          stream_sid: streamSid,
          media: {
            payload: chunkBase64, // Only payload - no chunk or timestamp
          },
        };
        
        // Increment sequence number for next packet
        sequenceNumber++;
        totalAudioBytesSent += bytesToRelease;
        mediaChunkCounter++;
        
        // Send to Exotel if WebSocket is open
        if (clientWs.readyState === WebSocket.OPEN) {
          try {
            const messageJson = JSON.stringify(mediaMessage);
            const payloadSize = chunkBase64.length;
            const payloadPreview = chunkBase64.substring(0, 50) + '...';
            const durationMs = Math.floor((bytesToRelease / (finalSampleRate * 2)) * 1000); // samples/sec * 2 bytes/sample
            const playbackSpeed = durationMs / releaseInterval;
            
            // Log detailed message structure for first 5 chunks, then summary every 50th
            if (mediaChunkCounter <= 5) {
              logger.info('🔍 [Sample Rate Debug] SENDING AUDIO CHUNK - Detailed Analysis', {
                chunk: mediaChunkCounter,
                sampleRateInfo: {
                  usingSampleRate: finalSampleRate,
                  chunkSizeBytes: bytesToRelease,
                  chunkSizeSamples: bytesToRelease / 2,
                  expectedDurationMs: durationMs,
                  pacerIntervalMs: releaseInterval,
                  playbackSpeed: playbackSpeed.toFixed(3) + 'x',
                  speedStatus: playbackSpeed === 1.0 ? '✅ REAL-TIME' : playbackSpeed > 1.0 ? '⚠️ TOO FAST' : '⚠️ TOO SLOW',
                },
                audioDetails: {
                  chunkSize: bytesToRelease,
                  payloadBase64Length: payloadSize,
                  format: `${finalSampleRate}Hz 16-bit PCM (raw/slin)`,
                  durationMs,
                  meetsMinimum: bytesToRelease >= MIN_CHUNK_SIZE ? '✅' : '❌',
                  isMultipleOfChunkSize: (bytesToRelease % CHUNK_MULTIPLE === 0) ? '✅' : '❌',
                },
                queueStatus: {
                  queueLength: audioQueue.length,
                  queueDurationMs: Math.floor((audioQueue.length / (finalSampleRate * 2)) * 1000), // samples/sec * 2 bytes/sample
                },
                sequenceNumber: sequenceNumber - 1,
                totalAudioBytesSent,
                rate: `${bytesToRelease} bytes every ${releaseInterval}ms (${durationMs}ms of audio)`,
                playbackSpeed: playbackSpeed === 1.0 ? '✅ 1.0x (real-time)' : `⚠️ ${playbackSpeed.toFixed(2)}x speed`,
                fullMessageLength: messageJson.length,
              });
              logger.debug('📤 [Exotel] SENDING AUDIO CHUNK TO EXOTEL', {
                chunk: mediaChunkCounter,
                messageStructure: {
                  event: mediaMessage.event,
                  sequence_number: mediaMessage.sequence_number,
                  stream_sid: mediaMessage.stream_sid,
                  media: {
                    payload: `[base64: ${payloadSize} chars, ${bytesToRelease} bytes raw]`,
                    payloadPreview: payloadPreview,
                  },
                },
                audioDetails: {
                  chunkSize: bytesToRelease,
                  payloadBase64Length: payloadSize,
                  format: `${finalSampleRate}Hz 16-bit PCM (raw/slin)`,
                  durationMs,
                  meetsMinimum: bytesToRelease >= MIN_CHUNK_SIZE ? '✅' : '❌',
                  isMultipleOfChunkSize: (bytesToRelease % CHUNK_MULTIPLE === 0) ? '✅' : '❌',
                },
                queueStatus: {
                  queueLength: audioQueue.length,
                  queueDurationMs: Math.floor((audioQueue.length / (finalSampleRate * 2)) * 1000), // samples/sec * 2 bytes/sample
                },
                sequenceNumber: sequenceNumber - 1,
                totalAudioBytesSent,
                rate: `${bytesToRelease} bytes every ${releaseInterval}ms (${durationMs}ms of audio)`,
                playbackSpeed: playbackSpeed === 1.0 ? '✅ 1.0x (real-time)' : `⚠️ ${playbackSpeed.toFixed(2)}x speed`,
                fullMessageLength: messageJson.length,
              });
            } else if (mediaChunkCounter <= 20 || mediaChunkCounter % 50 === 0) {
              logger.debug('📤 [Exotel] Paced audio chunk sent', {
                chunk: mediaChunkCounter,
                chunkSize: bytesToRelease,
                durationMs,
                sequenceNumber: sequenceNumber - 1,
                queueLength: audioQueue.length,
                queueDurationMs: Math.floor((audioQueue.length / (finalSampleRate * 2)) * 1000), // samples/sec * 2 bytes/sample
                rate: `${bytesToRelease} bytes every ${releaseInterval}ms (${durationMs}ms of audio)`,
                playbackSpeed: durationMs === releaseInterval ? '✅ 1.0x (real-time)' : `⚠️ ${(durationMs/releaseInterval).toFixed(2)}x speed`,
                totalAudioBytesSent,
                format: `${finalSampleRate}Hz 16-bit PCM (raw/slin)`,
                meetsMinimum: bytesToRelease >= MIN_CHUNK_SIZE ? '✅' : '❌',
              });
            }
            
            clientWs.send(messageJson, (error) => {
              if (error) {
                logger.error('❌ [Exotel] Error sending paced audio chunk', {
                  error: error.message,
                  sequenceNumber: sequenceNumber - 1,
                  chunk: mediaChunkCounter,
                });
              } else if (mediaChunkCounter <= 5) {
                logger.debug('✅ [Exotel] Audio chunk sent successfully', {
                  chunk: mediaChunkCounter,
                  sequenceNumber: sequenceNumber - 1,
                  chunkSize: bytesToRelease,
                });
              }
            });
          } catch (error) {
            logger.error('❌ [Exotel] Exception sending paced audio chunk', {
              error: error instanceof Error ? error.message : String(error),
              sequenceNumber: sequenceNumber - 1,
            });
          }
        }
      } else if (geminiStreamClosed && audioQueue.length === 0) {
        // Stop pacer if Gemini is done and buffer is empty
        logger.info('🛑 [Exotel] Stopping audio pacer - Gemini closed and queue empty', {
          totalChunksSent: mediaChunkCounter,
          totalBytesSent: totalAudioBytesSent,
        });
        logger.info('🛑 [Exotel] Stopping audio pacer - Gemini closed and queue empty');
        if (pacerInterval) {
          clearInterval(pacerInterval);
          pacerInterval = null;
        }
        isPacing = false;
      }
    }, releaseInterval);
  };

  /** Prepend aligned preamble PCM to the outbound queue so it plays before Gemini audio */
  const prependAgentPreambleIfNeeded = () => {
    if (agentPreamblePrepended) return;
    if (!streamSid || !startMessageReceived || clientWs.readyState !== WebSocket.OPEN) {
      return;
    }
    const businessPhone =
      resolveBusinessLinePhone({
        provider: telephonyProvider,
        from: fromPhoneNumber || extractedPhoneNumber,
        to: toPhoneNumber,
      }) ||
      currentSession?.preambleBusinessPhone ||
      null;
    const prepared = prepareAgentPreamblePcm({
      provider: telephonyProvider,
      businessPhone,
      callerPhone: phoneNumber || extractedPhoneNumber || null,
      sessionVariant: currentSession?.preambleVariant ?? null,
      targetSampleRate: finalSampleRate,
    });
    if (!prepared || prepared.pcm.length === 0) return;
    let pcm = alignPcmForExotelPreamble(prepared.pcm, finalSampleRate);
    if (pcm.length === 0) {
      logger.warn('⚠️ [Exotel] Agent preamble aligned to empty — skipping intro');
      return;
    }
    agentPreamblePrepended = true;
    audioQueue = Buffer.concat([pcm, audioQueue]);
    const approxMs = Math.floor((pcm.length / (finalSampleRate * 2)) * 1000);
    logger.info('📢 [Exotel] Prepended agent preamble to outbound queue', {
      bytes: pcm.length,
      approxMs,
      sampleRateHz: finalSampleRate,
      preambleVariant: prepared.variant,
      preambleNativeRateHz: prepared.nativeSampleRate,
      telephonyProvider,
      businessPhone: businessPhone || undefined,
    });
    const chunkConstants = getChunkSizeConstants(finalSampleRate);
    if (!isPacing && audioQueue.length >= chunkConstants.minChunkSize) {
      startPacing();
    }
  };

  // Helper to initialize Gemini connection
  let turnIngressAt: number | null = null;

  const initializeGeminiConnection = (sessionInfo: SessionInfo) => {
    logger.info('🔗 [Exotel] Initializing Gemini connection', {
      sessionId: sessionInfo.sessionId,
      siteId: sessionInfo.siteId,
    });
    
    if (geminiConnection) {
      geminiConnection.close();
    }
    
    // Initialize audio buffer for chunking with sample rate
    if (!audioBuffer) {
      audioBuffer = new ExotelAudioBuffer(finalSampleRate);
    }
    
    geminiConnection = createGeminiConnection(sessionInfo, {
    onAudioReceived: (audioData: string, mimeType: string) => {
      if (turnIngressAt != null) {
        PERF.measure('telephony.tel.first_agent_audio.ms', 'end', {
          sessionId: sessionInfo.sessionId,
          siteId: sessionInfo.siteId,
        });
        turnIngressAt = null;
      }
      // Agent is speaking - cancel no-response timeout if it's running
      if (noResponseTimeout) {
        clearTimeout(noResponseTimeout);
        noResponseTimeout = null;
        agentFinishedSpeaking = false; // Agent is speaking again
        logger.debug('🔄 [Exotel] No-response timeout cancelled - agent is speaking');
      }
      
      // Log ALL audio received from Gemini to track if it's working
      logger.debug('🎵 [Exotel] Audio received from Gemini', {
        audioDataLength: audioData.length,
        mimeType,
        hasStreamSid: !!streamSid,
        startMessageReceived,
        streamSid: streamSid || 'null',
        mediaChunkCounter,
      });
      logger.info('🎵 [Exotel] Audio received from Gemini', {
        audioDataLength: audioData.length,
        mimeType,
        hasStreamSid: !!streamSid,
        startMessageReceived,
      });
      
      try {
        // Log if we don't have streamSid yet (indicates timing issue)
        if (!streamSid || !startMessageReceived) {
          logger.warn('⚠️ [Exotel] Audio received from Gemini but cannot send - waiting for Exotel start message', {
            hasStreamSid: !!streamSid,
            startMessageReceived,
            audioDataLength: audioData.length,
          });
          logger.warn('⚠️ [Exotel] Audio received from Gemini but cannot send - waiting for Exotel start message', {
            hasStreamSid: !!streamSid,
            startMessageReceived,
            audioDataLength: audioData.length,
          });
        }
        
        // Parse mimeType to get sample rate
        const mimeTypeMatch = mimeType.match(/rate=(\d+)/);
        const inputSampleRate = mimeTypeMatch ? parseInt(mimeTypeMatch[1], 10) : 24000;
        
        // CRITICAL: Buffer expects 24kHz 16-bit PCM input
        // We add Gemini's audio directly to buffer, then convert chunks to 8kHz 16-bit PCM before sending
        let pcmAudio: string;
        if (inputSampleRate === 24000) {
          // Already 24kHz PCM - add directly to buffer
          pcmAudio = audioData;
        } else if (inputSampleRate === 16000) {
          // Upsample 16kHz to 24kHz for buffer (buffer expects 24kHz)
          const audioDataBuffer = Buffer.from(audioData, 'base64');
          const inputSamples = new Int16Array(audioDataBuffer.buffer);
          // Upsample by 1.5x: 16kHz -> 24kHz (repeat every 2nd sample)
          const outputSamples = new Int16Array(Math.floor(inputSamples.length * 1.5));
          for (let i = 0; i < inputSamples.length; i++) {
            outputSamples[Math.floor(i * 1.5)] = inputSamples[i];
            if (i < inputSamples.length - 1) {
              // Interpolate
              outputSamples[Math.floor(i * 1.5) + 1] = Math.floor((inputSamples[i] + inputSamples[i + 1]) / 2);
            }
          }
          pcmAudio = Buffer.from(outputSamples.buffer).toString('base64');
        } else {
          logger.warn('⚠️ [Exotel] Unexpected sample rate from Gemini', {
            sampleRate: inputSampleRate,
            usingOriginal: true,
          });
          pcmAudio = audioData;
        }
        
        // Add 24kHz PCM to buffer (buffer expects this format)
        if (!audioBuffer) {
          logger.error('❌ [Exotel] Audio buffer not initialized');
          return;
        }
        
        // Log first few audio chunks received from Gemini
        if (mediaChunkCounter === 0) {
          logger.info('🎵 [Exotel] First audio received from Gemini', {
            audioDataLength: audioData.length,
            inputSampleRate,
            pcmAudioLength: pcmAudio.length,
            hasStreamSid: !!streamSid,
            startMessageReceived,
          });
        }
        
        const chunks = audioBuffer.addAudio(pcmAudio); // Add 24kHz PCM to buffer
        
        // Log buffer state - especially when no chunks are returned (buffer accumulating)
        if (chunks.length > 0) {
          logger.debug('🔄 [Exotel] Processing chunks from buffer', {
            chunkCount: chunks.length,
            hasStreamSid: !!streamSid,
            streamSid: streamSid || 'null',
            startMessageReceived,
            mediaChunkCounter,
          });
        } else {
          // Log when audio is added but buffer doesn't have enough to send yet
          // Only log first few and then every 10th to avoid spam
          if (mediaChunkCounter < 5 || mediaChunkCounter % 10 === 0) {
            const bufferInfo = (audioBuffer as any).buffer;
            const bufferLength = bufferInfo ? bufferInfo.length : 0;
            const chunkConstants = getChunkSizeConstants(finalSampleRate);
            const minRequired = chunkConstants.minChunkSizeInput;
            const progress = bufferLength >= minRequired ? '✅ Ready' : `${bufferLength}/${minRequired} bytes (${Math.round((bufferLength / minRequired) * 100)}%)`;
            logger.debug('📦 [Exotel] Audio added to buffer (waiting for more data)', {
              audioDataLength: pcmAudio.length,
              bufferLength,
              minRequired,
              progress,
              mediaChunkCounter,
            });
          }
        }
        
        for (const chunk of chunks) {
        // Convert from 24kHz 16-bit PCM (from buffer) to target sample rate 16-bit PCM (Exotel requirement)
        // This is the critical step - Exotel requires 8/16/24 kHz 16-bit PCM (raw/slin), not 24kHz PCM
        const inputChunkSize = Buffer.from(chunk, 'base64').length;
        const convertedChunk = resampleAudio24kToTarget(chunk, finalSampleRate); // Convert 24kHz PCM → target rate PCM
        
        // Validate base64 payload is valid
        let chunkBuffer: Buffer;
        try {
          chunkBuffer = Buffer.from(convertedChunk, 'base64');
        } catch (error) {
          logger.error('❌ [Exotel] Invalid base64 payload in converted chunk', {
            error: error instanceof Error ? error.message : String(error),
            chunkLength: convertedChunk.length,
          });
          continue;
        }
        
        const chunkSize = chunkBuffer.length; // This is now the OUTPUT size (target sample rate 16-bit PCM)
        
        // Get chunk size constants for this sample rate
        const chunkConstants = getChunkSizeConstants(finalSampleRate);
        
        // Log conversion for first few chunks
        if (mediaChunkCounter < 3) {
          logger.debug('🔄 [Exotel] Chunk converted for Exotel', {
            chunk: mediaChunkCounter + 1,
            inputSize: inputChunkSize,
            inputFormat: '24kHz 16-bit PCM',
            outputSize: chunkSize,
            outputFormat: `${finalSampleRate}Hz 16-bit PCM (raw/slin)`,
            sizeRatio: (inputChunkSize / chunkSize).toFixed(2) + 'x',
          });
        }
        
        // Validate audio data is not empty
        if (chunkSize === 0) {
          logger.warn('⚠️ [Exotel] Empty converted chunk, skipping', {
            chunkIndex: chunks.indexOf(chunk),
          });
          continue;
        }
        
        // Verify converted chunk meets Exotel requirements:
        // 1. Must be multiple of chunk size (320/640/960 bytes) - prevents 20ms waits and audio gaps
        // 2. Maximum: 100k bytes - prevents timeouts
        const chunkMultiple = chunkConstants.chunkMultiple;
        if (chunkSize < chunkMultiple) {
          logger.warn('⚠️ [Exotel] Converted chunk too small (less than 20ms)', {
            chunkSize,
            chunkMultiple,
            sampleRate: finalSampleRate,
            note: `Chunks must be at least ${chunkMultiple} bytes (20ms at ${finalSampleRate}Hz 16-bit PCM)`,
          });
          continue;
        }
        
        if (chunkSize > chunkConstants.maxChunkSize) {
          logger.error('❌ [Exotel] Converted chunk too large (may cause timeouts)', {
            chunkSize,
            maxAllowed: chunkConstants.maxChunkSize,
            excess: chunkSize - chunkConstants.maxChunkSize,
          });
          continue;
        }
        
        // CRITICAL: Buffer alignment strategy
        // Exotel requires chunks to be multiples of 20ms (320/640/960 bytes depending on sample rate)
        // We accumulate converted audio in exotelBuffer and only transfer
        // aligned chunks (multiples of chunk size) to the pacer queue
        
        // Add converted audio to alignment buffer
        exotelBuffer = Buffer.concat([exotelBuffer, chunkBuffer]);
        
        // Exotel requirements: minimum 100ms of data and must be multiple of 20ms chunk size
        const CHUNK_MULTIPLE = chunkConstants.chunkMultiple; // 320/640/960 bytes (20ms)
        const MIN_SEND_SIZE = chunkConstants.minChunkSize; // 3200/6400/9600 bytes (100ms)
        
        // Only transfer to pacer queue if we have at least 3.2k bytes
        if (exotelBuffer.length >= MIN_SEND_SIZE) {
          // Calculate how much we can send (the largest multiple of 320 available)
          const sendableLength = Math.floor(exotelBuffer.length / CHUNK_MULTIPLE) * CHUNK_MULTIPLE;
          
          // Extract aligned chunk(s) to send
          const dataToSend = exotelBuffer.slice(0, sendableLength);
          exotelBuffer = exotelBuffer.slice(sendableLength); // Keep remainder in buffer
          
          // Transfer aligned chunk(s) to pacer queue
          audioQueue = Buffer.concat([audioQueue, dataToSend]);
          
          // Log alignment transfer (first few and then every 10th)
          if (mediaChunkCounter < 5 || mediaChunkCounter % 10 === 0) {
            logger.debug('📦 [Exotel] Aligned audio transferred to pacer', {
              transferredSize: dataToSend.length,
              alignedChunks: sendableLength / CHUNK_MULTIPLE,
              remainingInBuffer: exotelBuffer.length,
              pacerQueueLength: audioQueue.length,
              note: `Sent ${sendableLength} bytes (${sendableLength / CHUNK_MULTIPLE} × ${CHUNK_MULTIPLE}-byte chunks), kept ${exotelBuffer.length} bytes in buffer`,
            });
          }
          
          // Start pacer if not already running
          if (!isPacing) {
            logger.info('🚀 [Exotel] Starting pacer - first aligned audio chunk ready', {
              alignedChunkSize: dataToSend.length,
              queueLength: audioQueue.length,
              queueDurationMs: Math.floor((audioQueue.length / (finalSampleRate * 2)) * 1000),
            });
            startPacing();
          }
        } else {
          // Buffer is accumulating but not yet at minimum size
          // Log first few and then every 10th to track progress
          if (mediaChunkCounter < 5 || mediaChunkCounter % 10 === 0) {
            logger.debug('📥 [Exotel] Audio buffered (waiting for alignment)', {
              convertedChunkSize: chunkSize,
              bufferLength: exotelBuffer.length,
              minRequired: MIN_SEND_SIZE,
              progress: `${exotelBuffer.length}/${MIN_SEND_SIZE} bytes (${Math.round((exotelBuffer.length / MIN_SEND_SIZE) * 100)}%)`,
              note: `Accumulating until we have ${MIN_SEND_SIZE}+ bytes (100ms) aligned to ${CHUNK_MULTIPLE}-byte boundaries (20ms chunks)`,
            });
          }
        }
        }
      } catch (error) {
        logger.error('❌ [Exotel] Error in onAudioReceived callback', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
    onTextReceived: (text: string) => {
      if (text && text.trim()) {
        const trimmed = text.trim();
        logger.info('💬 [Exotel] Assistant transcript', {
          textLength: trimmed.length,
          textPreview: trimmed.slice(0, 160),
          sessionId: currentSession?.sessionId,
        });
        sendTelephonyTranscriptToClient(clientWs, 'assistant', trimmed);
        conversationTranscript.push({
          role: 'assistant',
          content: trimmed,
        });
        logger.debug('📝 [Exotel] Added assistant message to transcript', {
          textLength: trimmed.length,
          transcriptLength: conversationTranscript.length,
        });
      }
    },
    onUserInput: (text: string) => {
      if (text && text.trim()) {
        const trimmed = text.trim();
        logger.info('🎤 [Exotel] User transcript', {
          textLength: trimmed.length,
          textPreview: trimmed.slice(0, 160),
          sessionId: currentSession?.sessionId,
        });
        sendTelephonyTranscriptToClient(clientWs, 'user', trimmed);
        conversationTranscript.push({
          role: 'user',
          content: trimmed,
        });
        logger.debug('📝 [Exotel] Added user message to transcript', {
          textLength: trimmed.length,
          transcriptLength: conversationTranscript.length,
        });

        // Reset no-response timeout since user is responding
        resetNoResponseTimeout();
      }
    },
    onTurnComplete: () => {
      // Agent has finished speaking - start no-response timeout
      logger.info('✅ [Exotel] Agent turn completed - waiting for user response', {
        callDuration: Date.now() - connectionStartTime,
      });
      
      agentFinishedSpeaking = true;
      startNoResponseTimeout();
    },
    onInterrupted: () => {
      logger.info('🛑 [Exotel] Audio interrupted');
      
      if (audioBuffer) {
        audioBuffer.clear();
      }
      
      if (streamSid && clientWs.readyState === WebSocket.OPEN) {
        const clearMessage: ExotelOutgoingClearMessage = {
          event: 'clear',
          stream_sid: streamSid,
        };
        clientWs.send(JSON.stringify(clearMessage));
      }
    },
    onError: (error: Error) => {
      logger.error('❌ [Exotel] Gemini connection error', {
        error: error.message,
        streamSid,
      });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
    onToolCall: async (functionCalls: GeminiFunctionCall[]): Promise<GeminiFunctionResponse[]> => {
      logger.info('🔧 [Exotel] Tool call execution started', {
        sessionId: currentSession?.sessionId,
        count: functionCalls.length,
        toolNames: functionCalls.map((fc) => fc.name),
      });
      const responses: GeminiFunctionResponse[] = [];
      for (const fc of functionCalls) {
        const argsKeys = fc.args && typeof fc.args === 'object' ? Object.keys(fc.args) : [];
        const argsValues = formatToolCallArgsForLog(
          fc.args && typeof fc.args === 'object' ? (fc.args as Record<string, unknown>) : undefined
        );
        logger.debug('🔧 [Exotel] Executing tool', {
          sessionId: currentSession?.sessionId,
          toolCallId: fc.id,
          toolName: fc.name,
          argsKeys,
          argsValues,
        });
        if (fc.name === 'send_collected_data' && fc.args) {
          collectedData = { ...(collectedData ?? {}), ...fc.args } as Record<string, unknown>;
          const storedValues = formatToolCallArgsForLog(collectedData);
          logger.info('📋 [Exotel] send_collected_data executed: collected data stored', {
            sessionId: currentSession?.sessionId,
            keys: Object.keys(collectedData),
            argsValues: storedValues,
            otherDataLength: typeof collectedData.otherData === 'string' ? collectedData.otherData.length : undefined,
          });
          responses.push({ id: fc.id, name: fc.name, response: { success: true } });
        } else if (fc.name === 'request_sales_callback' && currentSession?.enableHandoff && currentSession.handoffConfig?.handoffPhoneNumbers?.length && fc.args) {
          const args = fc.args as { phone?: string; name?: string };
          const rawPhone = typeof args.phone === 'string' ? args.phone.trim() : '';
          if (!rawPhone) {
            responses.push({ id: fc.id, name: fc.name, response: { success: false, error: 'Phone number is required' } });
          } else {
            try {
              const { formatPhoneToE164 } = await import('@/lib/phone');
              const customerPhone = formatPhoneToE164(rawPhone) || rawPhone;
              const salesPhoneRaw = currentSession.handoffConfig!.handoffPhoneNumbers![0];
              const salesPhone = formatPhoneToE164(salesPhoneRaw) || salesPhoneRaw;
              const { actionDescription } = await runInitiateSalesCallbackWorkflow({
                customerPhone,
                salesPhone,
                tenantId: currentSession.siteId,
                userId: 'system',
                handoffConfig: currentSession.handoffConfig,
                context: { name: args.name, sessionId: currentSession.sessionId, agentId: currentSession.siteId },
              });
              const updated = await updateSession(currentSession.sessionId, {
                handoffData: {
                  workflowExecuted: [...(currentSession.handoffData?.workflowExecuted ?? []), actionDescription],
                  outcome: 'handoff',
                },
              });
              if (updated) currentSession = updated;
              logger.info('📞 [Exotel] request_sales_callback executed: sales callback initiated', {
                sessionId: currentSession?.sessionId,
                customerPhone: customerPhone.substring(0, 6) + '…',
                salesPhone: salesPhone.substring(0, 6) + '…',
              });
              responses.push({ id: fc.id, name: fc.name, response: { success: true, message: 'Callback initiated. The customer will receive a call shortly.' } });
            } catch (err) {
              logger.error('📞 [Exotel] request_sales_callback failed', {
                error: err instanceof Error ? err.message : String(err),
                sessionId: currentSession?.sessionId,
              });
              responses.push({ id: fc.id, name: fc.name, response: { success: false, error: err instanceof Error ? err.message : 'Failed to initiate callback' } });
            }
          }
        } else if (fc.name === 'transfer_to_agent' && currentSession?.enableHandoff) {
          const args = (fc.args || {}) as {
            summary?: string;
            qualifyingResults?: Record<string, string>;
          };
          const summary = typeof args.summary === 'string' ? args.summary.trim() : undefined;
          const qualifyingResults =
            args.qualifyingResults && typeof args.qualifyingResults === 'object'
              ? Object.fromEntries(
                  Object.entries(args.qualifyingResults).filter(
                    ([, v]) => typeof v === 'string' && v.trim().length > 0,
                  ) as [string, string][],
                )
              : undefined;
          try {
            const updated = await updateSession(currentSession.sessionId, {
              handoffData: {
                outcome: 'handoff',
                workflowExecuted: [...(currentSession.handoffData?.workflowExecuted ?? []), 'Transferred to agent'],
                ...(summary && { handoffSummary: summary }),
                ...(qualifyingResults && Object.keys(qualifyingResults).length > 0
                  ? { qualifyingResults }
                  : {}),
              },
            });
            if (updated) currentSession = updated;

            // Twilio Media Stream: Call Update to Dial+whisper before closing AI leg.
            // Exotel: post-VoiceBot flow polls /api/exotel/handoff-config after we close.
            if (telephonyProvider === 'twilio' && callSid && currentSession) {
              const salesPhoneRaw = currentSession.handoffConfig?.handoffPhoneNumbers?.[0];
              if (salesPhoneRaw) {
                const whisperText = buildWhisperText(
                  currentSession.handoffData?.handoffSummary ?? summary,
                  currentSession.handoffData?.qualifyingResults ?? qualifyingResults,
                );
                const transferResult = await getTwilioHandoffAdapter().executeWarmTransfer?.({
                  callSid,
                  sessionId: currentSession.sessionId,
                  siteId: currentSession.siteId,
                  salesPhoneE164: salesPhoneRaw,
                  whisperText,
                });
                if (transferResult && !transferResult.ok) {
                  logger.error('📞 [Twilio] warm transfer Call Update failed', {
                    error: transferResult.error,
                    sessionId: currentSession.sessionId,
                    callSid,
                  });
                } else {
                  logger.info('📞 [Twilio] warm transfer Call Update requested', {
                    sessionId: currentSession.sessionId,
                    callSid,
                  });
                }
              }
            }

            logger.info('📞 [Exotel] transfer_to_agent executed: handoff outcome set, will trigger summary and close', {
              sessionId: currentSession?.sessionId,
              hasSummary: !!summary,
              telephonyProvider,
            });
            responses.push({ id: fc.id, name: fc.name, response: { success: true, message: 'Transfer to agent recorded. Connecting you now.' } });
            setImmediate(() => triggerSummaryAndCloseHandoff('Handoff: transfer to agent'));
          } catch (err) {
            logger.error('📞 [Exotel] transfer_to_agent failed', {
              error: err instanceof Error ? err.message : String(err),
              sessionId: currentSession?.sessionId,
            });
            responses.push({ id: fc.id, name: fc.name, response: { success: false, error: err instanceof Error ? err.message : 'Failed to set transfer' } });
          }
        } else if (fc.name === 'decline_handoff' && currentSession?.enableHandoff) {
          try {
            const updated = await updateSession(currentSession.sessionId, {
              handoffData: {
                outcome: 'no_handoff',
                workflowExecuted: [...(currentSession.handoffData?.workflowExecuted ?? []), 'Handoff declined'],
              },
            });
            if (updated) currentSession = updated;
            logger.info('📞 [Exotel] decline_handoff executed: no handoff outcome set, will trigger summary and close', {
              sessionId: currentSession?.sessionId,
            });
            responses.push({ id: fc.id, name: fc.name, response: { success: true, message: 'No handoff recorded. Call will end without transfer.' } });
            setImmediate(() => triggerSummaryAndCloseHandoff('Handoff: declined'));
          } catch (err) {
            logger.error('📞 [Exotel] decline_handoff failed', {
              error: err instanceof Error ? err.message : String(err),
              sessionId: currentSession?.sessionId,
            });
            responses.push({ id: fc.id, name: fc.name, response: { success: false, error: err instanceof Error ? err.message : 'Failed to set no handoff' } });
          }
        } else if (
          currentSession?.enableWorkflowTools &&
          currentSession.tenantId &&
          isWorkflowToolName(fc.name)
        ) {
          const workflowResponse = await handleWorkflowToolCall(fc, {
            sessionId: currentSession.sessionId,
            tenantId: currentSession.tenantId,
            agentId: currentSession.siteId,
            userId: currentSession.fingerprint,
          });
          if (workflowResponse) {
            responses.push(workflowResponse);
          }
        } else if (currentSession?.enableEcommerce && currentSession.eCommerceConfig?.shopifyUrl) {
          // Handle e-commerce tools
          const ecommerceResponse = await handleEcommerceToolCall(fc, {
            sessionId: currentSession.sessionId,
            tenantId: currentSession.siteId, // Using siteId as tenantId
            userId: 'system', // TODO: Get actual userId from session/agent config
            shopifyUrl: currentSession.eCommerceConfig.shopifyUrl,
            storefrontAccessToken: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN, // Optional: only needed for product search
          });
          if (ecommerceResponse) {
            responses.push(ecommerceResponse);
          } else {
            logger.warn('🔧 [Exotel] E-commerce tool call returned null', {
              sessionId: currentSession?.sessionId,
              toolName: fc.name,
            });
            responses.push({
              id: fc.id,
              name: fc.name,
              response: { success: false, error: 'E-commerce tool handler returned null' },
            });
          }
        } else {
          logger.warn('🔧 [Exotel] Tool not supported', {
            sessionId: currentSession?.sessionId,
            toolName: fc.name,
            toolCallId: fc.id,
          });
          responses.push({
            id: fc.id,
            name: fc.name,
            response: { success: false, error: 'Unknown or unsupported tool' },
          });
        }
      }
      logger.info('🔧 [Exotel] Tool call execution completed', {
        sessionId: currentSession?.sessionId,
        responseCount: responses.length,
        results: responses.map((r) => ({ name: r.name, success: (r.response as any)?.success === true })),
      });
      return responses;
    },
    onClose: () => {
      logger.info('🔌 [Exotel] Gemini connection closed');
      geminiStreamClosed = true; // Mark Gemini stream as closed so pacer can stop when queue is empty
      logger.info('🛑 [Exotel] Gemini stream closed - pacer will stop when queue is empty', {
        queueLength: audioQueue.length,
        queueDurationMs: Math.floor((audioQueue.length / (8000 * 2)) * 1000), // 8000 samples/sec * 2 bytes/sample
      });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
    });
  };

  // Log enabled tools and configs from session (for debugging)
  const logEnabledToolsAndConfig = (s: SessionInfo) => {
    const enabledTools: string[] = [];
    if (s.collectDataEnabled) enabledTools.push('send_collected_data');
    if (s.enableHandoff && s.handoffConfig?.handoffPhoneNumbers?.length) {
      enabledTools.push('request_sales_callback', 'transfer_to_agent', 'decline_handoff');
    }
    if (s.enableEcommerce && s.eCommerceConfig?.shopifyUrl) {
      enabledTools.push('ecommerce (search_products, add_to_cart, begin_checkout, etc.)');
    }
    if (s.enableWorkflowTools && s.tenantId) {
      enabledTools.push('workflows (start_workflow, schedule_workflow, list_scheduled_tasks)');
    }
    logger.info('🔧 [Exotel] Enabled tools and config', {
      sessionId: s.sessionId,
      siteId: s.siteId,
      enabledTools: enabledTools.length ? enabledTools : ['none'],
      handoff: {
        enabled: !!s.enableHandoff,
        handoffNumbersCount: s.handoffConfig?.handoffPhoneNumbers?.length ?? 0,
        hasQualificationConfig: !!(s.handoffConfig?.qualificationConfig?.questions?.length || s.handoffConfig?.qualificationConfig?.guidelines),
      },
      ecommerce: {
        enabled: !!s.enableEcommerce,
        hasShopifyUrl: !!s.eCommerceConfig?.shopifyUrl,
        searchProducts: !!s.eCommerceConfig?.enableSearchProducts,
        addToCart: !!s.eCommerceConfig?.enableAddToCart,
        beginCheckout: !!s.eCommerceConfig?.enableBeginCheckout,
      },
      collectDataEnabled: !!s.collectDataEnabled,
    });
  };

  // Initialize connection if session is available
  if (currentSession) {
    logger.info('✅ [Exotel] Session available at connection start, initializing Gemini', {
      sessionId: currentSession.sessionId,
      siteId: currentSession.siteId,
    });
    logEnabledToolsAndConfig(currentSession);
    try {
      initializeGeminiConnection(currentSession);
    } catch (error) {
      logger.error('❌ [Exotel] Error initializing Gemini connection', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    logger.warn('⚠️ [Exotel] No session at connection start - will wait for start event or create from custom parameters', {
      note: 'If connecting to in-progress stream, session may need to be created from start event custom parameters',
    });
    logger.warn('⚠️ [Exotel] No session at connection start - will wait for start event');
  }

  // Handle messages from Exotel
  logger.info('📡 [Exotel] Message handler registered, waiting for Exotel messages');
  logger.info('📡 [Exotel] Message handler registered, waiting for Exotel messages');
  
  clientWs.on('message', async (data: WebSocket.Data) => {
    rawMessageCounter++;
    const rawData = data.toString();
    const messageTimestamp = Date.now();
    
    // Only log raw messages for non-media events to reduce spam
    // Media messages are logged separately when processed
    const isMediaEvent = rawData.includes('"event":"media"');
    if (!isMediaEvent) {
      logger.debug('📥 [Exotel] RAW MESSAGE RECEIVED', {
        messageNumber: rawMessageCounter,
        dataLength: rawData.length,
        preview: rawData.substring(0, 300),
        containsStart: rawData.includes('"event":"start"') || rawData.includes("'event':'start'"),
        containsConnected: rawData.includes('"event":"connected"'),
        fullMessage: rawData,
      });
    }
    
    try {
      let message: ExotelIncomingMessage;
      
      try {
        message = JSON.parse(rawData);
      } catch (parseError) {
        logger.error('❌ [Exotel] Failed to parse incoming message', {
          error: parseError instanceof Error ? parseError.message : String(parseError),
          rawDataPreview: rawData.substring(0, 200),
          messageNumber: rawMessageCounter,
        });
        logger.error('❌ [Exotel] Failed to parse incoming message', {
          error: parseError instanceof Error ? parseError.message : String(parseError),
          rawDataPreview: rawData.substring(0, 200),
          messageNumber: rawMessageCounter,
        });
        return;
      }
      
      // Track all events received
      const eventType = message.event || 'unknown';
      eventsReceived.push({
        event: eventType,
        messageNumber: rawMessageCounter,
        timestamp: messageTimestamp,
      });
      
      // Log event summary every 50 messages to see what we're receiving
      if (rawMessageCounter % 50 === 0 || rawMessageCounter <= 10) {
        const eventCounts = eventsReceived.reduce((acc, e) => {
          acc[e.event] = (acc[e.event] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        logger.debug('📊 [Exotel] EVENT SUMMARY (first ' + rawMessageCounter + ' messages)', {
          totalMessages: rawMessageCounter,
          eventCounts,
          uniqueEvents: Object.keys(eventCounts),
          hasStartEvent: eventCounts['start'] > 0,
          hasConnectedEvent: eventCounts['connected'] > 0,
          mediaCount: eventCounts['media'] || 0,
          eventsReceived: eventsReceived.slice(-10), // Last 10 events
        });
        logger.info('📊 [Exotel] EVENT SUMMARY', {
          totalMessages: rawMessageCounter,
          eventCounts,
          uniqueEvents: Object.keys(eventCounts),
          hasStartEvent: eventCounts['start'] > 0,
          hasConnectedEvent: eventCounts['connected'] > 0,
        });
      }
      
      // Log ALL non-media events from Exotel (connected, start, stop, dtmf, mark, clear, error, etc.)
      // Skip logging media messages to reduce spam - focus on events and messages we send
      const isMediaMessage = message.event === 'media';
      
      if (!isMediaMessage) {
        // Log ALL non-media events (these are important protocol events)
        logger.debug('📥 [Exotel] ✅ EVENT RECEIVED', {
          event: eventType,
          streamSid: (message as any).stream_sid,
          sequenceNumber: (message as any).sequence_number,
          dataLength: rawData.length,
          fullMessage: rawData,
          messageNumber: rawMessageCounter,
          timeSinceConnection: messageTimestamp - connectionStartTime,
          parsedMessage: JSON.stringify(message, null, 2),
        });
        logger.info('📥 [Exotel] ✅ EVENT RECEIVED', {
          event: eventType,
          streamSid: (message as any).stream_sid,
          sequenceNumber: (message as any).sequence_number,
          dataLength: rawData.length,
          messageNumber: rawMessageCounter,
          timeSinceConnection: messageTimestamp - connectionStartTime,
        });
      }
      // Media messages are not logged to reduce spam - we only log events and messages we send
      
      switch (message.event) {
        case 'connected':
          {
            const connectedMsg = message as any;
            logger.info('✅ [Exotel] Connected event received - waiting for start message', {
              protocol: connectedMsg.connected?.protocol,
              version: connectedMsg.connected?.version,
              fullMessage: rawData,
              messageNumber: rawMessageCounter,
            });
            logger.info('✅ [Exotel] Connected event received - waiting for start message', {
              protocol: connectedMsg.connected?.protocol,
              version: connectedMsg.connected?.version,
              messageNumber: rawMessageCounter,
            });
          }
          break;
          
        case 'error':
          {
            const errorMsg = message as any;
            logger.error('❌ [Exotel] ERROR EVENT RECEIVED', {
              code: errorMsg.error?.code,
              message: errorMsg.error?.message,
              streamSid: errorMsg.stream_sid,
              sequenceNumber: errorMsg.sequence_number,
              fullMessage: rawData,
              messageNumber: rawMessageCounter,
            });
            logger.error('❌ [Exotel] ERROR EVENT RECEIVED', {
              code: errorMsg.error?.code,
              message: errorMsg.error?.message,
              streamSid: errorMsg.stream_sid,
              messageNumber: rawMessageCounter,
            });
          }
          break;
          
        case 'start':
          {
            // Clear the timeout since we received the start event
            if (startEventTimeout) {
              clearTimeout(startEventTimeout);
              startEventTimeout = null;
            }
            
            const startMsg = message as any;
            // Use stream_sid from nested start object if available, otherwise use top-level
            streamSid = startMsg.start?.stream_sid || startMsg.stream_sid;
            callSid = startMsg.start?.call_sid || callSid;
            startTimestamp = Date.now();
            sequenceNumber = 0;
            mediaChunkCounter = 0;
            totalAudioBytesSent = 0;
            startMessageReceived = true; // ✅ This is the ONLY place we set this to true
            
            // Store call SID to phone number mapping for later lookup
            if (callSid && phoneNumber) {
              storeCallSidToPhoneMapping(callSid, phoneNumber).catch((error) => {
                logger.warn('Failed to store call SID to phone mapping', {
                  error: error instanceof Error ? error.message : String(error),
                  callSid,
                  phoneNumber,
                });
              });
            }
            
            // Extract phone numbers from start event for call summary
            // Priority: start event > URL path > session fingerprint
            const customParams = startMsg.start?.custom_parameters || {};
            const fromPhone = customParams.from || customParams.From || startMsg.start?.from || null;
            const toPhone = startMsg.start?.to || null;
            
            if (fromPhone) {
              phoneNumber = normalizePhoneNumber(fromPhone);
              fromPhoneNumber = phoneNumber;
              logger.debug('📞 [Exotel] Phone number extracted for call summary', {
                phoneNumber,
                source: 'start event custom_parameters',
              });
            } else if (!phoneNumber) {
              // If not in start event, use the one extracted from URL path (already set)
              if (extractedPhoneNumber) {
                phoneNumber = normalizePhoneNumber(extractedPhoneNumber);
                logger.debug('📞 [Exotel] Phone number from URL path (no start event)', {
                  phoneNumber,
                  source: 'WebSocket URL path',
                });
              } else {
                // Try to extract from session fingerprint (format: exotel_{callSid}_{from})
                const fingerprintParts = currentSession?.fingerprint?.split('_');
                if (fingerprintParts && fingerprintParts.length >= 3 && fingerprintParts[0] === 'exotel') {
                  const extractedPhone = fingerprintParts[2];
                  if (extractedPhone && extractedPhone !== 'unknown') {
                    phoneNumber = normalizePhoneNumber(extractedPhone);
                    logger.debug('📞 [Exotel] Phone number extracted from fingerprint', {
                      phoneNumber,
                      source: 'session fingerprint',
                    });
                  }
                }
              }
            }
            
            // Extract "To" phone number from start event
            if (toPhone) {
              toPhoneNumber = normalizePhoneNumber(toPhone);
              logger.debug('📞 [Exotel] To phone number extracted for call summary', {
                toPhoneNumber,
                source: 'start event',
              });
            }
            
            const timeSinceConnection = Date.now() - connectionStartTime;
            const wasInProgress = firstMediaMessageTime !== null;
            
            logger.info('🚀 [Exotel] ✅ START EVENT RECEIVED - Audio sending now enabled', {
              streamSid,
              callSid: startMsg.start?.call_sid,
              topLevelStreamSid: startMsg.stream_sid,
              nestedStreamSid: startMsg.start?.stream_sid,
              customParameters: startMsg.start?.custom_parameters,
              accountSid: startMsg.start?.account_sid,
              fullMessage: rawData,
              messageNumber: rawMessageCounter,
              timeSinceConnection,
              wasInProgress,
              firstMediaMessageTime: firstMediaMessageTime ? Date.now() - firstMediaMessageTime : null,
            });
            
            // Extract sample rate from Exotel's start message if available
            // This is the sample rate that Exotel expects to receive
            const exotelExpectedSampleRate = startMsg.start?.media_format?.sample_rate 
              ? parseInt(startMsg.start.media_format.sample_rate, 10)
              : null;
            
            logger.info('🔍 [Sample Rate Debug] Exotel start message analysis', {
              mediaFormat: startMsg.start?.media_format,
              exotelExpectedSampleRate: exotelExpectedSampleRate || 'not provided',
              exotelEncoding: startMsg.start?.media_format?.encoding,
              currentUsingRate: finalSampleRate,
              rateMatch: exotelExpectedSampleRate === finalSampleRate ? '✅ MATCH' : '❌ MISMATCH',
            });
            
            // Log sample rate information for debugging
            if (exotelExpectedSampleRate && [8000, 16000, 24000].includes(exotelExpectedSampleRate)) {
              if (exotelExpectedSampleRate !== finalSampleRate) {
                logger.warn('⚠️ [Exotel] Sample rate mismatch detected - THIS MAY CAUSE FAST PLAYBACK', {
                  queryParamRate: finalSampleRate,
                  exotelExpectedRate: exotelExpectedSampleRate,
                  impact: `Sending ${finalSampleRate}Hz audio but Exotel expects ${exotelExpectedSampleRate}Hz = ${(finalSampleRate / exotelExpectedSampleRate).toFixed(2)}x speed`,
                  note: 'Consider using Exotel expected rate for correct playback speed',
                });
              } else {
                logger.info('✅ [Exotel] Sample rate matches Exotel expected rate', {
                  sampleRate: finalSampleRate,
                });
              }
            } else if (!exotelExpectedSampleRate) {
              logger.warn('⚠️ [Sample Rate Debug] Exotel did not provide expected sample rate in start message', {
                mediaFormat: startMsg.start?.media_format,
                usingDefault: finalSampleRate,
              });
            }
            
            logger.info('🚀 [Exotel] ✅ START EVENT RECEIVED - Audio sending now enabled', {
              streamSid,
              callSid: startMsg.start?.call_sid,
              customParameters: startMsg.start?.custom_parameters,
              mediaFormat: startMsg.start?.media_format,
              exotelExpectedSampleRate: exotelExpectedSampleRate || 'not provided',
              usingSampleRate: finalSampleRate,
              messageNumber: rawMessageCounter,
              timeSinceConnection,
              wasInProgress,
            });
            
            // Create session from custom parameters if not already created
            if (!currentSession) {
              logger.debug('📝 [Exotel] Creating session from custom parameters', {
                status: 'SESSION_CREATION_IN_PROGRESS',
                customParams: startMsg.start?.custom_parameters,
              });
              
              const customParams = startMsg.start?.custom_parameters || {};
              const newSession = await createSessionFromExotelParams(customParams);
              
              if (newSession) {
                currentSession = newSession;
                if (onSessionCreated) {
                  onSessionCreated(newSession);
                }
                logEnabledToolsAndConfig(newSession);
                initializeGeminiConnection(newSession);
                logger.debug('✅ [Exotel] Session created and Gemini connection initialized', {
                  status: 'SESSION_CREATED',
                  sessionId: newSession.sessionId,
                  siteId: newSession.siteId,
                  language: newSession.language,
                  geminiConnectionStatus: geminiConnection?.isReady() ? 'READY' : 'INITIALIZING',
                });
              } else {
                logger.error('❌ [Exotel] Failed to create session from Exotel parameters', {
                  status: 'SESSION_CREATION_FAILED',
                  customParams: startMsg.start?.custom_parameters,
                });
                clientWs.close(1008, 'Failed to initialize session');
                return;
              }
            } else {
              logger.debug('ℹ️ [Exotel] Using existing session', {
                status: 'USING_EXISTING_SESSION',
                sessionId: currentSession.sessionId,
              });
            }

            if (currentSession) {
              prependAgentPreambleIfNeeded();
            }
            
            // Note: No response needed for 'start' event per Exotel protocol
          }
          break;
          
        case 'media':
          {
            const mediaMsg = message as any;
            const audioPayload = mediaMsg.media?.payload;
            
            // Track first media message timing to detect in-progress streams
            if (firstMediaMessageTime === null) {
              firstMediaMessageTime = Date.now();
              firstMediaChunkNumber = mediaMsg.media?.chunk || null;
              const timeSinceConnection = firstMediaMessageTime - connectionStartTime;
              
              const firstSequenceNumber = mediaMsg.sequence_number;
              const firstTimestamp = mediaMsg.media?.timestamp;
              
              logger.info('📥 [Exotel] FIRST MEDIA MESSAGE RECEIVED', {
                streamSid: mediaMsg.stream_sid,
                chunk: firstMediaChunkNumber,
                sequenceNumber: firstSequenceNumber,
                timestamp: firstTimestamp,
                timeSinceConnection,
                startMessageReceived,
                warning: !startMessageReceived ? 'Media received before start event - possible in-progress stream' : null,
                note: firstSequenceNumber && parseInt(String(firstSequenceNumber)) > 0 
                  ? `Sequence number ${firstSequenceNumber} indicates stream was already in progress (we missed the first ${firstSequenceNumber} messages)` 
                  : null,
              });
              logger.info('📥 [Exotel] FIRST MEDIA MESSAGE RECEIVED', {
                streamSid: mediaMsg.stream_sid,
                chunk: firstMediaChunkNumber,
                sequenceNumber: firstSequenceNumber,
                timeSinceConnection,
                startMessageReceived,
                warning: !startMessageReceived ? 'Media received before start event - possible in-progress stream' : null,
                note: firstSequenceNumber && parseInt(String(firstSequenceNumber)) > 0 
                  ? `Sequence number ${firstSequenceNumber} indicates stream was already in progress` 
                  : null,
              });
              
              // If we receive media before start event, this is likely an in-progress stream
              if (!startMessageReceived && timeSinceConnection < 1000) {
                streamInProgressDetected = true;
                logger.warn('⚠️ [Exotel] LIKELY IN-PROGRESS STREAM DETECTED', {
                  streamSid: mediaMsg.stream_sid,
                  timeSinceConnection,
                  chunk: firstMediaChunkNumber,
                  warning: 'Received media within 1 second of connection without start event',
                  recommendation: 'Exotel may treat us as passive monitor - audio playback may not work',
                });
                logger.warn('⚠️ [Exotel] LIKELY IN-PROGRESS STREAM DETECTED', {
                  streamSid: mediaMsg.stream_sid,
                  timeSinceConnection,
                  chunk: firstMediaChunkNumber,
                  warning: 'Received media within 1 second of connection without start event',
                });
              }
            }
            
            // Extract streamSid from media message if we don't have it yet
            if (!streamSid && mediaMsg.stream_sid) {
              streamSid = mediaMsg.stream_sid;
              logger.debug('📝 [Exotel] Extracted streamSid from first media message', { 
                streamSid,
                chunk: mediaMsg.media?.chunk,
                startMessageReceived,
                streamInProgressDetected,
              });
              logger.info('📝 [Exotel] Extracted streamSid from first media message', { 
                streamSid,
                startMessageReceived,
                streamInProgressDetected,
              });
              
              // 🧪 QUICK TEST: Send continuous test audio stream immediately when we get stream_sid from first media message
              // This helps verify if it's a code issue or protocol issue
              // Also set startMessageReceived = true to enable audio processing
              if (!testChunkSent && streamSid && clientWs.readyState === WebSocket.OPEN) {
                testChunkSent = true;
                startMessageReceived = true; // ✅ Enable audio processing on first media event
                
                if (streamInProgressDetected) {
                  logger.warn('⚠️ [Exotel] Sending test audio on in-progress stream - playback may not work', {
                    streamSid,
                    warning: 'Exotel may treat us as passive monitor if we connected mid-stream',
                  });
                  logger.warn('⚠️ [Exotel] Sending test audio on in-progress stream - playback may not work', {
                    streamSid,
                  });
                }

                // Preamble is normally sent from the `start` handler; Exotel sometimes sends media before `start`
                // (in-progress stream). Without this, intro PCM never plays.
                if (currentSession) {
                  prependAgentPreambleIfNeeded();
                }
              }
            }
            
            // Process audio if startMessageReceived is true (now set on first media event)
            if (!startMessageReceived) {
              if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                logger.debug('⏳ [Exotel] Waiting for first media event to enable audio processing', {
                  messageNumber: rawMessageCounter,
                  hasStreamSid: !!streamSid,
                  startMessageReceived,
                  chunk: mediaMsg.media?.chunk,
                });
                logger.info('⏳ [Exotel] Waiting for first media event to enable audio processing', {
                  messageNumber: rawMessageCounter,
                  hasStreamSid: !!streamSid,
                  startMessageReceived,
                });
              }
              break; // Exit early - do not process audio until first media event
            }
            
            // Check if we have session and Gemini connection initialized
            if (!currentSession) {
              // Log why we can't process audio
              if (rawMessageCounter <= 5 || rawMessageCounter % 10 === 0) {
                logger.warn('⚠️ [Exotel] Cannot process audio - no session', {
                  messageNumber: rawMessageCounter,
                  hasStreamSid: !!streamSid,
                  startMessageReceived,
                  note: 'Session is required but was not created. This happens when connecting to in-progress stream without start event.',
                  recommendation: 'Session should be created from start event or passed in connection. Check if sessionId in URL matches existing session.',
                });
                logger.warn('⚠️ [Exotel] Cannot process audio - no session', {
                  messageNumber: rawMessageCounter,
                  hasStreamSid: !!streamSid,
                  startMessageReceived,
                });
              }
              break;
            }
            
            if (!geminiConnection) {
              // Try to initialize Gemini connection if we have session but no connection
              logger.info('🔗 [Exotel] Initializing Gemini connection (late initialization)', {
                sessionId: currentSession.sessionId,
                siteId: currentSession.siteId,
              });
              initializeGeminiConnection(currentSession);
              break; // Wait for next message to check if connection is ready
            }
            
            if (!geminiConnection.isReady()) {
              if (rawMessageCounter <= 5 || rawMessageCounter % 10 === 0) {
                logger.debug('⏳ [Exotel] Gemini connection not ready yet', {
                  messageNumber: rawMessageCounter,
                  sessionId: currentSession.sessionId,
                  geminiConnectionStatus: 'INITIALIZING',
                });
              }
              break; // Wait for Gemini connection to be ready
            }
            
            if (audioPayload) {
              // Log first few audio chunks being sent to Gemini
              if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                logger.info('🎤 [Exotel] Processing incoming audio from Exotel', {
                  messageNumber: rawMessageCounter,
                  audioPayloadLength: audioPayload.length,
                  streamSid,
                  geminiReady: geminiConnection.isReady(),
                  exotelSampleRate: finalSampleRate,
                  note: 'Exotel is sending audio at this sample rate',
                });
                logger.debug('🎤 [Exotel] Sending audio to Gemini', {
                  messageNumber: rawMessageCounter,
                  audioPayloadLength: audioPayload.length,
                  streamSid,
                  geminiReady: geminiConnection.isReady(),
                });
              }
              
              try {
                // CRITICAL FIX: Use the actual sample rate from Exotel (not hardcoded 8kHz)
                // Exotel sends audio at the sample rate specified in the connection (8/16/24 kHz)
                // We need to resample to Gemini's expected rate (16kHz or 24kHz)
                const geminiTargetRate = 16000; // Gemini accepts 16kHz or 24kHz, using 16kHz for balance
                let geminiAudio: string;
                
                if (finalSampleRate === geminiTargetRate) {
                  // No resampling needed - Exotel is already sending at Gemini's rate
                  geminiAudio = audioPayload;
                  if (rawMessageCounter <= 5) {
                    logger.info('✅ [Exotel] No resampling needed - Exotel and Gemini both use same rate', {
                      sampleRate: finalSampleRate,
                    });
                  }
                } else if (finalSampleRate === 8000) {
                  // Upsample from 8kHz to 16kHz
                  geminiAudio = resampleAudio8kTo16k(audioPayload, geminiTargetRate);
                } else if (finalSampleRate === 24000) {
                  // Downsample from 24kHz to 16kHz
                  // Convert base64 to samples, resample, then back to base64
                  const pcmBuffer = Buffer.from(audioPayload, 'base64');
                  const samples = new Int16Array(pcmBuffer.buffer, pcmBuffer.byteOffset, pcmBuffer.length / 2);
                  const resampledSamples = resample(samples, 24000, geminiTargetRate) as Int16Array;
                  const resampledBuffer = Buffer.from(resampledSamples.buffer);
                  geminiAudio = resampledBuffer.toString('base64');
                } else {
                  // Fallback: use the 8k->16k resampler for any other rate
                  logger.warn('⚠️ [Exotel] Unexpected sample rate, using 8k->16k resampler', {
                    sampleRate: finalSampleRate,
                  });
                  geminiAudio = resampleAudio8kTo16k(audioPayload, geminiTargetRate);
                }
                
                if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                  logger.info('✅ [Exotel] Audio resampled and sending to Gemini', {
                    messageNumber: rawMessageCounter,
                    inputSize: audioPayload.length,
                    inputFormat: `${finalSampleRate}Hz 16-bit PCM (from Exotel)`,
                    outputSize: geminiAudio.length,
                    outputFormat: `${geminiTargetRate}Hz 16-bit PCM (for Gemini)`,
                    geminiReady: geminiConnection.isReady(),
                    resamplingNeeded: finalSampleRate !== geminiTargetRate,
                  });
                  logger.debug('✅ [Exotel] Audio upsampled and sending to Gemini', {
                    messageNumber: rawMessageCounter,
                    inputSize: audioPayload.length,
                    inputFormat: `${finalSampleRate}Hz 16-bit PCM (from Exotel)`,
                    outputSize: geminiAudio.length,
                    outputFormat: `${geminiTargetRate}Hz 16-bit PCM (for Gemini)`,
                    geminiReady: geminiConnection.isReady(),
                  });
                }
                
                // Send to Gemini with correct sample rate
                if (turnIngressAt == null) {
                  turnIngressAt = Date.now();
                  PERF.measure('telephony.turn_ingress_l2', 'start', {
                    sessionId: session?.sessionId || null,
                    siteId: session?.siteId || null,
                  });
                  PERF.measure('telephony.tel.media_to_model.forward.ms', 'start', {
                    sessionId: session?.sessionId || null,
                    siteId: session?.siteId || null,
                  });
                  PERF.measure('telephony.tel.first_agent_audio.ms', 'start', {
                    sessionId: session?.sessionId || null,
                    siteId: session?.siteId || null,
                  });
                }
                PERF.measure('telephony.tel.media_to_model.forward.ms', 'end', {
                  sessionId: session?.sessionId || null,
                  siteId: session?.siteId || null,
                });
                geminiConnection.sendAudio(geminiAudio, geminiTargetRate);
                
                // Reset silence timer - user is still speaking
                resetSilenceTimer();
                // Inbound audio counts as user activity (transcription may arrive later).
                resetNoResponseTimeout();
                
                if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                  logger.debug('📤 [Exotel] Audio sent to Gemini successfully', {
                    messageNumber: rawMessageCounter,
                  });
                }
              } catch (error) {
                logger.error('❌ [Exotel] Error processing audio for Gemini', {
                  error: error instanceof Error ? error.message : String(error),
                  messageNumber: rawMessageCounter,
                  audioPayloadLength: audioPayload.length,
                });
                logger.error('❌ [Exotel] Error processing audio for Gemini', {
                  error: error instanceof Error ? error.message : String(error),
                  messageNumber: rawMessageCounter,
                });
              }
            } else {
              if (rawMessageCounter <= 5) {
                logger.warn('⚠️ [Exotel] Media message has no audio payload', {
                  messageNumber: rawMessageCounter,
                  streamSid,
                });
              }
            }
          }
          break;
          
        case 'dtmf':
          {
            const dtmfMsg = message as any;
            const digit = dtmfMsg.dtmf?.digit;
            if (digit && geminiConnection?.isReady()) {
              geminiConnection.sendText(`User pressed ${digit}`);
              logger.info('🔢 [Exotel] DTMF forwarded', { digit });
            }
          }
          break;
          
        case 'stop':
          {
            const stopMsg = message as any;
            const stopCallSid = stopMsg.stop?.call_sid || null;
            // Update tracked callSid if we have it
            if (stopCallSid) {
              callSid = stopCallSid;
            }
            logger.info('🛑 [Exotel] Stop event received', {
              reason: stopMsg.stop?.reason,
              callSid: stopCallSid,
            });
            
            // Lookup phone number from call SID if we don't have it yet
            if (!phoneNumber && stopCallSid) {
              getPhoneNumberFromCallSid(stopCallSid)
                .then((lookedUpPhone) => {
                  if (lookedUpPhone) {
                    phoneNumber = normalizePhoneNumber(lookedUpPhone);
                    logger.info('✅ [Exotel] Phone number found from call SID lookup', {
                      callSid: stopCallSid,
                      phoneNumber,
                    });
                  } else {
                    logger.debug('ℹ️ [Exotel] No phone number found for call SID', {
                      callSid: stopCallSid,
                    });
                  }
                })
                .catch((error) => {
                  logger.warn('⚠️ [Exotel] Error looking up phone number from call SID', {
                    error: error instanceof Error ? error.message : String(error),
                    callSid: stopCallSid,
                  });
                });
            }
            
            // Flush any remaining audio in buffer
            if (audioBuffer) {
              const remainingChunk = audioBuffer.flush();
              if (remainingChunk) {
                // Convert from 24kHz PCM to target sample rate (same as regular chunks)
                const convertedChunk = resampleAudio24kToTarget(remainingChunk, finalSampleRate);
                const convertedChunkBuffer = Buffer.from(convertedChunk, 'base64');
                
                // Add to alignment buffer (will be handled by normal flow or flushed below)
                exotelBuffer = Buffer.concat([exotelBuffer, convertedChunkBuffer]);
              }
            }
            
            // Flush alignment buffer: send any remaining aligned chunks
            // Even if less than minimum, send what we can (aligned to chunk size boundaries)
            if (exotelBuffer.length > 0) {
              const chunkConstants = getChunkSizeConstants(finalSampleRate);
              const CHUNK_MULTIPLE = chunkConstants.chunkMultiple;
              const sendableLength = Math.floor(exotelBuffer.length / CHUNK_MULTIPLE) * CHUNK_MULTIPLE;
              
              if (sendableLength > 0) {
                // Transfer aligned chunk(s) to pacer queue
                const dataToSend = exotelBuffer.slice(0, sendableLength);
                exotelBuffer = exotelBuffer.slice(sendableLength);
                audioQueue = Buffer.concat([audioQueue, dataToSend]);
                
                const remainingAfterFlush = exotelBuffer.length;
                logger.debug('🧹 [Exotel] Flushed alignment buffer', {
                  flushedSize: dataToSend.length,
                  alignedChunks: sendableLength / CHUNK_MULTIPLE,
                  remainingInBuffer: remainingAfterFlush,
                  note: remainingAfterFlush > 0 
                    ? `${remainingAfterFlush} bytes remain (not aligned to 320-byte boundary, will be discarded)`
                    : 'All buffered audio flushed',
                });
              } else if (exotelBuffer.length > 0) {
                // Less than 320 bytes remaining - log but don't send (not aligned)
                logger.debug('⚠️ [Exotel] Discarding unaligned remainder', {
                  remainingSize: exotelBuffer.length,
                  note: 'Less than 320 bytes - cannot send (Exotel requires multiples of 320 bytes)',
                });
                exotelBuffer = Buffer.alloc(0); // Clear buffer
              }
            }
            
            // Clear silence timer
            if (silenceTimer) {
              clearTimeout(silenceTimer);
              silenceTimer = null;
            }
            
            // AS-W-2-6: Default handoff outcome to no_handoff when call ends so handoff-config returns empty Response if agent did not set outcome
            if (currentSession?.enableHandoff && currentSession.handoffData?.outcome === undefined) {
              try {
                const updated = await updateSession(currentSession.sessionId, {
                  handoffData: { outcome: 'no_handoff' },
                });
                if (updated) currentSession = updated;
                logger.info('📞 [Exotel] Handoff outcome defaulted to no_handoff (stop event)', {
                  sessionId: currentSession?.sessionId,
                });
              } catch (err) {
                logger.warn('⚠️ [Exotel] Failed to set default handoff outcome on stop', {
                  error: err instanceof Error ? err.message : String(err),
                  sessionId: currentSession?.sessionId,
                });
              }
            }
            
            // Generate and store call summary via API (so it runs in HTTP context and completes before we close the socket)
            if (currentSession && !summaryGenerated && conversationTranscript.length > 0) {
              summaryGenerated = true;
              let callPhoneNumber = phoneNumber;
              if (!callPhoneNumber && currentSession.fingerprint?.includes('_')) {
                const fingerprintParts = currentSession.fingerprint.split('_');
                if (fingerprintParts.length >= 3 && fingerprintParts[0] === 'exotel') {
                  const extractedPhone = fingerprintParts[2];
                  if (extractedPhone && extractedPhone !== 'unknown') {
                    callPhoneNumber = normalizePhoneNumber(extractedPhone);
                    logger.debug('📞 [Exotel] Phone number from fingerprint fallback', {
                      phoneNumber: callPhoneNumber,
                      source: 'session fingerprint',
                    });
                  }
                }
              }
              const callDuration = startTimestamp ? Date.now() - startTimestamp : undefined;
              try {
                if (callPhoneNumber && currentSession.apiKey) {
                  await triggerCallSummaryViaApi({
                    sessionId: currentSession.sessionId,
                    phoneNumber: callPhoneNumber,
                    toPhoneNumber: toPhoneNumber ?? undefined,
                    transcript: conversationTranscript,
                    apiKey: currentSession.apiKey,
                    duration: callDuration,
                    agentId: currentSession.siteId,
                    collectedData: collectedData ?? undefined,
                    actionsTaken: currentSession.handoffData?.workflowExecuted ?? undefined,
                  });
                  logger.info('📝 [Exotel] Call summary completed via API before close', {
                    sessionId: currentSession.sessionId,
                    phoneNumber: callPhoneNumber,
                    transcriptLength: conversationTranscript.length,
                    callDuration,
                  });
                } else if (callSid && currentSession.apiKey) {
                  const lookedUpPhone = await getPhoneNumberFromCallSid(callSid);
                  if (lookedUpPhone) {
                    const foundPhoneNumber = normalizePhoneNumber(lookedUpPhone);
                    logger.info('✅ [Exotel] Phone number found from call SID for summary', {
                      callSid,
                      phoneNumber: foundPhoneNumber,
                    });
                    await triggerCallSummaryViaApi({
                      sessionId: currentSession.sessionId,
                      phoneNumber: foundPhoneNumber,
                      toPhoneNumber: toPhoneNumber ?? undefined,
                      transcript: conversationTranscript,
                      apiKey: currentSession.apiKey,
                      duration: callDuration,
                      agentId: currentSession.siteId,
                      collectedData: collectedData ?? undefined,
                      actionsTaken: currentSession.handoffData?.workflowExecuted ?? undefined,
                    });
                    logger.info('📝 [Exotel] Call summary completed via API after phone lookup', {
                      sessionId: currentSession.sessionId,
                      phoneNumber: foundPhoneNumber,
                      transcriptLength: conversationTranscript.length,
                      callDuration,
                    });
                  } else {
                    logger.warn('⚠️ [Exotel] Cannot generate call summary - phone lookup returned no number', {
                      callSid,
                      sessionId: currentSession.sessionId,
                    });
                  }
                } else {
                  logger.warn('⚠️ [Exotel] Cannot generate call summary - missing phone number or API key', {
                    hasPhoneNumber: !!callPhoneNumber,
                    hasApiKey: !!currentSession.apiKey,
                    hasCallSid: !!callSid,
                    sessionId: currentSession.sessionId,
                  });
                }
              } catch (summaryError) {
                logger.error('Failed to generate call summary via API (stop event)', {
                  error: summaryError instanceof Error ? summaryError.message : String(summaryError),
                  sessionId: currentSession.sessionId,
                });
              }
            } else if (!currentSession) {
              logger.debug('ℹ️ [Exotel] No session available for call summary', {
                hasSession: !!currentSession,
                transcriptLength: conversationTranscript.length,
              });
            } else if (summaryGenerated) {
              logger.debug('ℹ️ [Exotel] Call summary already generated', {
                sessionId: currentSession?.sessionId,
              });
            } else if (conversationTranscript.length === 0) {
              logger.debug('ℹ️ [Exotel] No conversation transcript to summarize', {
                sessionId: currentSession?.sessionId,
              });
            }
            
            // Close Gemini connection
            if (geminiConnection) {
              geminiConnection.sendAudioStreamEnd();
              geminiConnection.close();
            }
            
            // Close client connection
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          }
          break;
          
        case 'mark':
          {
            const markMsg = message as any;
            logger.debug('📍 [Exotel] Mark event received', {
              mark: markMsg.mark?.name,
              streamSid: markMsg.stream_sid,
              sequenceNumber: markMsg.sequence_number,
            });
            logger.info('📍 [Exotel] Mark event received', {
              mark: markMsg.mark?.name,
              streamSid: markMsg.stream_sid,
            });
            // Mark events are typically used for tracking media playback
          }
          break;
          
        case 'clear':
          {
            const clearMsg = message as any;
            logger.debug('🧹 [Exotel] Clear event received', {
              streamSid: clearMsg.stream_sid,
              sequenceNumber: clearMsg.sequence_number,
              note: 'Exotel is clearing audio buffer',
            });
            logger.info('🧹 [Exotel] Clear event received', {
              streamSid: clearMsg.stream_sid,
              note: 'Exotel is clearing audio buffer',
            });
          }
          break;
          
        default:
          {
            const unknownEvent = (message as any).event;
            logger.warn('❓ [Exotel] Unknown event type received', {
              event: unknownEvent,
              streamSid: (message as any).stream_sid,
              sequenceNumber: (message as any).sequence_number,
              dataLength: rawData.length,
              fullMessage: rawData,
              messageNumber: rawMessageCounter,
            });
            logger.warn('❓ [Exotel] Unknown event type received', {
              event: unknownEvent,
              streamSid: (message as any).stream_sid,
              sequenceNumber: (message as any).sequence_number,
              dataLength: rawData.length,
              messageNumber: rawMessageCounter,
            });
          }
      }
    } catch (error) {
      logger.error('❌ [Exotel] Error handling message', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  clientWs.on('close', (code) => {
    // Clean up timeout
    if (startEventTimeout) {
      clearTimeout(startEventTimeout);
      startEventTimeout = null;
    }
    
    // Clean up silence timer
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    
    // Clean up no-response timeout
    if (noResponseTimeout) {
      clearTimeout(noResponseTimeout);
      noResponseTimeout = null;
    }
    
    // Clean up maximum call duration timeout
    if (maxCallDurationTimeout) {
      clearTimeout(maxCallDurationTimeout);
      maxCallDurationTimeout = null;
    }
    
    // Clean up audio pacer
    if (pacerInterval) {
      clearInterval(pacerInterval);
      pacerInterval = null;
      isPacing = false;
      logger.info('🛑 [Exotel] Audio pacer stopped (WebSocket closed)', {
        remainingQueueLength: audioQueue.length,
      });
    }

    // Ensure we record a session_end event even if the call ends via WebSocket close without explicit terminateCall.
    sendSessionEndAnalytics(`WebSocket closed with code ${code}`);
    
    // AS-W-2-6: Default handoff outcome to no_handoff on close so handoff-config returns empty Response if agent did not set outcome
    if (currentSession?.enableHandoff && currentSession.handoffData?.outcome === undefined) {
      updateSession(currentSession.sessionId, { handoffData: { outcome: 'no_handoff' } }).catch((err) => {
        logger.warn('⚠️ [Exotel] Failed to set default handoff outcome on close', {
          error: err instanceof Error ? err.message : String(err),
          sessionId: currentSession?.sessionId,
        });
      });
    }
    
    // If summary was not generated in stop event (e.g. abrupt close), trigger via API fire-and-forget so it runs in HTTP context
    if (currentSession && !summaryGenerated && conversationTranscript.length > 0) {
      summaryGenerated = true;
      let callPhoneNumber = phoneNumber;
      let callSidForLookup: string | null = callSid || null;
      if (!callSidForLookup && currentSession.fingerprint?.includes('_')) {
        const fingerprintParts = currentSession.fingerprint.split('_');
        if (fingerprintParts.length >= 2 && fingerprintParts[0] === 'exotel') {
          callSidForLookup = fingerprintParts[1];
        }
      }
      if (!callPhoneNumber && currentSession.fingerprint?.includes('_')) {
        const fingerprintParts = currentSession.fingerprint.split('_');
        if (fingerprintParts.length >= 3 && fingerprintParts[0] === 'exotel') {
          const extractedPhone = fingerprintParts[2];
          if (extractedPhone && extractedPhone !== 'unknown') {
            callPhoneNumber = normalizePhoneNumber(extractedPhone);
          }
        }
      }
      const callDuration = startTimestamp ? Date.now() - startTimestamp : undefined;
      const payload = {
        sessionId: currentSession.sessionId,
        transcript: conversationTranscript,
        apiKey: currentSession.apiKey,
        duration: callDuration,
        agentId: currentSession.siteId,
        toPhoneNumber: toPhoneNumber ?? undefined,
        collectedData: collectedData ?? undefined,
        actionsTaken: currentSession.handoffData?.workflowExecuted ?? undefined,
      };
      if (callPhoneNumber) {
        triggerCallSummaryViaApi({ ...payload, phoneNumber: callPhoneNumber }).catch((err) => {
          logger.error('Failed to generate call summary via API on close', {
            error: err instanceof Error ? err.message : String(err),
            sessionId: currentSession!.sessionId,
          });
        });
        logger.info('📝 [Exotel] Call summary triggered via API on close (fire-and-forget)', {
          sessionId: currentSession.sessionId,
          phoneNumber: callPhoneNumber,
        });
      } else if (callSidForLookup) {
        getPhoneNumberFromCallSid(callSidForLookup)
          .then((lookedUp) => {
            if (lookedUp && currentSession?.apiKey) {
              return triggerCallSummaryViaApi({
                ...payload,
                phoneNumber: normalizePhoneNumber(lookedUp),
              });
            }
          })
          .catch((err) => {
            logger.warn('⚠️ [Exotel] Call summary on close: phone lookup or API failed', {
              error: err instanceof Error ? err.message : String(err),
              callSid: callSidForLookup,
              sessionId: currentSession?.sessionId,
            });
          });
      } else {
        logger.warn('⚠️ [Exotel] Cannot trigger call summary on close - missing phone number', {
          sessionId: currentSession.sessionId,
          hasCallSid: !!callSidForLookup,
        });
      }
    }
    
    // Calculate final event summary
    const eventCounts = eventsReceived.reduce((acc, e) => {
      acc[e.event] = (acc[e.event] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const uniqueEvents = Object.keys(eventCounts);
    const firstEvent = eventsReceived[0];
    const lastEvent = eventsReceived[eventsReceived.length - 1];
    
    // Log final status with complete event summary
    const connectionDuration = Date.now() - connectionStartTime;
    logger.info('🔌 [Exotel] Client WebSocket closed - FINAL SUMMARY', {
      code,
      connectionDuration,
      startMessageReceived,
      streamInProgressDetected,
      streamSid,
      messageCount: rawMessageCounter,
      firstMediaMessageTime: firstMediaMessageTime ? Date.now() - firstMediaMessageTime : null,
      eventSummary: {
        totalEvents: eventsReceived.length,
        uniqueEventTypes: uniqueEvents,
        eventCounts,
        hasStartEvent: eventCounts['start'] > 0,
        hasConnectedEvent: eventCounts['connected'] > 0,
        mediaCount: eventCounts['media'] || 0,
        firstEvent: firstEvent ? { event: firstEvent.event, messageNumber: firstEvent.messageNumber, timeSinceConnection: firstEvent.timestamp - connectionStartTime } : null,
        lastEvent: lastEvent ? { event: lastEvent.event, messageNumber: lastEvent.messageNumber, timeSinceConnection: lastEvent.timestamp - connectionStartTime } : null,
        allEvents: eventsReceived.map(e => ({
          event: e.event,
          messageNumber: e.messageNumber,
          timeSinceConnection: e.timestamp - connectionStartTime,
        })),
      },
    });
    logger.info('🔌 [Exotel] Client WebSocket closed - FINAL SUMMARY', {
      code,
      connectionDuration,
      startMessageReceived,
      streamInProgressDetected,
      streamSid,
      messageCount: rawMessageCounter,
      eventSummary: {
        totalEvents: eventsReceived.length,
        uniqueEventTypes: uniqueEvents,
        eventCounts,
        hasStartEvent: eventCounts['start'] > 0,
        hasConnectedEvent: eventCounts['connected'] > 0,
        mediaCount: eventCounts['media'] || 0,
      },
    });
    
    if (geminiConnection) {
      geminiConnection.close();
    }
  });

  clientWs.on('error', (error) => {
    logger.error('❌ [Exotel] Client WebSocket error', { error: error.message });
    
    // Ensure we record a session_end event on error paths as well.
    sendSessionEndAnalytics('Client WebSocket error');
    
    // Generate call summary on error if we have conversation data (fire-and-forget via API)
    if (currentSession && !summaryGenerated && conversationTranscript.length > 0) {
      summaryGenerated = true;
      let callPhoneNumber = phoneNumber;
      if (!callPhoneNumber && currentSession.fingerprint?.includes('_')) {
        const parts = currentSession.fingerprint.split('_');
        if (parts.length >= 3 && parts[0] === 'exotel') {
          const extracted = parts[2];
          if (extracted && extracted !== 'unknown') {
            callPhoneNumber = normalizePhoneNumber(extracted);
          }
        }
      }
      if (callPhoneNumber && currentSession.apiKey) {
        const callDuration = startTimestamp ? Date.now() - startTimestamp : undefined;
        triggerCallSummaryViaApi({
          sessionId: currentSession.sessionId,
          phoneNumber: callPhoneNumber,
          toPhoneNumber: toPhoneNumber ?? undefined,
          transcript: conversationTranscript,
          apiKey: currentSession.apiKey,
          duration: callDuration,
          agentId: currentSession.siteId,
          collectedData: collectedData ?? undefined,
          actionsTaken: currentSession.handoffData?.workflowExecuted ?? undefined,
        }).catch((summaryError) => {
          logger.error('Failed to generate call summary via API on error', {
            error: summaryError instanceof Error ? summaryError.message : String(summaryError),
            sessionId: currentSession.sessionId,
            originalError: error.message,
          });
        });
        logger.info('📝 [Exotel] Call summary triggered via API on error (fire-and-forget)', {
          sessionId: currentSession.sessionId,
          phoneNumber: callPhoneNumber,
          transcriptLength: conversationTranscript.length,
          error: error.message,
        });
      }
    }
    
    if (geminiConnection) {
      geminiConnection.close();
    }
  });
}

