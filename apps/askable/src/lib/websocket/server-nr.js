/**
 * Server-side noise reduction (NR) adapter.
 *
 * Design constraints:
 * - NR is used ONLY for activity detection / analysis (e.g. VAD RMS computation).
 * - Raw audio sent to Gemini MUST remain unchanged to avoid any quality regressions.
 * - NR is opt-in via `session.serverNREnabled === true` and requires a model path.
 *
 * Backends:
 * - `rnnoise` (preferred): native RNNoise via N-API addon in `src/lib/native/rnnoise`
 * - `onnx` (fallback/experimental): ONNX Runtime model (kept for compatibility)
 */

function pcm16Base64ToFloat32(base64) {
  const buf = Buffer.from(base64, 'base64');
  const sampleCount = Math.floor(buf.length / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = buf.readInt16LE(i * 2) / 32768;
  }
  return out;
}

function float32ToPcm16Base64(float32) {
  const buf = Buffer.alloc(float32.length * 2);
  for (let i = 0; i < float32.length; i++) {
    const x = Math.max(-1, Math.min(1, float32[i]));
    buf.writeInt16LE(Math.round(x * 32767), i * 2);
  }
  return buf.toString('base64');
}

function splitIntoFrames(samples, frameSize) {
  const frames = [];
  for (let i = 0; i < samples.length; i += frameSize) {
    const frame = samples.subarray(i, Math.min(i + frameSize, samples.length));
    if (frame.length === frameSize) {
      frames.push(frame);
    } else {
      // Zero-pad last frame to frameSize to satisfy fixed-shape models
      const padded = new Float32Array(frameSize);
      padded.set(frame);
      frames.push(padded);
    }
  }
  return frames;
}

function concatFrames(frames, originalLength) {
  const total = frames.reduce((acc, f) => acc + f.length, 0);
  const out = new Float32Array(total);
  let o = 0;
  for (const f of frames) {
    out.set(f, o);
    o += f.length;
  }
  return out.subarray(0, originalLength);
}

