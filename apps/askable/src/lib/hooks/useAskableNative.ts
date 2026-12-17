/* tslint:disable */
/**
 * Lightweight native audio hook optimized for the Askable widget.
 * - Uses Gemini Live native audio model for full-duplex voice.
 * - Minimal configuration: no tools, no large system prompts baked in.
 * - Assumes the backend already encodes the full system prompt via
 *   the ephemeral token (authTokens:create).
 */

"use client";

import { useCallback, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Session } from '@google/genai';
import { buildLiveGenAIOptions, fetchGeminiLiveToken } from '@repo/lib/gemini/live-token-client';
import { getNativeAudioLiveModelResource } from '@/lib/config/ai';
import {
  buildLiveAudioConnectConfig,
  collectInlineAudioDataFromParts,
  getModelTurnParts,
  LIVE_AUDIO_WIDGET_GREETING_TEXT,
  sendLiveTextInput,
} from '@/lib/gemini-live/live-audio';
import { isFlashLive38Model } from '@/lib/gemini-live/live-api-voice';
import { logger } from '@/lib/utils/logger';

type LiveNativeStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export type UseAskableNativeOptions = {
  model?: string;
  language?: string; // short code from UI, e.g. 'en', 'hi', 'ta'
  voiceName?: string;
  onDisplayStateChange?: (
    state:
      | 'Connecting...'
      | 'Listening'
      | 'Speaking'
      | 'Submitting email address...'
      | 'Done'
      | 'Click mic to start',
  ) => void;
  apiKey?: string; // Ephemeral token or API key
  /** Tenant system prompt for API-key fallback (ephemeral token embeds prompt server-side). */
  buildContext?: () => string;
  initialGreetingText?: string;
};

