/**
 * Lightweight client-side VAD (voice activity detection) for PCM16 audio.
 * Operates on short frames and classifies them as speech vs silence by RMS energy.
 * Designed to be cheap enough to run in the browser on each audio chunk.
 */
export interface SimpleVADOptions {
  /** Sample rate of the PCM16 audio (e.g. 16000). */
  sampleRate: number;
  /** Expected frame duration in ms (for logging / tuning only). */
  frameDurationMs?: number;
  /**
   * RMS threshold for classifying a frame as speech.
   * 0.0–1.0 range, where 1.0 is full-scale 16-bit PCM.
   * Typical values: 0.01–0.05 depending on mic/noise.
   */
  voiceThreshold?: number;
  /**
   * Minimum duration of continuous silence (in ms) before we consider the user to have stopped speaking.
   * This is not enforced in this class directly, but is provided for callers that want to track silence windows.
   */
  minSilenceDurationMs?: number;
}

export interface VADFrameResult {
  /** True when this frame is classified as speech (above threshold). */
  isSpeech: boolean;
  /** Root-mean-square energy of the frame in 0.0–1.0 range. */
  rms: number;
}

export class SimpleVAD {
  private readonly sampleRate: number;
  private readonly frameDurationMs: number;
  private readonly voiceThreshold: number;
  private readonly minSilenceDurationMs: number;

  constructor(options: SimpleVADOptions) {
    this.sampleRate = options.sampleRate;
    this.frameDurationMs = options.frameDurationMs ?? 100;
    this.voiceThreshold = options.voiceThreshold ?? 0.02;
    this.minSilenceDurationMs = options.minSilenceDurationMs ?? 600;
  }

  /**
   * Update VAD state from a single PCM16 frame provided as Base64.
   * Returns per-frame classification and RMS; callers can aggregate over time if needed.
   */
  updateFromBase64Pcm16(base64Pcm16: string): VADFrameResult {
    // Decode Base64 string into Uint8Array
    const binary = atob(base64Pcm16);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    // Interpret as little-endian 16-bit signed PCM
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const sampleCount = Math.floor(view.byteLength / 2);
    if (sampleCount === 0) {
      return { isSpeech: false, rms: 0 };
    }

    let sumSquares = 0;
    for (let i = 0; i < sampleCount; i++) {
      const sample = view.getInt16(i * 2, true);
      const norm = sample / 32768;
      sumSquares += norm * norm;
    }

    const rms = Math.sqrt(sumSquares / sampleCount);
    const isSpeech = rms >= this.voiceThreshold;

    return { isSpeech, rms };
  }

  /**
   * Expose silence window for callers that want to compute "has user likely stopped speaking?"
   * This class does not track time itself; use this together with timestamps in the calling code.
   */
  getMinSilenceDurationMs(): number {
    return this.minSilenceDurationMs;
  }
}

