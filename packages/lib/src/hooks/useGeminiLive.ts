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
 * @module hooks/useGeminiLive
 *
 * Gemini Live (audio replies plus a text transcript) enriched with the
 * ContraMinds knowledge base.
 *
 *   caller --connect()--> token route --> Gemini Live session
 *   Live message --> text transcript | audio playback | knowledge injection
 *
 * The long-lived API key never reaches the browser: `connect()` obtains a
 * single-use ephemeral token from `/api/gemini/live-token`
 * (see `../gemini/live-token-client`).
 *
 * Audio output, knowledge enrichment and per-turn injection live in
 * `./gemini-live/*` so this file only orchestrates the session.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import type { LiveServerMessage, Session } from '@google/genai';
import {
  buildLiveGenAIOptions,
  fetchGeminiLiveToken,
} from '../gemini/live-token-client';
import {
  LIVE_INPUT_PCM_MIME_TYPE,
  blobToBase64,
} from '../gemini/live-audio';
import { createLiveLogger } from '../gemini/live-logger';
import type { KnowledgeBase } from '../services/knowledgeService';
import { useKnowledgeEnrichment } from './gemini-live/useKnowledgeEnrichment';
import {
  useKnowledgeTurnInjection,
} from './gemini-live/useKnowledgeTurnInjection';
import { useLiveAudioPlayback } from './gemini-live/useLiveAudioPlayback';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export type LiveStatus = `idle` | `connecting` | `open` | `closed` | `error`;

export const DEFAULT_GEMINI_LIVE_TEXT_MODEL_ID = `gemini-2.0-flash-live-001`;

const LOG_PREFIX = `[useGeminiLiveText]`;
const VOICE_NAME = `Orus`;
const USER_LINE_PREFIX = `You: `;
const LIVE_ERROR_FALLBACK = `Live error`;
const CONNECT_ERROR_FALLBACK = `Failed to open live session`;

/** Audio replies with a text transcript of the user's speech. */
const LIVE_CONNECT_CONFIG = {
  responseModalities: [Modality.AUDIO],
  inputAudioTranscription: {},
  speechConfig: {
    voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } },
  },
};