export function useAskableNative(options: UseAskableNativeOptions = {}) {
  const model = options.model || getNativeAudioLiveModelResource();
  const language = options.language;
  const voiceName = options.voiceName || 'Orus';
  const onDisplayStateChange = options.onDisplayStateChange;
  const apiKey = options.apiKey;
  const buildContext = options.buildContext;
  const initialGreetingText =
    options.initialGreetingText ?? LIVE_AUDIO_WIDGET_GREETING_TEXT;

  const [status, setStatus] = useState<LiveNativeStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const sessionRef = useRef<Session | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Initialize output audio chain (24kHz)
  const ensureOutputContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!outputAudioContextRef.current) {
      const Ctx =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx({ sampleRate: 24000 });
      outputAudioContextRef.current = ctx;
      const gain = ctx.createGain();
      outputNodeRef.current = gain;
      gain.connect(ctx.destination);
      nextStartTimeRef.current = ctx.currentTime;
    }
    return outputAudioContextRef.current;
  }, []);

  const resumeAudio = useCallback(async () => {
    const ctx = ensureOutputContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (e) {
        logger.error('resumeAudio error', e);
      }
    }
  }, [ensureOutputContext]);

  const stopAllPlayback = useCallback(() => {
    if (sourcesRef.current.size > 0) {
      for (const src of sourcesRef.current.values()) {
        try {
          src.stop();
        } catch {
          // ignore
        }
        sourcesRef.current.delete(src);
      }
    }
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
    logger.debug('Stopped all playback');
  }, []);

  // Base64 helpers
  function b64ToUint8(b64: string): Uint8Array {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function b64ToInt16(b64: string): Int16Array {
    const bytes = b64ToUint8(b64);
    return new Int16Array(
      bytes.buffer,
      bytes.byteOffset,
      Math.floor(bytes.byteLength / Int16Array.BYTES_PER_ELEMENT),
    );
  }

  const handleServerMessage = useCallback(
    async (message: LiveServerMessage) => {
      const parts = getModelTurnParts(message);
      const audioDataList = collectInlineAudioDataFromParts(parts);
      const wasInterrupted = !!message.serverContent?.interrupted;

      logger.debug('[useAskableNative] handleServerMessage', {
        hasParts: parts.length > 0,
        audioPartCount: audioDataList.length,
        interrupted: wasInterrupted,
      });

      if (wasInterrupted && sourcesRef.current.size > 0) {
        logger.debug('[useAskableNative] Interrupted - stopping playback');
        for (const src of sourcesRef.current.values()) {
          try {
            src.stop();
          } catch {
            // ignore
          }
          sourcesRef.current.delete(src);
        }
        nextStartTimeRef.current = 0;
        setIsSpeaking(false);
      }

      if (audioDataList.length > 0) {
        const ctx = ensureOutputContext();
        if (!ctx || !outputNodeRef.current) {
          logger.warn(
            '[useAskableNative] Audio received but output context not available',
          );
        } else {
          for (const audioData of audioDataList) {
            const int16 = b64ToInt16(audioData);
            const audioBuf = ctx.createBuffer(1, int16.length, 24000);
            const ch = audioBuf.getChannelData(0);
            for (let i = 0; i < int16.length; i++) ch[i] = int16[i] / 32768.0;

            const source = ctx.createBufferSource();
            source.buffer = audioBuf;
            source.connect(outputNodeRef.current);
            nextStartTimeRef.current = Math.max(
              nextStartTimeRef.current,
              ctx.currentTime,
            );
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuf.duration;
            sourcesRef.current.add(source);
            setIsSpeaking(true);
            source.addEventListener('ended', () => {
              sourcesRef.current.delete(source);
              if (sourcesRef.current.size === 0) {
                setIsSpeaking(false);
              }
            });
          }
        }
      }

      if (message.serverContent?.interrupted) {
        nextStartTimeRef.current = 0;
      }
    },
    [ensureOutputContext],
  );

  const connect = useCallback(async () => {
    try {
      // Host-provided ephemeral token, else mint one from this app's server route (T12).
      const effectiveApiKey = apiKey || (await fetchGeminiLiveToken());
      logger.debug('useAskableNative: setting status to connecting', {
        language,
      });
      setStatus('connecting');
      setError(null);
      ensureOutputContext();

      const client = new GoogleGenAI(buildLiveGenAIOptions(effectiveApiKey));

      // Choose voice based on language:
      // - Default: "Orus" for English
      // - Non-English: "Aoede"
      let effectiveVoiceName = voiceName;
      try {
        const langShort = (language || '').trim().toLowerCase();
        if (langShort && !langShort.startsWith('en')) {
          effectiveVoiceName = 'Aoede';
        }
      } catch {
        // ignore and keep default
      }

      const is38 = isFlashLive38Model(model);
      const cfg = buildLiveAudioConnectConfig({
        voiceName: effectiveVoiceName,
        includeTools: false,
        systemInstructionText: buildContext?.(),
        omitThinkingConfig: is38,
        applyFlashLive38ToolBehaviors: is38,
      }) as any;

      logger.debug('useAskableNative: connecting with config', {
        model,
        language,
        voiceName: effectiveVoiceName,
      });

      const session = await client.live.connect({
        model,
        callbacks: {
          onopen: async () => {
            logger.debug('useAskableNative: onopen - setting status to open');
            setStatus('open');
          },
          onmessage: async (m: LiveServerMessage) => {
            await handleServerMessage(m);
          },
          onerror: (e: ErrorEvent) => {
            logger.error('useAskableNative: onerror - setting status to error', {
              message: (e as any)?.message,
              type: e.type,
              error: (e as any)?.error,
            });
            setError((e as any)?.message || 'Live error');
            setStatus('error');
            sessionRef.current = null;
          },
          onclose: (e: CloseEvent) => {
            logger.debug('useAskableNative: onclose - setting status to closed', {
              code: e.code,
              reason: e.reason,
              wasClean: e.wasClean,
            });
            setStatus('closed');
            sessionRef.current = null;
          },
        },
        config: cfg,
      });
      sessionRef.current = session;
      logger.debug('useAskableNative: session created and stored', {
        hasSession: !!session,
        language,
      });
    } catch (e: any) {
      logger.error('useAskableNative: connection failed', {
        error: e?.message,
        language,
      });
      setError(e?.message || 'Failed to open live session');
      setStatus('error');
    }
  }, [apiKey, buildContext, ensureOutputContext, handleServerMessage, language, model, voiceName]);

  const close = useCallback(async () => {
    logger.debug('useAskableNative: closing session', {
      hasSession: !!sessionRef.current,
      currentStatus: status,
    });

    if (!sessionRef.current) {
      logger.debug('useAskableNative: no session to close');
      setStatus('closed');
      return;
    }

    if (status === 'closed' || status === 'error') {
      logger.debug(
        'useAskableNative: session already closed/error, clearing ref',
      );
      sessionRef.current = null;
      return;
    }

    try {
      const session = sessionRef.current;
      if (session && typeof session.close === 'function') {
        logger.debug('useAskableNative: calling session.close()');
        await session.close();
        logger.debug('useAskableNative: session.close() completed');
      } else {
        logger.warn(
          'useAskableNative: session exists but close() method not available',
        );
      }
    } catch (error: any) {
      if (
        error?.message?.includes('CLOSING') ||
        error?.message?.includes('CLOSED')
      ) {
        logger.debug(
          'useAskableNative: session already closing/closed (expected)',
        );
      } else {
        logger.error('useAskableNative: error closing session', error);
      }
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      logger.debug('useAskableNative: session closed and cleared');
    }
  }, [status]);

  const sendRealtimeMedia = useCallback(
    async (blob: Blob) => {
      if (!sessionRef.current) {
        logger.debug('[useAskableNative] sendRealtimeMedia: no session');
        return;
      }
      try {
        const buf = await blob.arrayBuffer();
        const base64 = btoa(
          String.fromCharCode(...new Uint8Array(buf)),
        );
        logger.debug('[useAskableNative] Sending audio chunk', {
          blobSize: blob.size,
          bufferSize: buf.byteLength,
        });
        await sessionRef.current.sendRealtimeInput({
          media: { data: base64, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch (e) {
        logger.error('[useAskableNative] sendRealtimeMedia error', e);
      }
    },
    [status],
  );

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) {
      logger.debug('[useAskableNative] sendAudioStreamEnd: no session');
      return;
    }
    if (status !== 'open') {
      logger.debug('[useAskableNative] sendAudioStreamEnd: session not open', {
        status,
      });
      return;
    }
    try {
      await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
    } catch (e) {
      logger.error('[useAskableNative] sendAudioStreamEnd error', e);
    }
  }, [status]);

  const sendInitialPrompt = useCallback(async () => {
    if (!sessionRef.current) return;
    if (status !== 'open') return;
    try {
      await sendLiveTextInput(sessionRef.current, initialGreetingText);
    } catch (e) {
      logger.error('[useAskableNative] sendInitialPrompt error', e);
    }
  }, [initialGreetingText, status]);

  const sendTurns = useCallback(async (turns: string | string[]) => {
    if (!sessionRef.current) return;
    const inputText = Array.isArray(turns) ? turns.join(' ') : turns;
    await sendLiveTextInput(sessionRef.current, inputText);
  }, []);

  const waitForTurn = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 300));
    return null;
  }, []);

  return {
    status,
    error,
    isSpeaking,
    connect,
    close,
    sendRealtimeMedia,
    sendAudioStreamEnd,
    sendTurns,
    waitForTurn,
    resumeAudio,
    sendInitialPrompt,
    stopAllPlayback,
    session: sessionRef.current,
  };
}


