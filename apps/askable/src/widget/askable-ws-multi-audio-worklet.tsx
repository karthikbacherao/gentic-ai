/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Slim voice transport for askable-ws-multi (P2-T10).
 */

'use client';

import * as React from 'react';
import { AskableAudioResampler } from './shared/askable-audio-resampler';

export type AskableWsMultiVoiceState = {
  isRecording: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  displayState: string;
  language: string;
};

type AskableWsMultiVoiceTransportProps = {
  language: string;
  wsUrl: string;
  sessionId: string;
  /** When true, mic stop sends audioStreamEnd but keeps the socket open (multi mode toggle). */
  keepConnectionOnMicStop?: boolean;
  onStateChange?: (state: AskableWsMultiVoiceState) => void;
  onMicApiReady?: (api: { handleMicClick: () => void; disconnect: () => void }) => void;
};

function normalizeWsUrl(wsUrl: string): string {
  const url = new URL(wsUrl);
  if (!url.searchParams.has('protocol')) {
    url.searchParams.set('protocol', 'website');
  }
  if (!url.searchParams.has('sampleRate')) {
    url.searchParams.set('sampleRate', '16000');
  }
  return url.toString();
}

export function AskableWsMultiVoiceTransport({
  language,
  wsUrl,
  sessionId,
  keepConnectionOnMicStop = true,
  onStateChange,
  onMicApiReady,
}: AskableWsMultiVoiceTransportProps) {
  const [isRecording, setIsRecording] = React.useState(false);
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [isConnected, setIsConnected] = React.useState(false);
  const [displayState, setDisplayState] = React.useState('Tap mic to connect');

  const wsRef = React.useRef<WebSocket | null>(null);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const outputNodeRef = React.useRef<GainNode | null>(null);
  const resamplerRef = React.useRef<AskableAudioResampler | null>(null);
  const nextStartTimeRef = React.useRef(0);
  const sourcesRef = React.useRef<Set<AudioBufferSourceNode>>(new Set());
  const willStartRecordingRef = React.useRef(false);
  const onStateChangeRef = React.useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const publishState = React.useCallback(
    (patch: Partial<AskableWsMultiVoiceState>) => {
      onStateChangeRef.current?.({
        isRecording,
        isSpeaking,
        isConnected,
        displayState,
        language,
        ...patch,
      });
    },
    [displayState, isConnected, isRecording, isSpeaking, language],
  );

  const ensureOutputContext = React.useCallback(() => {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!audioContextRef.current) {
      const Ctx = (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
      if (!Ctx) {
        return null;
      }
      const ctx = new Ctx({ sampleRate: 24000 });
      audioContextRef.current = ctx;
      const gain = ctx.createGain();
      outputNodeRef.current = gain;
      gain.connect(ctx.destination);
      nextStartTimeRef.current = ctx.currentTime;
    }
    return audioContextRef.current;
  }, []);

  const stopAllPlayback = React.useCallback(() => {
    sourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // ignore
      }
      sourcesRef.current.delete(source);
    });
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
  }, []);

  const playAudioChunk = React.useCallback(
    (base64Data: string) => {
      const ctx = ensureOutputContext();
      if (!ctx || !outputNodeRef.current) {
        return;
      }
      try {
        const bin = atob(base64Data);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) {
          bytes[i] = bin.charCodeAt(i);
        }
        const int16Array = new Int16Array(bytes.buffer);
        const audioBuf = ctx.createBuffer(1, int16Array.length, 24000);
        const channel = audioBuf.getChannelData(0);
        for (let i = 0; i < int16Array.length; i += 1) {
          channel[i] = int16Array[i] / 32768;
        }
        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.connect(outputNodeRef.current);
        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
        source.start(nextStartTimeRef.current);
        nextStartTimeRef.current += audioBuf.duration;
        sourcesRef.current.add(source);
        setIsSpeaking(true);
        publishState({ isSpeaking: true });
        source.addEventListener('ended', () => {
          sourcesRef.current.delete(source);
          if (sourcesRef.current.size === 0) {
            setIsSpeaking(false);
            publishState({ isSpeaking: false });
          }
        });
      } catch {
        // ignore malformed playback chunks in harness
      }
    },
    [ensureOutputContext, publishState],
  );

  const connect = React.useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }
    setDisplayState('Connecting...');
    publishState({ displayState: 'Connecting...' });

    const ws = new WebSocket(normalizeWsUrl(wsUrl));
    wsRef.current = ws;

    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        reject(new Error('WebSocket connection timeout'));
      }, 30_000);

      ws.onopen = () => {
        window.clearTimeout(timeout);
        setIsConnected(true);
        setDisplayState(willStartRecordingRef.current ? 'Listening' : 'Connected');
        publishState({
          isConnected: true,
          displayState: willStartRecordingRef.current ? 'Listening' : 'Connected',
        });
        resolve();
      };

      ws.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('WebSocket connection error'));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data));
          if (message.type === 'audio' && message.data) {
            playAudioChunk(message.data);
          } else if (message.type === 'agent_speaking') {
            setIsSpeaking(true);
            setDisplayState('Agent speaking...');
            publishState({ isSpeaking: true, displayState: 'Agent speaking...' });
          } else if (message.type === 'interrupted' && message.stopAudio) {
            stopAllPlayback();
          } else if (message.type === 'session_idle') {
            stopAllPlayback();
            resamplerRef.current?.stop();
            resamplerRef.current = null;
            setIsRecording(false);
            setIsConnected(false);
            setDisplayState('Paused — tap mic to continue');
            publishState({
              isRecording: false,
              isConnected: false,
              displayState: 'Paused — tap mic to continue',
            });
          } else if (message.type === 'session_resumed') {
            setIsConnected(true);
            setDisplayState('Connected');
            publishState({
              isConnected: true,
              displayState: 'Connected',
            });
          } else if (message.type === 'session_ended') {
            stopAllPlayback();
            resamplerRef.current?.stop();
            resamplerRef.current = null;
            setIsRecording(false);
            setIsConnected(false);
            setDisplayState(
              message.canResume === true ? 'Paused — tap mic to continue' : 'Session ended',
            );
            publishState({
              isRecording: false,
              isConnected: false,
              displayState:
                message.canResume === true ? 'Paused — tap mic to continue' : 'Session ended',
            });
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        setIsConnected(false);
        setIsRecording(false);
        setDisplayState('Disconnected');
        publishState({ isConnected: false, isRecording: false, displayState: 'Disconnected' });
      };
    });
  }, [playAudioChunk, publishState, stopAllPlayback, wsUrl]);

  const startRecording = React.useCallback(async () => {
    if (isRecording) {
      return;
    }
    resamplerRef.current?.stop();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = ensureOutputContext();
    if (!ctx) {
      throw new Error('AudioContext unavailable');
    }
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const resampler = new AskableAudioResampler(ctx, (chunk) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'audio', audio: chunk }));
      }
    }, {
      scriptMarkers: ['askable-ws-multi.js', 'askable-ws-multi'],
      versionBaseGlobal: '__ASKABLE_WS_MULTI_VERSION_BASE__',
    });
    await resampler.start(stream);
    resamplerRef.current = resampler;
    setIsRecording(true);
    setDisplayState('Listening');
    publishState({ isRecording: true, displayState: 'Listening' });
  }, [ensureOutputContext, isRecording, publishState]);

  const stopRecording = React.useCallback(() => {
    resamplerRef.current?.stop();
    resamplerRef.current = null;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'audioStreamEnd' }));
      if (!keepConnectionOnMicStop) {
        wsRef.current.close();
        wsRef.current = null;
        setIsConnected(false);
        setDisplayState('Tap mic to connect');
        publishState({ isConnected: false, displayState: 'Tap mic to connect' });
      } else {
        setDisplayState('Connected');
        publishState({ displayState: 'Connected' });
      }
    }
    setIsRecording(false);
    publishState({ isRecording: false });
  }, [keepConnectionOnMicStop, publishState]);

  const handleMicClick = React.useCallback(async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    try {
      if (wsRef.current?.readyState !== WebSocket.OPEN) {
        willStartRecordingRef.current = true;
        await connect();
        willStartRecordingRef.current = false;
      }
      stopAllPlayback();
      await startRecording();
    } catch {
      willStartRecordingRef.current = false;
      setDisplayState('Connection error');
      publishState({ displayState: 'Connection error', isConnected: false });
    }
  }, [connect, isRecording, publishState, startRecording, stopAllPlayback, stopRecording]);

  const disconnect = React.useCallback(() => {
    stopRecording();
    stopAllPlayback();
    wsRef.current?.close();
    wsRef.current = null;
    setIsConnected(false);
    setDisplayState('Disconnected');
    publishState({ isConnected: false, displayState: 'Disconnected', isRecording: false });
  }, [publishState, stopAllPlayback, stopRecording]);

  React.useEffect(() => {
    onMicApiReady?.({ handleMicClick, disconnect });
  }, [disconnect, handleMicClick, onMicApiReady]);

  React.useEffect(() => {
    publishState({
      isRecording: false,
      isSpeaking: false,
      isConnected: false,
      displayState: 'Tap mic to connect',
    });
  }, [publishState]);

  React.useEffect(() => {
    return () => {
      resamplerRef.current?.stop();
      wsRef.current?.close();
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  return (
    <div
      className="awm-voice-transport"
      data-testid="awm-voice-transport"
      data-session-id={sessionId}
      aria-hidden
      style={{ display: 'none' }}
    />
  );
}
