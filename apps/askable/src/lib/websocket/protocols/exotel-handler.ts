/**
 * Exotel Protocol Handler
 * 
 * Handles WebSocket connections from Exotel IP telephony.
 * Protocol: Exotel event-based messages with audio in 8kHz PCM format.
 */

import WebSocket from 'ws';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './types';
import { createGeminiConnection, GeminiConnection } from './gemini-connection';
import {
  ExotelIncomingMessage,
  ExotelOutgoingMediaMessage,
  ExotelOutgoingMarkMessage,
  ExotelOutgoingClearMessage,
} from './types';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { storeSession } from '../session-storage';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';
import { resample } from 'wave-resampler';
// Note: mulaw import removed - we no longer encode to μ-law (Exotel expects 16-bit PCM)
// Exotel sends 16-bit PCM (raw/slin), not μ-law, so we process it directly

const logger = createLogger('exotel-protocol');

// 🧪 QUICK TEST: Pre-recorded audio "Hello" base64 string (legacy support for μ-law)
// Replace this with your actual "Hello" audio sample if you have one
// Format: 8kHz, 16-bit PCM (raw/slin) preferred, or legacy 8-bit μ-law (PCMU/G.711)
// Must be at least 3200 bytes and multiple of 320 bytes
const TEST_HELLO_MULAW_BASE64: string | null = null; // Set to your base64 string to use pre-recorded "Hello" (legacy μ-law format supported)

// Exotel chunking requirements (for OUTPUT: 8kHz 16-bit PCM)
// Minimum: 3.2k (3200 bytes) = 100ms of data at 8kHz 16-bit PCM (8000 samples/sec * 2 bytes/sample * 0.1 sec = 1600 samples = 3200 bytes)
// Maximum: 100k bytes
// Chunk size must be a multiple of 320 bytes (20ms = 160 samples * 2 bytes/sample = 320 bytes)
const EXOTEL_MIN_CHUNK_SIZE_OUTPUT = 3200; // 3.2k bytes (100ms of data at 8kHz 16-bit PCM) - Exotel requirement
const EXOTEL_MAX_CHUNK_SIZE_OUTPUT = 100000; // 100k bytes - Exotel requirement
const EXOTEL_CHUNK_MULTIPLE = 320; // Chunks must be multiples of 320 bytes (20ms at 8kHz 16-bit PCM) - Exotel requirement

// Conversion ratio: 24kHz 16-bit PCM → 8kHz 16-bit PCM
// 24kHz * 2 bytes = 48000 bytes/sec → 8kHz * 2 bytes = 16000 bytes/sec = 3:1 ratio
const PCM24K_TO_PCM8K_RATIO = 3; // Input bytes / Output bytes (both are 16-bit PCM)

// Buffer works with INPUT format (24kHz 16-bit PCM)
// So we need to extract 3x the output size
const EXOTEL_MIN_CHUNK_SIZE_INPUT = EXOTEL_MIN_CHUNK_SIZE_OUTPUT * PCM24K_TO_PCM8K_RATIO; // 9600 bytes
const EXOTEL_MAX_CHUNK_SIZE_INPUT = EXOTEL_MAX_CHUNK_SIZE_OUTPUT * PCM24K_TO_PCM8K_RATIO; // 300000 bytes
const EXOTEL_CHUNK_MULTIPLE_INPUT = EXOTEL_CHUNK_MULTIPLE * PCM24K_TO_PCM8K_RATIO; // 960 bytes

/**
 * Round down to nearest multiple of 320 bytes
 */
function roundDownToMultiple(size: number, multiple: number): number {
  return Math.floor(size / multiple) * multiple;
}

/**
 * Generate a test 16-bit PCM audio chunk for quick testing
 * Creates a simple tone that meets Exotel requirements (8kHz, 16-bit PCM)
 * Minimum: 3200 bytes (100ms = 1600 samples * 2 bytes), must be multiple of 320 bytes
 * 
 * If TEST_HELLO_MULAW_BASE64 is set, uses that pre-recorded "Hello" sample (legacy support).
 * Otherwise, generates a test tone to verify the protocol is working.
 */