function createServerNR(options = {}) {
  const backend = options.backend || process.env.ASKABLE_SERVER_NR_BACKEND || 'rnnoise';
  const modelPath = options.modelPath || process.env.ASKABLE_SERVER_NR_MODEL_PATH;
  const inputName = options.inputName || process.env.ASKABLE_SERVER_NR_INPUT_NAME || 'input';
  const outputName = options.outputName || process.env.ASKABLE_SERVER_NR_OUTPUT_NAME || 'output';
  const frameSizeSamples = Number(options.frameSizeSamples || process.env.ASKABLE_SERVER_NR_FRAME_SAMPLES || 160);
  const logger = options.logger;
  const sessionId = options.sessionId;

  let ort = null;
  let session = null;
  let rnnoise = null;
  let rnnoiseProc = null;
  let disabledReason = null;

  async function init() {
    if (backend === 'rnnoise') {
      try {
        // eslint-disable-next-line global-require
        rnnoise = require('@/lib/native/rnnoise');
        rnnoiseProc = new rnnoise.RNNoiseProcessor();
        if (logger?.info) {
          logger.info('🔇 [VoiceProxy][NR] RNNoise native backend enabled', { sessionId });
        }
        return true;
      } catch (err) {
        disabledReason = err?.message || String(err);
        if (logger?.warn) {
          logger.warn('🔇 [VoiceProxy][NR] RNNoise backend not available; falling back to pass-through', {
            sessionId,
            error: disabledReason,
          });
        }
        rnnoise = null;
        rnnoiseProc = null;
        return false;
      }
    }

    // onnx fallback
    if (!modelPath || typeof modelPath !== 'string') {
      disabledReason = 'NR model path not configured';
      return false;
    }
    try {
      // eslint-disable-next-line global-require
      ort = require('onnxruntime-node');
      session = await ort.InferenceSession.create(modelPath, {});
      if (logger?.info) {
        logger.info('🔇 [VoiceProxy][NR] Loaded ONNX NR model', {
          sessionId,
          modelPath,
          inputName,
          outputName,
          frameSizeSamples,
        });
      }
      return true;
    } catch (err) {
      disabledReason = err?.message || String(err);
      if (logger?.warn) {
        logger.warn('🔇 [VoiceProxy][NR] Failed to load ONNX NR model; falling back to pass-through', {
          sessionId,
          error: disabledReason,
        });
      }
      session = null;
      return false;
    }
  }

  function isReady() {
    return !!rnnoiseProc || !!session;
  }

  function getDisabledReason() {
    return disabledReason;
  }

  /**
   * Denoise base64 PCM16 for analysis purposes.
   * Returns the original audio if NR is not ready or inference fails.
   */
  async function denoiseBase64Pcm16ForAnalysis(base64Pcm16) {
    if (rnnoiseProc) {
      // NOTE: RNNoise operates on 48kHz 10ms frames (480 samples).
      // We are using it for analysis only; simplest approach is:
      // - treat incoming 16kHz audio as if it were 48kHz by upsampling 3x (linear)
      // - run RNNoise per 480-sample frame
      // - downsample back to 16kHz (pick every 3rd sample)
      //
      // This is intentionally conservative and avoids changing what Gemini hears.
      try {
        const samples16 = pcm16Base64ToFloat32(base64Pcm16);
        const up = new Float32Array(samples16.length * 3);
        for (let i = 0; i < samples16.length; i++) {
          const s0 = samples16[i];
          const s1 = i + 1 < samples16.length ? samples16[i + 1] : s0;
          up[i * 3] = s0;
          up[i * 3 + 1] = s0 + (s1 - s0) * (1 / 3);
          up[i * 3 + 2] = s0 + (s1 - s0) * (2 / 3);
        }

        const frames = splitIntoFrames(up, 480);
        const outFrames = frames.map((frame) => rnnoiseProc.processFrame(frame));
        const denoised48 = concatFrames(outFrames, up.length);

        const down = new Float32Array(samples16.length);
        for (let i = 0; i < down.length; i++) down[i] = denoised48[i * 3];
        return float32ToPcm16Base64(down);
      } catch (err) {
        if (logger?.debug) {
          logger.debug('🔇 [VoiceProxy][NR] RNNoise processing failed; using raw audio for analysis', {
            sessionId,
            error: err?.message || String(err),
          });
        }
        return base64Pcm16;
      }
    }

    if (!session || !ort) return base64Pcm16;
    try {
      const samples = pcm16Base64ToFloat32(base64Pcm16);
      const frames = splitIntoFrames(samples, frameSizeSamples);

      const outFrames = [];
      for (const frame of frames) {
        // Most simple audio ONNX models accept [1, N] float32.
        const inputTensor = new ort.Tensor('float32', frame, [1, frame.length]);
        const feeds = { [inputName]: inputTensor };
        const results = await session.run(feeds);
        const out = results?.[outputName];
        if (!out || !out.data) {
          // If the output name doesn't match, bail out to pass-through.
          return base64Pcm16;
        }
        // ORT returns TypedArray; normalize to Float32Array.
        const outData = out.data instanceof Float32Array ? out.data : Float32Array.from(out.data);
        // Expect [1, N] -> N
        outFrames.push(outData.length === frame.length ? outData : outData.subarray(0, frame.length));
      }

      const denoised = concatFrames(outFrames, samples.length);
      return float32ToPcm16Base64(denoised);
    } catch (err) {
      if (logger?.debug) {
        logger.debug('🔇 [VoiceProxy][NR] NR inference failed; using raw audio for analysis', {
          sessionId,
          error: err?.message || String(err),
        });
      }
      return base64Pcm16;
    }
  }

  return {
    init,
    isReady,
    getDisabledReason,
    denoiseBase64Pcm16ForAnalysis,
  };
}

module.exports = {
  createServerNR,
};

