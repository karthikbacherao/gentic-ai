/**
 * Server-side VAD (voice activity detection) for base64 PCM16 audio.
 *
 * Goals:
 * - Cheap RMS-based detection (no DSP deps)
 * - Robust vs steady noise: adaptive noise floor + hysteresis + debounced start
 * - Emit manual activity markers for Gemini v1beta WS when automatic VAD is disabled:
 *   - realtimeInput.activityStart
 *   - realtimeInput.activityEnd
 *
 * Do NOT emit realtimeInput.audioStreamEnd in this mode. Gemini Live docs:
 * when automaticActivityDetection.disabled=true, interrupt the stream with activityEnd only;
 * sending audioStreamEnd then continuing with activityStart/audio causes 1007
 * "Precondition check failed."
 *
 * Tuning: "more aggressive" vs "less aggressive"
 * - More aggressive (fewer false positives, but may miss short/quiet utterances):
 *   - Increase `startAbsThreshold` and/or `startNoiseMultiplier`
 *   - Increase `startDebounceMs`
 *   - Increase `minSilenceMs` only if you're seeing premature cutoffs; otherwise keep it modest
 * - Less aggressive (catch short utterances, but higher noise risk):
 *   - Decrease `startAbsThreshold` and/or `startNoiseMultiplier`
 *   - Decrease `startDebounceMs`
 *   - Decrease `minSilenceMs` (ends sooner; can cut trailing phonemes if too low)
 *
 * Affective dialog / prosody note:
 * Gemini can use prosody/intonation (timing, emphasis, pauses) for empathetic responses.
 * This VAD can affect those cues if it:
 * - Drops too much near-threshold audio at the start (over-debounce / too-high start threshold), or
 * - Ends a segment too early (minSilenceMs too low), truncating trailing intonation,
 * - Splits one utterance into multiple activity windows (over-sensitive end detection).
 *
 * Mitigation: keep a small pre-roll, avoid overly aggressive start thresholds, and prefer a slightly
 * longer `minSilenceMs` over frequent segment splits if affective/prosody behavior regresses.
 *
 * This is intentionally stateful. Create one instance per websocket session.
 */
function computeRmsFromBase64Pcm16(base64Pcm16) {
  try {
    const buf = Buffer.from(base64Pcm16, 'base64');
    const sampleCount = Math.floor(buf.length / 2);
    if (sampleCount <= 0) return 0;
    let sumSquares = 0;
    for (let i = 0; i < sampleCount; i++) {
      const sample = buf.readInt16LE(i * 2);
      const norm = sample / 32768;
      sumSquares += norm * norm;
    }
    return Math.sqrt(sumSquares / sampleCount);
  } catch {
    return 0;
  }
}

function estimateChunkDurationMs(base64Pcm16, sampleRate, fallbackMs) {
  try {
    const byteLen = Buffer.from(base64Pcm16, 'base64').length;
    const samples = Math.floor(byteLen / 2);
    if (samples > 0) return Math.max(1, Math.round((samples / sampleRate) * 1000));
  } catch {
    // ignore
  }
  return fallbackMs;
}