function generateTestPcmChunk(): string {
  // If pre-recorded "Hello" is provided (legacy), use it
  if (TEST_HELLO_MULAW_BASE64) {
    const testChunkSize = Buffer.from(TEST_HELLO_MULAW_BASE64, 'base64').length;
    console.log('[exotel-protocol] 🧪 [Exotel] Using pre-recorded "Hello" test chunk (legacy μ-law format)', {
      chunkSize: testChunkSize,
      meetsMinSize: testChunkSize >= EXOTEL_MIN_CHUNK_SIZE_OUTPUT,
      isMultipleOf320: testChunkSize % EXOTEL_CHUNK_MULTIPLE === 0,
      warning: 'Legacy μ-law format - should be updated to 16-bit PCM',
    });
    return TEST_HELLO_MULAW_BASE64;
  }
  
  // Otherwise, generate a test tone in 16-bit PCM format
  // Generate 400ms of audio (1600 samples = 100ms, so 6400 samples = 400ms)
  // This ensures we have a valid chunk that's well above the minimum
  const durationMs = 400;
  const sampleRate = 8000;
  const sampleCount = Math.floor((durationMs / 1000) * sampleRate); // 3200 samples for 400ms
  const bytesPerSample = 2; // 16-bit PCM = 2 bytes per sample
  const chunkSizeBytes = sampleCount * bytesPerSample; // 6400 bytes for 400ms
  
  // Round to nearest multiple of 320 bytes
  const validChunkSizeBytes = roundDownToMultiple(chunkSizeBytes, EXOTEL_CHUNK_MULTIPLE);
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
  onComplete?: (finalSequenceNumber: number) => void
): void {
  if (clientWs.readyState !== WebSocket.OPEN) {
    logger.warn('⚠️ [Exotel] Cannot send test stream - WebSocket not open');
    return;
  }
  
  // Generate test audio chunk (400ms = 6400 bytes at 8kHz 16-bit PCM)
  const testAudioChunk = generateTestPcmChunk();
  const chunkSize = Buffer.from(testAudioChunk, 'base64').length;
  const chunkDurationMs = (chunkSize / (8000 * 2)) * 1000; // Duration in milliseconds (8000 samples/sec * 2 bytes/sample)
  
  // Send 5 seconds of audio (5000ms / chunkDurationMs chunks)
  const totalDurationMs = 5000;
  const chunkCount = Math.ceil(totalDurationMs / chunkDurationMs);
  
  console.log('[exotel-protocol] 🧪 [Exotel] SENDING CONTINUOUS TEST AUDIO STREAM', {
    streamSid,
    startSequenceNumber,
    chunkCount,
    chunkSize,
    chunkDurationMs: Math.floor(chunkDurationMs),
    totalDurationMs,
    format: '8kHz 16-bit PCM (raw/slin)',
    meetsMinSize: chunkSize >= EXOTEL_MIN_CHUNK_SIZE_OUTPUT,
    isMultipleOf320: chunkSize % EXOTEL_CHUNK_MULTIPLE === 0,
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
      console.log('[exotel-protocol] ✅ [Exotel] Test audio stream completed', {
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
      console.log('[exotel-protocol] 🔍 [Exotel] Test message JSON structure:', JSON.stringify(testMediaMessage, null, 2));
      console.log('[exotel-protocol] ⚠️ [Exotel] CRITICAL: Media object contains ONLY payload (no chunk/timestamp keys)');
    }
    
    try {
      clientWs.send(JSON.stringify(testMediaMessage), (error) => {
        if (error) {
          console.log('[exotel-protocol] ❌ [Exotel] Failed to send test chunk', {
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
          console.log('[exotel-protocol] 📤 [Exotel] Test chunk sent successfully', {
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
      console.log('[exotel-protocol] ❌ [Exotel] Exception sending test chunk', {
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

  constructor() {
    // Buffer works with INPUT format (24kHz 16-bit PCM)
    this.minChunkSize = EXOTEL_MIN_CHUNK_SIZE_INPUT;
    this.maxChunkSize = EXOTEL_MAX_CHUNK_SIZE_INPUT;
    this.chunkMultiple = EXOTEL_CHUNK_MULTIPLE_INPUT;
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
        // Aim for chunks around 3200-4800 bytes OUTPUT (100-150ms at 8kHz 16-bit PCM) for lower latency
        // Input: 9600-14400 bytes (3x ratio)
        // Use smaller chunks to reduce latency and send audio more frequently
        const preferredMaxChunkSize = 4800 * PCM24K_TO_PCM8K_RATIO; // 14400 bytes input = 4800 bytes output (150ms at 8kHz)
      
      // Determine chunk size: use preferred max if we have enough, otherwise use what we have
      let chunkSize = Math.min(this.buffer.length, preferredMaxChunkSize);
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
      console.log('[exotel-protocol] 🎤 [Exotel] Audio upsampling (inbound from Exotel to Gemini)', {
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
   * Convert 24kHz 16-bit Linear PCM to 8kHz 16-bit PCM (raw/slin) for Exotel
   * CRITICAL: Proper transformation layer with anti-aliasing resampling
   * Exotel requires: 8kHz, 16-bit PCM (raw/slin, little-endian)
   * 
   * Steps:
   * 1. Convert Base64 to Buffer
   * 2. Convert Buffer to Int16Array (Gemini is 16-bit Little Endian)
   * 3. Resample from 24000Hz to 8000Hz using wave-resampler (handles anti-aliasing)
   * 4. Keep as 16-bit PCM (no encoding needed - Exotel expects raw PCM)
   * 5. Base64 encode for Exotel
   * 
   * Key Fixes:
   * - Endianness: Int16Array automatically handles Little Endian from Buffer
   * - Anti-aliasing: wave-resampler applies proper low-pass filter to prevent aliasing distortion
   * - Format: Output is 16-bit PCM (not μ-law) to match Exotel requirements
   */
function resampleAudio24kTo8k(base64Audio: string): string {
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
      return resampleAudio24kTo8k(truncatedBuffer.toString('base64'));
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
    
    // 3. Resample from 24000Hz to 8000Hz using wave-resampler
    // CRITICAL: This library handles the anti-aliasing filter automatically
    // Without proper filtering, frequencies above 4kHz "fold back" causing garbled/robotic sound
    const resampledSamples = resample(samples, 24000, 8000) as Int16Array;
    
    const outputSampleCount = resampledSamples.length;
    const outputDurationMs = (outputSampleCount / 8000) * 1000; // Duration at 8kHz
    
    // 4. Keep as 16-bit PCM (Exotel expects raw/slin format, not μ-law)
    // CRITICAL: Convert Int16Array to Buffer with explicit Little Endian byte order
    // Exotel requires: 16-bit PCM (little-endian) = s16le format
    // Create a new Buffer and write Int16 values as Little Endian
    const processedData = Buffer.allocUnsafe(outputSampleCount * 2);
    for (let i = 0; i < outputSampleCount; i++) {
      // Write as Little Endian (s16le) - low byte first, high byte second
      processedData.writeInt16LE(resampledSamples[i], i * 2);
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
      console.log('[exotel-protocol] 🎵 [Exotel] Audio format conversion (proper resampling with anti-aliasing)', {
        inputFormat: '24kHz 16-bit Linear PCM (Little Endian)',
        outputFormat: '8kHz 16-bit PCM (raw/slin, Little Endian)',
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
      logger.info('🎵 [Exotel] Audio format conversion (proper resampling with anti-aliasing)', {
        inputFormat: '24kHz 16-bit Linear PCM',
        outputFormat: '8kHz 16-bit PCM (raw/slin)',
        inputSize,
        outputSize,
        resamplingRatio: `${resamplingRatio}:1`,
        sizeRatio: `${compressionRatio}x`,
        durationMatch: Math.abs(inputDurationMs - outputDurationMs) < 5,
        libraries: ['wave-resampler'],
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

  // Get agent configuration
  const agentConfig = await getAgentConfigBySiteId(siteId);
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
  });

  const language = customParams?.language || 'en';
  logger.debug('📝 [Exotel] Building system prompt', {
    language,
    hasSystemPrompt: !!agentConfig.systemPrompt,
  });
  
  const enhancedSystemPrompt = buildFullSystemPrompt(agentConfig.systemPrompt, language);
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

  const sessionId = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const session: SessionInfo = {
    sessionId,
    siteId,
    fingerprint: `exotel_${customParams?.callSid || 'unknown'}`,
    systemPrompt: enhancedSystemPrompt,
    apiKey,
    model: 'models/gemini-2.5-flash-native-audio-preview-12-2025',
    language,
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
  onSessionCreated?: (session: SessionInfo) => void
): Promise<void> {
  console.log('[exotel-protocol] 🔌 [Exotel] Connection handler initialized', {
    hasSession: !!session,
    sessionId: session?.sessionId,
    clientWsReadyState: clientWs.readyState,
  });
  logger.info('🔌 [Exotel] Connection handler initialized', {
    hasSession: !!session,
    sessionId: session?.sessionId,
  });

  let currentSession = session;
  let geminiConnection: GeminiConnection | null = null;
  let streamSid: string | null = null;
  let sequenceNumber = 0;
  let mediaChunkCounter = 0;
  let startTimestamp: number | null = null;
  let audioBuffer: ExotelAudioBuffer | null = null;
  let startMessageReceived = false; // Track if we've received the "start" message from Exotel
  let totalAudioBytesSent = 0; // Track cumulative bytes for timestamp calculation
  let rawMessageCounter = 0; // Track raw messages for logging
  let testChunkSent = false; // Track if we've sent the test chunk
  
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
  
  // Set a timeout to detect if we never receive a start event
  // If we receive media messages but no start event within 5 seconds, likely in-progress stream
  startEventTimeout = setTimeout(() => {
    if (!startMessageReceived && streamSid) {
      streamInProgressDetected = true;
      const timeSinceConnection = Date.now() - connectionStartTime;
      const timeSinceFirstMedia = firstMediaMessageTime 
        ? Date.now() - firstMediaMessageTime 
        : null;
      
      console.log('[exotel-protocol] ⚠️ [Exotel] DETECTED: Stream appears to be already in progress', {
        streamSid,
        timeSinceConnection,
        timeSinceFirstMedia,
        firstMediaChunkNumber,
        messageCount: rawMessageCounter,
        warning: 'No start event received - Exotel may treat us as passive monitor',
        recommendation: 'Consider reconnecting at stream start or sending acknowledgment',
      });
      logger.warn('⚠️ [Exotel] DETECTED: Stream appears to be already in progress', {
        streamSid,
        timeSinceConnection,
        timeSinceFirstMedia,
        firstMediaChunkNumber,
        messageCount: rawMessageCounter,
        warning: 'No start event received - Exotel may treat us as passive monitor',
      });
    } else if (!startMessageReceived && !streamSid) {
      console.log('[exotel-protocol] ⚠️ [Exotel] No start event and no stream_sid received after 5 seconds', {
        messageCount: rawMessageCounter,
        timeSinceConnection: Date.now() - connectionStartTime,
      });
      logger.warn('⚠️ [Exotel] No start event and no stream_sid received after 5 seconds', {
        messageCount: rawMessageCounter,
        timeSinceConnection: Date.now() - connectionStartTime,
      });
    }
  }, 5000); // 5 second timeout

  /**
   * Audio Pacer: Releases audio at real-time rate (16000 bytes/sec)
   * CRITICAL: Exotel requires minimum 3200 bytes (100ms) per chunk to avoid network jitter
   * Chunks must be multiples of 320 bytes
   * This prevents "buffer flood" that causes Exotel to disconnect
   */
  const startPacing = () => {
    if (isPacing) {
      return; // Already running
    }
    
    isPacing = true;
    // Exotel requirements:
    // - Minimum: 3200 bytes (100ms = 8000 samples/sec * 2 bytes/sample * 0.1 sec)
    // - Must be multiple of 320 bytes (20ms = 160 samples * 2 bytes)
    // - Maximum: 100k bytes
    // We'll send chunks of 3200 bytes (100ms) for optimal balance
    const MIN_CHUNK_SIZE = EXOTEL_MIN_CHUNK_SIZE_OUTPUT; // 3200 bytes (100ms)
    const CHUNK_MULTIPLE = EXOTEL_CHUNK_MULTIPLE; // 320 bytes (20ms)
    const releaseInterval = 100; // ms - send every 100ms (matches chunk duration)
    
    console.log('[exotel-protocol] 🎚️ [Exotel] Starting audio pacer', {
      releaseInterval,
      minChunkSize: MIN_CHUNK_SIZE,
      chunkMultiple: CHUNK_MULTIPLE,
      rate: '16000 bytes/sec (real-time for 8kHz 16-bit PCM)',
      note: 'Sending 3200+ byte chunks (100ms) every 100ms - meets Exotel minimum requirement to avoid jitter',
    });
    logger.info('🎚️ [Exotel] Starting audio pacer', {
      releaseInterval,
      minChunkSize: MIN_CHUNK_SIZE,
      chunkMultiple: CHUNK_MULTIPLE,
    });
    
    pacerInterval = setInterval(() => {
      // Only send if we have streamSid and start message received
      if (!streamSid || !startMessageReceived) {
        // Log first few times we're waiting
        if (mediaChunkCounter < 3) {
          console.log('[exotel-protocol] ⏳ [Exotel] Pacer waiting for Exotel to be ready', {
            hasStreamSid: !!streamSid,
            startMessageReceived,
            queueLength: audioQueue.length,
          });
        }
        return; // Wait for Exotel to be ready
      }
      
      // CRITICAL: Exotel requires minimum 3200 bytes to avoid network jitter
      // Only send if we have at least the minimum chunk size
      if (audioQueue.length >= MIN_CHUNK_SIZE) {
        // Calculate the largest multiple of 320 bytes we can send
        // Prefer sending exactly 3200 bytes (100ms) for consistency, but can send more if available
        // Cap at reasonable size (e.g., 6400 bytes = 200ms) to maintain low latency
        const maxPreferredSize = 6400; // 200ms - good balance between latency and efficiency
        const availableSize = Math.min(audioQueue.length, maxPreferredSize);
        const bytesToRelease = Math.floor(availableSize / CHUNK_MULTIPLE) * CHUNK_MULTIPLE;
        
        // Ensure we're sending at least the minimum
        if (bytesToRelease < MIN_CHUNK_SIZE) {
          // Not enough data yet, wait for more
          if (mediaChunkCounter < 3 || mediaChunkCounter % 50 === 0) {
            console.log('[exotel-protocol] ⏳ [Exotel] Waiting for minimum chunk size', {
              queueLength: audioQueue.length,
              minRequired: MIN_CHUNK_SIZE,
              progress: `${Math.round((audioQueue.length / MIN_CHUNK_SIZE) * 100)}%`,
            });
          }
          return;
        }
        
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
            const durationMs = Math.floor((bytesToRelease / (8000 * 2)) * 1000); // 8000 samples/sec * 2 bytes/sample
            
            // Log detailed message structure for first 5 chunks, then summary every 50th
            if (mediaChunkCounter <= 5) {
              console.log('[exotel-protocol] 📤 [Exotel] SENDING AUDIO CHUNK TO EXOTEL', {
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
                  format: '8kHz 16-bit PCM (raw/slin)',
                  durationMs,
                  meetsMinimum: bytesToRelease >= MIN_CHUNK_SIZE ? '✅' : '❌',
                  isMultipleOf320: (bytesToRelease % CHUNK_MULTIPLE === 0) ? '✅' : '❌',
                },
                queueStatus: {
                  queueLength: audioQueue.length,
                  queueDurationMs: Math.floor((audioQueue.length / (8000 * 2)) * 1000), // 8000 samples/sec * 2 bytes/sample
                },
                sequenceNumber: sequenceNumber - 1,
                totalAudioBytesSent,
                rate: `${bytesToRelease} bytes every ${releaseInterval}ms (${durationMs}ms of audio, real-time)`,
                fullMessageLength: messageJson.length,
              });
            } else if (mediaChunkCounter <= 20 || mediaChunkCounter % 50 === 0) {
              console.log('[exotel-protocol] 📤 [Exotel] Paced audio chunk sent', {
                chunk: mediaChunkCounter,
                chunkSize: bytesToRelease,
                durationMs,
                sequenceNumber: sequenceNumber - 1,
                queueLength: audioQueue.length,
                queueDurationMs: Math.floor((audioQueue.length / (8000 * 2)) * 1000), // 8000 samples/sec * 2 bytes/sample
                rate: `${bytesToRelease} bytes every ${releaseInterval}ms (${durationMs}ms of audio, real-time)`,
                totalAudioBytesSent,
                format: '8kHz 16-bit PCM (raw/slin)',
                meetsMinimum: bytesToRelease >= MIN_CHUNK_SIZE ? '✅' : '❌',
              });
            }
            
            clientWs.send(messageJson, (error) => {
              if (error) {
                console.log('[exotel-protocol] ❌ [Exotel] Error sending paced audio chunk', {
                  error: error.message,
                  sequenceNumber: sequenceNumber - 1,
                  chunk: mediaChunkCounter,
                });
                logger.error('❌ [Exotel] Error sending paced audio chunk', {
                  error: error.message,
                  sequenceNumber: sequenceNumber - 1,
                });
              } else if (mediaChunkCounter <= 5) {
                console.log('[exotel-protocol] ✅ [Exotel] Audio chunk sent successfully', {
                  chunk: mediaChunkCounter,
                  sequenceNumber: sequenceNumber - 1,
                  chunkSize: bytesToRelease,
                });
              }
            });
          } catch (error) {
            console.log('[exotel-protocol] ❌ [Exotel] Exception sending paced audio chunk', {
              error: error instanceof Error ? error.message : String(error),
              sequenceNumber: sequenceNumber - 1,
            });
            logger.error('❌ [Exotel] Exception sending paced audio chunk', {
              error: error instanceof Error ? error.message : String(error),
            });
          }
        }
      } else if (geminiStreamClosed && audioQueue.length === 0) {
        // Stop pacer if Gemini is done and buffer is empty
        console.log('[exotel-protocol] 🛑 [Exotel] Stopping audio pacer - Gemini closed and queue empty', {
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

  // Helper to initialize Gemini connection
  const initializeGeminiConnection = (sessionInfo: SessionInfo) => {
    logger.info('🔗 [Exotel] Initializing Gemini connection', {
      sessionId: sessionInfo.sessionId,
      siteId: sessionInfo.siteId,
    });
    
    if (geminiConnection) {
      geminiConnection.close();
    }
    
    // Initialize audio buffer for chunking
    if (!audioBuffer) {
      audioBuffer = new ExotelAudioBuffer();
    }
    
    geminiConnection = createGeminiConnection(sessionInfo, {
    onAudioReceived: (audioData: string, mimeType: string) => {
      // Log ALL audio received from Gemini to track if it's working
      console.log('[exotel-protocol] 🎵 [Exotel] Audio received from Gemini', {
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
          console.log('[exotel-protocol] ⚠️ [Exotel] Audio received from Gemini but cannot send - waiting for Exotel start message', {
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
          console.log('[exotel-protocol] 🎵 [Exotel] First audio received from Gemini', {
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
          console.log('[exotel-protocol] 🔄 [Exotel] Processing chunks from buffer', {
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
            const minRequired = EXOTEL_MIN_CHUNK_SIZE_INPUT;
            const progress = bufferLength >= minRequired ? '✅ Ready' : `${bufferLength}/${minRequired} bytes (${Math.round((bufferLength / minRequired) * 100)}%)`;
            console.log('[exotel-protocol] 📦 [Exotel] Audio added to buffer (waiting for more data)', {
              audioDataLength: pcmAudio.length,
              bufferLength,
              minRequired,
              progress,
              mediaChunkCounter,
            });
          }
        }
        
        for (const chunk of chunks) {
        // Convert from 24kHz 16-bit PCM (from buffer) to 8kHz 16-bit PCM (Exotel requirement)
        // This is the critical step - Exotel requires 8kHz 16-bit PCM (raw/slin), not 24kHz PCM
        const inputChunkSize = Buffer.from(chunk, 'base64').length;
        const convertedChunk = resampleAudio24kTo8k(chunk); // Convert 24kHz PCM → 8kHz PCM
        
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
        
        const chunkSize = chunkBuffer.length; // This is now the OUTPUT size (8kHz 16-bit PCM)
        
        // Log conversion for first few chunks
        if (mediaChunkCounter < 3) {
          console.log('[exotel-protocol] 🔄 [Exotel] Chunk converted for Exotel', {
            chunk: mediaChunkCounter + 1,
            inputSize: inputChunkSize,
            inputFormat: '24kHz 16-bit PCM',
            outputSize: chunkSize,
            outputFormat: '8kHz 16-bit PCM (raw/slin)',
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
        
        // Verify converted chunk meets Exotel requirements (for OUTPUT: 8kHz 16-bit PCM):
        // Since we're using a pacer that sends 320-byte chunks, we only need to check:
        // 1. Must be multiple of 320 bytes - prevents 20ms waits and audio gaps
        // 2. Maximum: 100k bytes - prevents timeouts
        // Note: Minimum size check removed - pacer handles chunking into 320-byte pieces
        // 320 bytes = 160 samples * 2 bytes/sample = 20ms at 8kHz
        if (chunkSize < 320) {
          logger.warn('⚠️ [Exotel] Converted chunk too small (less than 320 bytes)', {
            chunkSize,
            note: 'Chunks must be at least 320 bytes (20ms at 8kHz 16-bit PCM = 160 samples)',
          });
          continue;
        }
        
        if (chunkSize > EXOTEL_MAX_CHUNK_SIZE_OUTPUT) {
          logger.error('❌ [Exotel] Converted chunk too large (may cause timeouts)', {
            chunkSize,
            maxAllowed: EXOTEL_MAX_CHUNK_SIZE_OUTPUT,
            excess: chunkSize - EXOTEL_MAX_CHUNK_SIZE_OUTPUT,
          });
          continue;
        }
        
        // CRITICAL: Buffer alignment strategy
        // Exotel requires chunks to be multiples of 320 bytes (20ms at 8kHz 16-bit PCM = 160 samples * 2 bytes)
        // We accumulate converted audio in exotelBuffer and only transfer
        // aligned chunks (multiples of 320 bytes) to the pacer queue
        
        // Add converted audio to alignment buffer
        exotelBuffer = Buffer.concat([exotelBuffer, chunkBuffer]);
        
        // Exotel requirements: minimum 3200 bytes (100ms = 1600 samples * 2 bytes) and must be multiple of 320 bytes
        const CHUNK_MULTIPLE = EXOTEL_CHUNK_MULTIPLE; // 320 bytes (20ms = 160 samples * 2 bytes)
        const MIN_SEND_SIZE = EXOTEL_MIN_CHUNK_SIZE_OUTPUT; // 3200 bytes (3.2k = 100ms = 1600 samples * 2 bytes)
        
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
            console.log('[exotel-protocol] 📦 [Exotel] Aligned audio transferred to pacer', {
              transferredSize: dataToSend.length,
              alignedChunks: sendableLength / CHUNK_MULTIPLE,
              remainingInBuffer: exotelBuffer.length,
              pacerQueueLength: audioQueue.length,
              note: `Sent ${sendableLength} bytes (${sendableLength / CHUNK_MULTIPLE} × 320-byte chunks), kept ${exotelBuffer.length} bytes in buffer`,
            });
          }
          
          // Start pacer if not already running
          if (!isPacing) {
            console.log('[exotel-protocol] 🚀 [Exotel] Starting pacer - first aligned audio chunk ready', {
              alignedChunkSize: dataToSend.length,
              queueLength: audioQueue.length,
              queueDurationMs: Math.floor((audioQueue.length / 8000) * 1000),
            });
            startPacing();
          }
        } else {
          // Buffer is accumulating but not yet at minimum size
          // Log first few and then every 10th to track progress
          if (mediaChunkCounter < 5 || mediaChunkCounter % 10 === 0) {
            console.log('[exotel-protocol] 📥 [Exotel] Audio buffered (waiting for alignment)', {
              convertedChunkSize: chunkSize,
              bufferLength: exotelBuffer.length,
              minRequired: MIN_SEND_SIZE,
              progress: `${exotelBuffer.length}/${MIN_SEND_SIZE} bytes (${Math.round((exotelBuffer.length / MIN_SEND_SIZE) * 100)}%)`,
              note: 'Accumulating until we have 3200+ bytes (100ms) aligned to 320-byte boundaries (20ms chunks)',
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
      // Exotel doesn't have a text message type
      logger.debug('💬 [Exotel] Text from Gemini', { textLength: text.length });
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
    onClose: () => {
      logger.info('🔌 [Exotel] Gemini connection closed');
      geminiStreamClosed = true; // Mark Gemini stream as closed so pacer can stop when queue is empty
      console.log('[exotel-protocol] 🛑 [Exotel] Gemini stream closed - pacer will stop when queue is empty', {
        queueLength: audioQueue.length,
        queueDurationMs: Math.floor((audioQueue.length / (8000 * 2)) * 1000), // 8000 samples/sec * 2 bytes/sample
      });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    },
    });
  };

  // Initialize connection if session is available
  if (currentSession) {
    console.log('[exotel-protocol] ✅ [Exotel] Session available at connection start, initializing Gemini', {
      sessionId: currentSession.sessionId,
      siteId: currentSession.siteId,
    });
    try {
      initializeGeminiConnection(currentSession);
    } catch (error) {
      logger.error('❌ [Exotel] Error initializing Gemini connection', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    console.log('[exotel-protocol] ⚠️ [Exotel] No session at connection start - will wait for start event or create from custom parameters', {
      note: 'If connecting to in-progress stream, session may need to be created from start event custom parameters',
    });
    logger.warn('⚠️ [Exotel] No session at connection start - will wait for start event');
  }

  // Handle messages from Exotel
  console.log('[exotel-protocol] 📡 [Exotel] Message handler registered, waiting for Exotel messages');
  logger.info('📡 [Exotel] Message handler registered, waiting for Exotel messages');
  
  clientWs.on('message', async (data: WebSocket.Data) => {
    rawMessageCounter++;
    const rawData = data.toString();
    const messageTimestamp = Date.now();
    
    // Only log raw messages for non-media events to reduce spam
    // Media messages are logged separately when processed
    const isMediaEvent = rawData.includes('"event":"media"');
    if (!isMediaEvent) {
      console.log('[exotel-protocol] 📥 [Exotel] RAW MESSAGE RECEIVED', {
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
        console.log('[exotel-protocol] ❌ [Exotel] Failed to parse incoming message', {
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
        
        console.log('[exotel-protocol] 📊 [Exotel] EVENT SUMMARY (first ' + rawMessageCounter + ' messages)', {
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
        console.log('[exotel-protocol] 📥 [Exotel] ✅ EVENT RECEIVED', {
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
            console.log('[exotel-protocol] ✅ [Exotel] Connected event received - waiting for start message', {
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
            console.log('[exotel-protocol] ❌ [Exotel] ERROR EVENT RECEIVED', {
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
            startTimestamp = Date.now();
            sequenceNumber = 0;
            mediaChunkCounter = 0;
            totalAudioBytesSent = 0;
            startMessageReceived = true; // ✅ This is the ONLY place we set this to true
            
            const timeSinceConnection = Date.now() - connectionStartTime;
            const wasInProgress = firstMediaMessageTime !== null;
            
            console.log('[exotel-protocol] 🚀 [Exotel] ✅ START EVENT RECEIVED - Audio sending now enabled', {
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
            logger.info('🚀 [Exotel] ✅ START EVENT RECEIVED - Audio sending now enabled', {
              streamSid,
              callSid: startMsg.start?.call_sid,
              customParameters: startMsg.start?.custom_parameters,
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
              
              console.log('[exotel-protocol] 📥 [Exotel] FIRST MEDIA MESSAGE RECEIVED', {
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
                console.log('[exotel-protocol] ⚠️ [Exotel] LIKELY IN-PROGRESS STREAM DETECTED', {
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
              console.log('[exotel-protocol] 📝 [Exotel] Extracted streamSid from first media message', { 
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
                  console.log('[exotel-protocol] ⚠️ [Exotel] Sending test audio on in-progress stream - playback may not work', {
                    streamSid,
                    warning: 'Exotel may treat us as passive monitor if we connected mid-stream',
                  });
                  logger.warn('⚠️ [Exotel] Sending test audio on in-progress stream - playback may not work', {
                    streamSid,
                  });
                }
                
              }
            }
            
            // Process audio if startMessageReceived is true (now set on first media event)
            if (!startMessageReceived) {
              if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                console.log('[exotel-protocol] ⏳ [Exotel] Waiting for first media event to enable audio processing', {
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
                console.log('[exotel-protocol] ⚠️ [Exotel] Cannot process audio - no session', {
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
              console.log('[exotel-protocol] 🔗 [Exotel] Initializing Gemini connection (late initialization)', {
                sessionId: currentSession.sessionId,
                siteId: currentSession.siteId,
              });
              initializeGeminiConnection(currentSession);
              break; // Wait for next message to check if connection is ready
            }
            
            if (!geminiConnection.isReady()) {
              if (rawMessageCounter <= 5 || rawMessageCounter % 10 === 0) {
                console.log('[exotel-protocol] ⏳ [Exotel] Gemini connection not ready yet', {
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
                console.log('[exotel-protocol] 🎤 [Exotel] Sending audio to Gemini', {
                  messageNumber: rawMessageCounter,
                  audioPayloadLength: audioPayload.length,
                  streamSid,
                  geminiReady: geminiConnection.isReady(),
                });
              }
              
              try {
                // Upsample from Exotel's 8kHz 16-bit PCM to Gemini's 16kHz 16-bit PCM
                // Using 16kHz as it's a good balance between quality and bandwidth
                // (Can also use 24kHz to match Gemini's output rate)
                const geminiAudio = resampleAudio8kTo16k(audioPayload, 16000);
                
                if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                  console.log('[exotel-protocol] ✅ [Exotel] Audio upsampled and sending to Gemini', {
                    messageNumber: rawMessageCounter,
                    inputSize: audioPayload.length,
                    inputFormat: '8kHz 16-bit PCM (from Exotel)',
                    outputSize: geminiAudio.length,
                    outputFormat: '16kHz 16-bit PCM (for Gemini)',
                    geminiReady: geminiConnection.isReady(),
                  });
                }
                
                // Send to Gemini with correct sample rate
                geminiConnection.sendAudio(geminiAudio, 16000);
                
                if (rawMessageCounter <= 5 || rawMessageCounter % 50 === 0) {
                  console.log('[exotel-protocol] 📤 [Exotel] Audio sent to Gemini successfully', {
                    messageNumber: rawMessageCounter,
                  });
                }
              } catch (error) {
                console.log('[exotel-protocol] ❌ [Exotel] Error processing audio for Gemini', {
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
                console.log('[exotel-protocol] ⚠️ [Exotel] Media message has no audio payload', {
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
            logger.info('🛑 [Exotel] Stop event received', {
              reason: stopMsg.stop?.reason,
              callSid: stopMsg.stop?.call_sid,
            });
            
            // Flush any remaining audio in buffer
            if (audioBuffer) {
              const remainingChunk = audioBuffer.flush();
              if (remainingChunk) {
                // Convert from 24kHz PCM to 8kHz PCM (same as regular chunks)
                const convertedChunk = resampleAudio24kTo8k(remainingChunk);
                const convertedChunkBuffer = Buffer.from(convertedChunk, 'base64');
                
                // Add to alignment buffer (will be handled by normal flow or flushed below)
                exotelBuffer = Buffer.concat([exotelBuffer, convertedChunkBuffer]);
              }
            }
            
            // Flush alignment buffer: send any remaining aligned chunks
            // Even if less than 3200 bytes, send what we can (aligned to 320-byte boundaries)
            if (exotelBuffer.length > 0) {
              const CHUNK_MULTIPLE = EXOTEL_CHUNK_MULTIPLE; // 320 bytes
              const sendableLength = Math.floor(exotelBuffer.length / CHUNK_MULTIPLE) * CHUNK_MULTIPLE;
              
              if (sendableLength > 0) {
                // Transfer aligned chunk(s) to pacer queue
                const dataToSend = exotelBuffer.slice(0, sendableLength);
                exotelBuffer = exotelBuffer.slice(sendableLength);
                audioQueue = Buffer.concat([audioQueue, dataToSend]);
                
                const remainingAfterFlush = exotelBuffer.length;
                console.log('[exotel-protocol] 🧹 [Exotel] Flushed alignment buffer', {
                  flushedSize: dataToSend.length,
                  alignedChunks: sendableLength / CHUNK_MULTIPLE,
                  remainingInBuffer: remainingAfterFlush,
                  note: remainingAfterFlush > 0 
                    ? `${remainingAfterFlush} bytes remain (not aligned to 320-byte boundary, will be discarded)`
                    : 'All buffered audio flushed',
                });
              } else if (exotelBuffer.length > 0) {
                // Less than 320 bytes remaining - log but don't send (not aligned)
                console.log('[exotel-protocol] ⚠️ [Exotel] Discarding unaligned remainder', {
                  remainingSize: exotelBuffer.length,
                  note: 'Less than 320 bytes - cannot send (Exotel requires multiples of 320 bytes)',
                });
                exotelBuffer = Buffer.alloc(0); // Clear buffer
              }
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
            console.log('[exotel-protocol] 📍 [Exotel] Mark event received', {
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
            console.log('[exotel-protocol] 🧹 [Exotel] Clear event received', {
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
            console.log('[exotel-protocol] ❓ [Exotel] Unknown event type received', {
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
    
    // Clean up audio pacer
    if (pacerInterval) {
      clearInterval(pacerInterval);
      pacerInterval = null;
      isPacing = false;
      console.log('[exotel-protocol] 🛑 [Exotel] Audio pacer stopped (WebSocket closed)', {
        remainingQueueLength: audioQueue.length,
      });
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
    console.log('[exotel-protocol] 🔌 [Exotel] Client WebSocket closed - FINAL SUMMARY', {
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
    if (geminiConnection) {
      geminiConnection.close();
    }
  });
}

