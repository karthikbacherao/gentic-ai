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
 * @module hooks/gemini-live/useKnowledgeTurnInjection
 *
 * Injects knowledge-base context into a live voice conversation, at most once
 * per user turn:
 *
 *   input transcription --schedule()--> debounce --> enhance --> inject
 *   turn complete ------resetTurn()--> clear per-turn flags and timer
 *
 * The debounce lets the full utterance arrive before the (single) injection.
 */

import { useCallback, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { Session } from '@google/genai';
import { createLiveLogger } from '../../gemini/live-logger';

/** Wait for transcript updates to settle before injecting context. */
const INJECT_DELAY_MS = 300;

const LOG_PREFIX = `[useKnowledgeTurnInjection]`;

const log = createLiveLogger(LOG_PREFIX);

export interface KnowledgeTurnInjection {
  /** Records the latest transcript and (re)starts the debounce timer. */
  schedule: (transcript: string) => void;
  /** Clears per-turn state; call when the model finishes its turn. */
  resetTurn: () => void;
  /** Cancels a pending injection without touching per-turn flags. */
  cancel: () => void;
}

/**
 * Hook that injects knowledge context once per voice turn.
 *
 * @param sessionRef - Ref holding the open Live session (or null).
 * @param enhanceText - Maps a transcript to a context-rich prompt; returns the
 *   input unchanged when there is nothing to add.
 * @returns Stable `{ schedule, resetTurn, cancel }` controls.
 *
 * Side effects: starts a browser timer and may call
 * `session.sendClientContent`.
 *
 * Invariants:
 *
 * - Browser only (uses `window.setTimeout`).
 * - At most one injection per turn; `resetTurn()` re-arms it.
 * - Injection failures are logged, never thrown.
 */
export function useKnowledgeTurnInjection(
  sessionRef: MutableRefObject<Session | null>,
  enhanceText: (text: string) => Promise<string>,
): KnowledgeTurnInjection {

  const pendingTranscriptRef = useRef<string>(``);
  const hasInjectedRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const cancel = useCallback((): void => {

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const injectNow = useCallback(async (): Promise<void> => {

    try {
      const pending = pendingTranscriptRef.current;
      const enhanced = await enhanceText(pending);
      if (enhanced &&
          enhanced !== pending &&
          sessionRef.current) {
        log.debug(`Injecting knowledge context for voice turn`);
        await sessionRef.current.sendClientContent({ turns: enhanced });
        hasInjectedRef.current = true;
      }
    } catch (injectError) {
      log.error(`Failed injecting knowledge context`, injectError);
    }
  }, [enhanceText, sessionRef]);

  const schedule = useCallback((transcript: string): void => {

    // Always keep the newest transcript; only the timer depends on the guards.
    pendingTranscriptRef.current = transcript;
    if (hasInjectedRef.current || !sessionRef.current) {
      return;
    }

    cancel();
    timerRef.current = window.setTimeout(() => {
      void injectNow();
    }, INJECT_DELAY_MS);
  }, [cancel, injectNow, sessionRef]);

  const resetTurn = useCallback((): void => {

    hasInjectedRef.current = false;
    pendingTranscriptRef.current = ``;
    cancel();
  }, [cancel]);

  return useMemo(
    () => ({ schedule, resetTurn, cancel }),
    [schedule, resetTurn, cancel],
  );
}