function createServerVad(options = {}) {
  const sampleRate = options.sampleRate ?? 16000;
  const frameDurationMs = options.frameDurationMs ?? 100;
  const log = options.logger;
  const sessionId = options.sessionId;
  // Optional: transform audio chunk for analysis (e.g. apply NR) without affecting what is sent to Gemini.
  const getAnalysisChunk =
    typeof options.getAnalysisChunk === 'function' ? options.getAnalysisChunk : async (b64) => b64;

  // Tuning (see voice-proxy history):
  const START_ABS_THRESHOLD = options.startAbsThreshold ?? 0.03;
  const CONTINUE_ABS_THRESHOLD = options.continueAbsThreshold ?? 0.02;
  const START_NOISE_MULTIPLIER = options.startNoiseMultiplier ?? 2.5;
  const CONTINUE_NOISE_MULTIPLIER = options.continueNoiseMultiplier ?? 2.0;
  const NOISE_FLOOR_EMA_ALPHA = options.noiseFloorEmaAlpha ?? 0.05;
  const MAX_NOISE_FLOOR_RMS = options.maxNoiseFloorRms ?? 0.05;
  const START_DEBOUNCE_MS = options.startDebounceMs ?? 150;
  // How long we must keep receiving (near-)silent audio frames before ending a segment.
  // Higher values reduce premature ends during brief pauses, at the cost of a slightly
  // slower "user finished speaking" detection.
  const MIN_SILENCE_MS = options.minSilenceMs ?? 1100;

  const prerollMaxChunks = options.prerollMaxChunks ?? 3;

  let activityActive = false;
  let speechAccumMs = 0;
  let silenceAccumMs = 0;
  let audioStreamEnded = false;
  let hasSeenSpeech = false;
  let noiseFloorRms = options.noiseFloorSeed ?? 0.008;
  const preRoll = [];

  function isActive() {
    return activityActive;
  }

  function reset() {
    activityActive = false;
    speechAccumMs = 0;
    silenceAccumMs = 0;
    audioStreamEnded = false;
    hasSeenSpeech = false;
    preRoll.length = 0;
  }

  /**
   * Update VAD with one chunk and return what to emit.
   *
   * Returns:
   * - shouldForward: boolean (only forward audio when activityActive after debounce)
   * - flushPreRoll: base64 chunks to send before current chunk (only once, when segment starts)
   * - emit: array of realtimeInput messages to send to Gemini (activityStart/end, audioStreamEnd)
   * - debug: thresholds for optional logging
   */
  async function updateFromBase64Chunk(base64Pcm16, context = {}) {
    const analysisChunk = await getAnalysisChunk(base64Pcm16);
    const rms = computeRmsFromBase64Pcm16(analysisChunk);
    const chunkDurationMs = estimateChunkDurationMs(analysisChunk, sampleRate, frameDurationMs);

    // Update adaptive noise floor only when not in an active segment.
    if (!activityActive) {
      const clamped = Math.min(Math.max(rms, 0), 1);
      noiseFloorRms = (1 - NOISE_FLOOR_EMA_ALPHA) * noiseFloorRms + NOISE_FLOOR_EMA_ALPHA * clamped;
      noiseFloorRms = Math.min(noiseFloorRms, MAX_NOISE_FLOOR_RMS); // set a max noise floor RMS
    }

    const bargeInGuard = context?.bargeInGuard === true;
    const allowStart = context?.allowStart !== false; // default: allowed
    // When barge-in guard is on (immediately after agent spoke), be slightly more conservative,
    // but still allow short utterances like "yes"/"no" to get through quickly.
    const startAbs = bargeInGuard ? Math.max(START_ABS_THRESHOLD, 0.035) : START_ABS_THRESHOLD;
    const startMult = bargeInGuard ? Math.max(START_NOISE_MULTIPLIER, 3.0) : START_NOISE_MULTIPLIER;
    const startDebounceMs = bargeInGuard ? Math.max(START_DEBOUNCE_MS, 180) : START_DEBOUNCE_MS;

    const startThreshold = Math.max(startAbs, noiseFloorRms * startMult);
    const continueThreshold = Math.max(CONTINUE_ABS_THRESHOLD, noiseFloorRms * CONTINUE_NOISE_MULTIPLIER);
    let speechNow = activityActive ? rms >= continueThreshold : rms >= startThreshold;

    // If we're not currently in a speech segment and start is not allowed (e.g. during first intro),
    // force "no speech" so we don't open a new activity window for barge-in.
    if (!activityActive && !allowStart) {
      speechNow = false;
    }

    const emit = [];
    let flushPreRoll = null;

    if (speechNow) {
      hasSeenSpeech = true;
      audioStreamEnded = false;
      silenceAccumMs = 0;
      speechAccumMs += chunkDurationMs;

      if (!activityActive) {
        // Pre-roll uses RAW audio to avoid affecting what Gemini hears.
        preRoll.push(base64Pcm16);
        if (preRoll.length > prerollMaxChunks) preRoll.shift();
      }

      if (!activityActive && speechAccumMs >= startDebounceMs) {
        activityActive = true;
        speechAccumMs = 0;
        flushPreRoll = preRoll.splice(0, preRoll.length);
        emit.push({ realtimeInput: { activityStart: {} } });
        if (log?.debug) {
          log.debug('🎙️ [VoiceProxy][VAD] Sent activityStart to Gemini', {
            sessionId,
            rms,
            startThreshold,
            noiseFloor: noiseFloorRms,
            bargeInGuard,
          });
        }
      }
    } else {
      speechAccumMs = 0;
      if (!activityActive) {
        preRoll.push(base64Pcm16);
        if (preRoll.length > prerollMaxChunks) preRoll.shift();
      }

      if (activityActive && hasSeenSpeech && !audioStreamEnded) {
        silenceAccumMs += chunkDurationMs;
        if (silenceAccumMs >= MIN_SILENCE_MS) {
          audioStreamEnded = true;
          silenceAccumMs = 0;
          activityActive = false;
          preRoll.length = 0;

          // Manual VAD: activityEnd only (never audioStreamEnd mid-session).
          emit.push({ realtimeInput: { activityEnd: {} } });

          if (log?.debug) {
            log.debug('🔇 [VoiceProxy][VAD] Sent activityEnd to Gemini (silence window)', {
              sessionId,
              rms,
              continueThreshold,
              noiseFloor: noiseFloorRms,
              silenceMs: MIN_SILENCE_MS,
            });
          }
        }
      }
    }

    return {
      rms,
      chunkDurationMs,
      noiseFloorRms,
      startThreshold,
      continueThreshold,
      speechNow,
      shouldForward: activityActive,
      flushPreRoll,
      emit,
    };
  }

  function onClientAudioStreamEnd() {
    const emit = [];
    if (activityActive) {
      activityActive = false;
      preRoll.length = 0;
      emit.push({ realtimeInput: { activityEnd: {} } });
      if (log?.debug) {
        log.debug('🔇 [VoiceProxy][VAD] Sent activityEnd to Gemini (client audioStreamEnd)', { sessionId });
      }
    }
    return emit;
  }

  return {
    isActive,
    reset,
    updateFromBase64Chunk,
    onClientAudioStreamEnd,
  };
}

module.exports = {
  createServerVad,
  computeRmsFromBase64Pcm16,
  estimateChunkDurationMs,
};