const log = createLiveLogger(LOG_PREFIX);

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface UseGeminiLiveTextResult {
  status: LiveStatus;
  responseText: string;
  error: string | null;
  knowledgeBase: KnowledgeBase | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  sendText: (text: string) => Promise<void>;
  sendRealtimeAudioBase64: (base64: string, mimeType: string) => Promise<void>;
  sendRealtimeMedia: (blob: Blob) => Promise<void>;
  sendAudioStreamEnd: () => Promise<void>;
  getKnowledgeBasedFollowUps: (query: string) => Promise<string[]>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Appends a line to a newline-separated transcript.
 *
 * @param previous - Existing transcript; empty when nothing was said yet.
 * @param line - Line to add.
 * @returns The transcript with `line` on a new row (no leading newline).
 */
function appendLine(previous: string, line: string): string {
  return (previous ? `${previous}\n` : ``) + line;
}

/**
 * Extracts text produced by the model from one Live server message.
 *
 * @param message - Message received from the Live session.
 * @returns Zero, one or two chunks: the joined `modelTurn` text parts and the
 *   SDK's direct `text` convenience value when present.
 */
function extractModelTextChunks(message: LiveServerMessage): string[] {

  const chunks: string[] = [];

  const parts = message.serverContent?.modelTurn?.parts;
  if (parts) {
    const joined = parts
      .filter((part) => part.text)
      .map((part) => part.text)
      .join(``);
    if (joined) {
      chunks.push(joined);
    }
  }

  if (message.text) {
    chunks.push(message.text);
  }
  return chunks;
}

/**
 * Creates a Live client authenticated with a fresh ephemeral token.
 *
 * @returns A `GoogleGenAI` client (v1alpha for ephemeral tokens).
 * @throws When the token route is unreachable or returns no token.
 */
async function createLiveClient(): Promise<GoogleGenAI> {

  const liveToken = await fetchGeminiLiveToken();
  return new GoogleGenAI(buildLiveGenAIOptions(liveToken));
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Hook for a Gemini Live conversation with knowledge-base enrichment.
 *
 * @param modelId - Live model id; defaults to
 *   `DEFAULT_GEMINI_LIVE_TEXT_MODEL_ID`.
 * @returns Status, transcript, error and the session controls.
 *
 * Side effects: opens a Live WebSocket session, plays audio through Web Audio
 * and closes the session on unmount.
 *
 * Invariants:
 *
 * - Browser only; `connect()` is a no-op during server rendering.
 * - `sendText` and `sendRealtime*` do nothing until a session is open.
 * - Errors surface through `error` / `status`; handlers never throw.
 */
export function useGeminiLiveText(
  modelId: string = DEFAULT_GEMINI_LIVE_TEXT_MODEL_ID,
): UseGeminiLiveTextResult {

  const [status, setStatus] = useState<LiveStatus>(`idle`);
  const [responseText, setResponseText] = useState<string>(``);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);

  const playback = useLiveAudioPlayback();
  const {
    knowledgeBase,
    enhanceTextWithKnowledge,
    getKnowledgeBasedFollowUps,
  } = useKnowledgeEnrichment();
  const injection = useKnowledgeTurnInjection(
    sessionRef,
    enhanceTextWithKnowledge,
  );

  const appendResponse = useCallback((line: string): void => {
    setResponseText((previous) => appendLine(previous, line));
  }, []);

  /**
   * Routes one Live message: transcript text, audio, interruption, user
   * transcription (-> knowledge injection) and turn completion.
   */
  const handleServerMessage = useCallback(
    (message: LiveServerMessage): void => {

      log.debug(`Message received`, message);

      for (const chunk of extractModelTextChunks(message)) {
        log.debug(`Received text response`, chunk);
        appendResponse(chunk);
      }

      if (message.data) {
        playback.playChunk(message.data);
      }

      if (message.serverContent?.interrupted) {
        playback.interrupt();
      }

      const inputText = message.serverContent?.inputTranscription?.text;
      if (inputText) {
        log.debug(`Input transcription`, inputText);
        appendResponse(`${USER_LINE_PREFIX}${inputText}`);
        injection.schedule(inputText);
      }

      if (message.serverContent?.turnComplete) {
        log.debug(`Turn complete`);
        injection.resetTurn();
      }
    },
    [appendResponse, injection, playback],
  );

  /**
   * Opens the Live session. Order matters: audio output is prepared first
   * (it needs a user gesture), then the token is fetched, then the session
   * connects. Any failure is reported through `error` and `status`.
   */
  const connect = useCallback(async (): Promise<void> => {

    if (typeof window === `undefined`) {
      return;
    }

    try {
      setStatus(`connecting`);
      log.debug(`Connecting to Gemini Live...`, { modelId });
      playback.initialize();

      const ai = await createLiveClient();

      sessionRef.current = await ai.live.connect({
        model: modelId,
        config: LIVE_CONNECT_CONFIG,
        callbacks: {
          onopen: () => {
            log.debug(`Session opened`);
            setStatus(`open`);
          },
          onclose: (closeEvent: unknown) => {
            log.debug(`Session closed`, closeEvent || ``);
            setStatus(`closed`);
          },
          onerror: (liveError: { message?: string }) => {
            log.error(`Session error`, liveError);
            setError(liveError?.message || LIVE_ERROR_FALLBACK);
            setStatus(`error`);
          },
          onmessage: handleServerMessage,
        },
      });
      log.debug(`Session ref set`);

    } catch (connectError) {
      log.error(`Failed to connect`, connectError);
      setError(
        connectError instanceof Error
          ? connectError.message
          : CONNECT_ERROR_FALLBACK,
      );
      setStatus(`error`);
    }
  }, [handleServerMessage, modelId, playback]);

  const disconnect = useCallback(async (): Promise<void> => {

    try {
      log.debug(`Disconnecting...`);
      await sessionRef.current?.close?.();
    } finally {
      sessionRef.current = null;
      setStatus(`closed`);
      log.debug(`Disconnected`);
    }
  }, []);

  const sendText = useCallback(
    async (text: string): Promise<void> => {

      if (!sessionRef.current) {
        return;
      }

      const enhancedText = await enhanceTextWithKnowledge(text);
      log.debug(`Sending text`, {
        original: text,
        enhanced: enhancedText !== text,
      });

      setResponseText(``);
      await sessionRef.current.sendClientContent({ turns: enhancedText });
    },
    [enhanceTextWithKnowledge],
  );

  const sendRealtimeAudioBase64 = useCallback(
    async (base64: string, mimeType: string): Promise<void> => {

      if (!sessionRef.current) {
        return;
      }

      log.debug(`Sending audio base64`, {
        mimeType,
        size: base64?.length || 0,
      });

      await sessionRef.current.sendRealtimeInput({
        audio: { data: base64, mimeType },
      });
    },
    [],
  );

  const sendRealtimeMedia = useCallback(
    async (blob: Blob): Promise<void> => {

      if (!sessionRef.current) {
        log.warn(`No session available, cannot send media`);
        return;
      }

      if (status !== `open`) {
        log.warn(`Session not open, cannot send media`, { status });
        return;
      }

      try {
        const base64Audio = await blobToBase64(blob);
        log.debug(`Sending media blob`, {
          type: blob?.type,
          size: blob?.size,
          base64Length: base64Audio.length,
        });
        await sessionRef.current.sendRealtimeInput({
          media: { data: base64Audio, mimeType: LIVE_INPUT_PCM_MIME_TYPE },
        });
      } catch (sendError) {
        log.error(`Error sending audio chunk`, sendError);
      }
    },
    [status],
  );

  const sendAudioStreamEnd = useCallback(async (): Promise<void> => {

    if (!sessionRef.current) {
      return;
    }

    log.debug(`Sending audioStreamEnd`);
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  // Close the live session and drop any pending injection when unmounting.
  // `cancelInjection` has a stable identity, so this only runs on unmount.
  const cancelInjection = injection.cancel;
  useEffect(() => {
    return () => {
      cancelInjection();
      void sessionRef.current?.close?.();
    };
  }, [cancelInjection]);

  return {
    status,
    responseText,
    error,
    knowledgeBase,
    connect,
    disconnect,
    sendText,
    sendRealtimeAudioBase64,
    sendRealtimeMedia,
    sendAudioStreamEnd,
    getKnowledgeBasedFollowUps,
  };
}
