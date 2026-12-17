"use client";

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module hooks/gemini-live/useLiveAudioPlayback
 *
 * Owns the Web Audio output chain used to play Gemini Live audio replies:
 *
 *   base64 PCM16 chunk -> AudioBufferSource -> GainNode -> destination
 *
 * Chunks are scheduled back to back (gapless). An interruption from the model
 * stops every queued source and resets the schedule.
 */

import { useCallback, useMemo, useRef } from 'react';
import {
  LIVE_OUTPUT_SAMPLE_RATE,
  playBase64Pcm16Chunk,
} from '../../gemini/live-audio';
import { createLiveLogger } from '../../gemini/live-logger';

const LOG_PREFIX = `[useLiveAudioPlayback]`;

const log = createLiveLogger(LOG_PREFIX);

export interface LiveAudioPlayback {
  /** Creates the AudioContext and output gain node; call from `connect()`. */
  initialize: () => void;
  /** Schedules one base64 PCM16 chunk; no-op before `initialize()`. */
  playChunk: (base64: string) => void;
  /** Stops all queued audio and resets the schedule (model interruption). */
  interrupt: () => void;
}

/**
 * Hook that plays Gemini Live audio replies through Web Audio.
 *
 * @returns Stable `{ initialize, playChunk, interrupt }` controls.
 *
 * Invariants:
 *
 * - Browser only: `initialize()` requires `window.AudioContext`.
 * - `playChunk` and `interrupt` are safe to call before `initialize()`.
 * - Playback errors are logged and swallowed so a bad chunk never ends the
 *   live session.
 */
export function useLiveAudioPlayback(): LiveAudioPlayback {

  const contextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const initialize = useCallback((): void => {

    const AudioContextCtor = window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const context = new AudioContextCtor({
      sampleRate: LIVE_OUTPUT_SAMPLE_RATE,
    });
    const outputNode = context.createGain();
    outputNode.connect(context.destination);

    contextRef.current = context;
    outputNodeRef.current = outputNode;
    nextStartTimeRef.current = context.currentTime;
  }, []);

  const playChunk = useCallback((base64: string): void => {

    const context = contextRef.current;
    const outputNode = outputNodeRef.current;
    if (!base64 || !context || !outputNode) {
      return;
    }

    try {
      const played = playBase64Pcm16Chunk({
        context,
        outputNode,
        base64,
        startTime: nextStartTimeRef.current,
        onEnded: (source) => sourcesRef.current.delete(source),
      });
      nextStartTimeRef.current = played.nextStartTime;
      sourcesRef.current.add(played.source);

      log.debug(`Playing audio response`, {
        dataLength: base64.length,
        intArrayLength: played.sampleCount,
        sampleRate: LIVE_OUTPUT_SAMPLE_RATE,
      });
    } catch (playbackError) {
      log.error(`Audio playback error`, playbackError);
    }
  }, []);

  const interrupt = useCallback((): void => {

    for (const source of sourcesRef.current.values()) {
      source.stop();
      sourcesRef.current.delete(source);
    }
    nextStartTimeRef.current = 0;
  }, []);

  return useMemo(
    () => ({ initialize, playChunk, interrupt }),
    [initialize, playChunk, interrupt],
  );
}
