'use client';

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * Askable Voice AI Widget (WebSocket Proxy)
 *
 * A secure WebSocket-based widget that connects to a backend proxy
 * which handles the connection to Google Gemini, keeping API keys
 * and system prompts hidden on the server.
 *
 * Features:
 * - Audio capture and resampling to 16kHz PCM
 * - WebSocket communication with backend proxy
 * - Audio playback at 24kHz
 * - Fingerprinting and domain validation
 * - Optional agent-audio hooks for avatar / external renderers
 */

import * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('AskableWS');

const isDev =
  typeof process !== 'undefined' &&
  typeof process.env !== 'undefined' &&
  process.env.NODE_ENV === 'development';

/** In dev: console.* for visibility; in production: logger (respects log level). */
const widgetLog = {
  info: (message: string, data?: unknown) => {
    if (isDev) console.log(message, data ?? '');
    else logger.info(message, data ?? '');
  },
  warn: (message: string, data?: unknown) => {
    if (isDev) console.warn(message, data ?? '');
    else logger.warn(message, data ?? '');
  },
  error: (message: string, err?: unknown) => {
    if (isDev) console.error(message, err ?? '');
    else logger.error(message, err ?? '');
  },
  debug: (message: string, data?: unknown) => {
    if (isDev) console.log(message, data ?? '');
    else logger.debug(message, data ?? '');
  },
};

interface AskableWidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;
  /**
   * Embed mode configuration (AS-WIDGET-2-6).
   *
   * When embed=true, the widget:
   * - mounts inside a host-provided container (inline, no fixed positioning)
   * - skips scroll-based show/hide behavior
   * - can still use auto-open/auto-start semantics via config
   */
  embed?: boolean;
  /**
   * CSS selector for the embed container or "auto".
   * - When a selector is provided, we mount inside the matched element.
   * - When "auto" (or undefined), we try to mount next to the script tag.
   */
  embedContainer?: string;
  /**
   * Auto-open behavior:
   * - autoOpen: when true, the widget will automatically trigger the
   *   same behavior as a mic button click after an optional delay.
   * - autoOpenDelayMs: delay in milliseconds before auto-open runs.
   *
   * NOTE: This is a simple time-based trigger. Intent-based triggers
   * (e.g. scroll depth, exit intent, user inactivity) are planned as
   * a follow-up enhancement.
   */
  autoOpen?: boolean;
  autoOpenDelayMs?: number;
  /**
   * Optional auto-start flag for embed mode.
   * Reserved for future use with programmatic API / host button triggers.
   */
  autoStart?: boolean;
  /** Visual theme hint for future theming support. */
  theme?: 'light' | 'dark' | 'auto';
  /** Mic/button size preset. */
  size?: 'small' | 'medium' | 'large';
  /** Accessible label (and optional visible label) for the mic button. */
  label?: string;
  /** Script element that bootstrapped the widget (used internally for embed auto container resolution). */
  scriptElement?: HTMLScriptElement | null;
  /** AS-WIDGET-2-8: Form ID or CSS selector to attach voice form (e.g. "contact-form" or "#contact-form"). When set, widget discovers form fields and sends them to the agent; form is filled live via update_form_field tool. */
  formId?: string;
}

type DisplayState =
  | 'Connecting...'
  | 'Listening'
  | 'Speaking'
  | 'Click to start'
  | 'Connection timeout. Please try again.'
  | 'Submitting email address...'
  | 'Done'
  | 'Thinking...'
  | 'Agent speaking...';

/** Status text keys for widget status area (from agentConfig.widgetUi.statusTexts). */
const DEFAULT_STATUS_TEXTS: Record<string, string> = {
  clickToSpeak: 'Click to speak',
  connecting: 'Connecting...',
  listening: 'Listening',
  speaking: 'Speaking',
  connectionTimeout: 'Connection timeout. Please try again.',
  submittingEmail: 'Submitting email address...',
  done: 'Done',
  waitingForResponse: 'Thinking...',
  agentSpeaking: 'Agent speaking...',
};

const DISPLAY_STATE_TO_KEY: Record<DisplayState, string> = {
  'Click to start': 'clickToSpeak',
  'Connecting...': 'connecting',
  'Listening': 'listening',
  'Speaking': 'speaking',
  'Connection timeout. Please try again.': 'connectionTimeout',
  'Submitting email address...': 'submittingEmail',
  'Done': 'done',
  'Thinking...': 'waitingForResponse',
  'Agent speaking...': 'agentSpeaking',
};

export interface WidgetConfigFromApi {
  color?: string;
  statusTexts?: Record<string, string>;
}

export interface WidgetState {
  isRecording: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  displayState: DisplayState;
  language: string;
}

/**
 * Audio resampling with AudioWorklet (primary) and ScriptProcessorNode (fallback)
 * Converts browser audio (44.1kHz/48kHz) to 16kHz PCM
 * 
 * Tries AudioWorklet with separate file first for better performance.
 * Falls back to ScriptProcessorNode if AudioWorklet is unavailable or fails.
 */
class AudioResampler {
  private audioContext: AudioContext;
  private workletNode: AudioWorkletNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private onChunk: (data: string) => void;
  private stream: MediaStream | null = null;
  private buffer: number[] = [];
  private targetSampleRate: number = 16000;
  private sourceSampleRate: number;
  private ratio: number;
  private counter: number = 0;
  private useAudioWorklet: boolean = false;

  constructor(
    audioContext: AudioContext,
    onChunk: (base64Data: string) => void
  ) {
    this.audioContext = audioContext;
    this.onChunk = onChunk;
    this.sourceSampleRate = audioContext.sampleRate;
    this.ratio = this.sourceSampleRate / this.targetSampleRate;
  }

  /**
   * Get the processor file URL
   * Tries to detect the widget script URL and derive processor URL from it
   */
  private getProcessorUrl(): string {
    if (typeof window !== 'undefined') {
      const base = (window as unknown as { __ASKABLE_WS_VERSION_BASE__?: string })
        .__ASKABLE_WS_VERSION_BASE__;
      if (typeof base === 'string' && base.trim().startsWith('/versions/')) {
        const clean = base.replace(/\/$/, '');
        try {
          const processorUrl = `${window.location.origin}${clean}/audio-processor.js`;
          logger.info('[AudioResampler] Using playground widget version base for processor', {
            processorUrl,
          });
          return processorUrl;
        } catch {
          // fall through
        }
      }
    }
    // Try to get the current script's base URL
    const scripts = document.getElementsByTagName('script');
    for (let i = scripts.length - 1; i >= 0; i--) {
      const script = scripts[i];
      const src = script.src || (script as any).getAttribute?.('src');
      if (src && (src.includes('askable-ws.js') || src.includes('askable-ws'))) {
        try {
          // Extract base URL and construct processor URL
          const url = new URL(src, window.location.href);
          const basePath = url.pathname.substring(0, url.pathname.lastIndexOf('/'));
          const processorUrl = `${url.origin}${basePath}/audio-processor.js`;
          logger.info('[AudioResampler] Detected processor URL from script tag', { 
            scriptUrl: src, 
            basePath,
            processorUrl 
          });
          return processorUrl;
        } catch (error) {
          logger.warn('[AudioResampler] Error parsing script URL, using fallback', error);
        }
      }
    }
    // Fallback: use relative path from root
    // Try common locations where the processor file might be
    const fallbackUrl = '/audio-processor.js';
    logger.info('[AudioResampler] Using fallback processor URL', { fallbackUrl });
    return fallbackUrl;
  }

  async start(stream: MediaStream): Promise<void> {
    this.stream = stream;
    
    // Try AudioWorklet first (Option 2: separate file)
    if (this.audioContext.audioWorklet) {
      try {
        const processorUrl = this.getProcessorUrl();
        logger.info('[AudioResampler] Attempting AudioWorklet with separate file', { 
          processorUrl,
          currentOrigin: window.location.origin,
          currentPathname: window.location.pathname,
        });
        
        await this.audioContext.audioWorklet.addModule(processorUrl);
        
        this.sourceNode = this.audioContext.createMediaStreamSource(stream);
        this.workletNode = new AudioWorkletNode(
          this.audioContext,
          'resample-processor'
        );

        this.workletNode.port.onmessage = (event) => {
          if (event.data.audio) {
            // Convert Int16Array to Base64
            const int16Array = event.data.audio;
            const bytes = new Uint8Array(int16Array.buffer);
            let binary = '';
            for (let i = 0; i < bytes.length; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            const base64 = btoa(binary);
            this.onChunk(base64);
          }
        };

        this.sourceNode.connect(this.workletNode);
        this.useAudioWorklet = true;
        logger.info('[AudioResampler] Using AudioWorklet (separate file)');
        return;
      } catch (error) {
        logger.warn('[AudioResampler] AudioWorklet failed, falling back to ScriptProcessorNode', error);
        // Clean up any partial state
        if (this.workletNode) {
          this.workletNode.disconnect();
          this.workletNode = null;
        }
        if (this.sourceNode) {
          this.sourceNode.disconnect();
          this.sourceNode = null;
        }
      }
    }

    // Fallback to ScriptProcessorNode (Option 1)
    try {
      logger.info('[AudioResampler] Using ScriptProcessorNode fallback');
      this.useAudioWorklet = false;

      this.sourceNode = this.audioContext.createMediaStreamSource(stream);
      
      // Add gain node to boost audio levels (helps with quiet microphones)
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = 3.0; // Boost audio by 3x (~9.5dB)
      this.sourceNode.connect(this.gainNode);
      
      // Use ScriptProcessorNode
      // Buffer size: 4096 samples (common choice for good performance)
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
      
      // Connect gain node to processor
      this.gainNode.connect(this.processor);

      this.processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        
        // Simple downsampling: same logic as AudioWorklet processor
        for (let i = 0; i < input.length; i++) {
          this.counter += this.ratio;
          if (this.counter >= 1.0) {
            const sample = input[i];
            // Clamp sample to [-1, 1] range before conversion
            const clampedSample = Math.max(-1, Math.min(1, sample));
            // Convert to Int16 with proper scaling
            const int16 = Math.max(-32768, Math.min(32767, Math.floor(clampedSample * 32768)));
            this.buffer.push(int16);
            this.counter -= 1.0;
          }
        }

        // Prevent buffer from growing too large
        if (this.buffer.length > 100000) {
          logger.warn('[AudioResampler] Buffer too large, clearing excess', {
            bufferLength: this.buffer.length,
          });
          this.buffer = this.buffer.slice(-50000);
        }

        // Send chunks every ~100ms (1600 samples at 16kHz)
        if (this.buffer.length >= 1600) {
          const chunk = new Int16Array(this.buffer.slice(0, 1600));
          this.buffer = this.buffer.slice(1600);
          
          // Convert Int16Array to Base64
          const bytes = new Uint8Array(chunk.buffer);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          
          this.onChunk(base64);
        }
      };

      // Source -> Gain -> Processor -> Destination
      this.processor.connect(this.audioContext.destination);
      
      logger.info('[AudioResampler] ScriptProcessorNode fallback initialized');
    } catch (error) {
      logger.error('[AudioResampler] Error starting (both methods failed):', error);
      throw error;
    }
  }

  stop(): void {
    if (this.useAudioWorklet) {
      if (this.workletNode) {
        this.workletNode.disconnect();
        this.workletNode = null;
      }
    } else {
      if (this.processor) {
        this.processor.disconnect();
        this.processor = null;
      }
      if (this.gainNode) {
        this.gainNode.disconnect();
        this.gainNode = null;
      }
      // Reset buffer and counter
      this.buffer = [];
      this.counter = 0;
    }
    
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }
}

/**
 * Internal React component for WebSocket widget
 */
/** Payload for display-url intent (server → widget). */
export interface DisplayUrlPayload {
  url: string;
  actionLabel: string;
}

/** AS-WIDGET-2-8: Callback when server sends form_field_update intent (fill host form live). */
export type OnFormFieldUpdate = (fieldName: string, value: string) => void;

/** AS-WIDGET-2-8: Callback when server sends form_submit intent (submit the form after all fields filled). */
export type OnFormSubmit = () => void;

export function AskableWSWidgetComponent(props: {
  language: string;
  wsUrl: string;
  sessionId: string;
  onStateChange?: (state: WidgetState) => void;
  onMicApiReady?: (api: { handleMicClick: () => void; disconnect: () => void }) => void;
  /** Receives Gemini PCM16 output before optional local playback. */
  onAgentAudioChunk?: (base64Data: string, sampleRate: number) => void;
  onAgentAudioEnd?: () => void;
  onAgentInterrupt?: () => void;
  /** Disable local playback when another renderer (such as Protoface) owns audio output. */
  playAgentAudio?: boolean;
  onDisplayUrl?: (payload: DisplayUrlPayload | null) => void;
  onFormFieldUpdate?: OnFormFieldUpdate;
  onFormSubmit?: OnFormSubmit;
  initialConnected?: boolean;
}) {
  const {
    language,
    wsUrl,
    sessionId,
    onStateChange,
    onMicApiReady,
    onAgentAudioChunk,
    onAgentAudioEnd,
    onAgentInterrupt,
    playAgentAudio = true,
    onDisplayUrl,
    onFormFieldUpdate,
    onFormSubmit,
    initialConnected = false,
  } = props;
  const onFormFieldUpdateRef = useRef(onFormFieldUpdate);
  onFormFieldUpdateRef.current = onFormFieldUpdate;
  const onFormSubmitRef = useRef(onFormSubmit);
  onFormSubmitRef.current = onFormSubmit;

  const [displayState, setDisplayState] = useState<DisplayState>('Click to start');
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isConnected, setIsConnected] = useState(initialConnected);

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const resamplerRef = useRef<AudioResampler | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const willStartRecordingRef = useRef<boolean>(false); // Track if we're about to start recording
  const onStateChangeRef = useRef(onStateChange); // Store callback ref early for use in callbacks
  const onDisplayUrlRef = useRef(onDisplayUrl);
  const onAgentAudioChunkRef = useRef(onAgentAudioChunk);
  const onAgentAudioEndRef = useRef(onAgentAudioEnd);
  const onAgentInterruptRef = useRef(onAgentInterrupt);
  const playAgentAudioRef = useRef(playAgentAudio);
  const connectionTimeoutRef = useRef<number | null>(null); // Track WebSocket connection timeout

  // Initialize output audio context (24kHz)
  const ensureOutputContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioContextRef.current) {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx({ sampleRate: 24000 });
      audioContextRef.current = ctx;
      const gain = ctx.createGain();
      outputNodeRef.current = gain;
      gain.connect(ctx.destination);
      nextStartTimeRef.current = ctx.currentTime;
    }
    return audioContextRef.current;
  }, []);

  // Play audio chunk (24kHz PCM)
  const playAudioChunk = useCallback((base64Data: string) => {
    const ctx = ensureOutputContext();
    if (!ctx || !outputNodeRef.current) return;

    try {
      // Decode Base64 to Int16Array
      const bin = atob(base64Data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const int16Array = new Int16Array(bytes.buffer);

      // Create AudioBuffer at 24kHz
      const audioBuf = ctx.createBuffer(1, int16Array.length, 24000);
      const channel = audioBuf.getChannelData(0);
      for (let i = 0; i < int16Array.length; i++) {
        channel[i] = int16Array[i] / 32768.0;
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuf;
      source.connect(outputNodeRef.current);
      nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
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
    } catch (error) {
      logger.error('[playAudioChunk] Error:', error);
    }
  }, [ensureOutputContext]);

  // Stop all playback
  const stopAllPlayback = useCallback(() => {
    sourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
      sourcesRef.current.delete(src);
    });
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
  }, []);

  // Resume audio context
  const resumeAudio = useCallback(async () => {
    const ctx = ensureOutputContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (e) {
        logger.error('[resumeAudio] Error:', e);
      }
    }
  }, [ensureOutputContext]);

  // Connect to WebSocket
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    // Clear any existing connection timeout
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = null;
    }

    try {
      setDisplayState('Connecting...');
      // Don't reset isConnected here - it's already true after initialization
      // We just need to establish the actual WebSocket connection

      // Ensure protocol=website is set for website widget connections
      const url = new URL(wsUrl);
      if (!url.searchParams.has('protocol')) {
        url.searchParams.set('protocol', 'website');
      }
      // Add sample rate parameter for proper audio processing
      if (!url.searchParams.has('sampleRate')) {
        url.searchParams.set('sampleRate', '16000');
      }
      const ws = new WebSocket(url.toString());
      wsRef.current = ws;

      // Set WebSocket connection timeout (30 seconds, configurable via environment variable)
      const connectionTimeoutMs = typeof window !== 'undefined' && (window as any).__askableWsConnectionTimeout
        ? parseInt((window as any).__askableWsConnectionTimeout, 10)
        : 30000; // Default 30 seconds
      
      connectionTimeoutRef.current = window.setTimeout(() => {
        if (wsRef.current?.readyState !== WebSocket.OPEN && wsRef.current?.readyState !== WebSocket.CLOSED) {
          logger.error('🔌 [Widget] WebSocket connection timeout', {
            wsReadyState: wsRef.current?.readyState,
            timeoutMs: connectionTimeoutMs,
          });
          if (wsRef.current) {
            wsRef.current.close();
          }
          setDisplayState('Connection timeout. Please try again.');
          setIsConnected(false);
          willStartRecordingRef.current = false;
          connectionTimeoutRef.current = null;
        }
      }, connectionTimeoutMs);

      ws.onopen = () => {
        // Clear connection timeout on successful connection
        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }
        
        setIsConnected(true);
        // Don't reset displayState if we're about to start recording
        // This prevents the UI from showing "Click to start" when it should show "Listening"
        if (!willStartRecordingRef.current) {
          setDisplayState('Click to start');
        }
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === 'intent') {
            widgetLog.info('[AskableWS] Received intent message', {
              intent: message.intent,
              hasPayload: !!message.payload,
              payload: message.payload,
            });
          }

          if (message.type === 'audio' && message.data) {
            const mimeType = typeof message.mimeType === 'string' ? message.mimeType : '';
            const rateMatch = mimeType.match(/rate=(\d+)/);
            const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
            onAgentAudioChunkRef.current?.(message.data, sampleRate);
            if (playAgentAudioRef.current) {
              playAudioChunk(message.data);
            }
          } else if (message.type === 'agent_audio_end') {
            onAgentAudioEndRef.current?.();
          } else if (message.type === 'silence_detected') {
            // Server detected silence (750ms) - keep recording active, just update display state
            // Don't stop recording - user can continue speaking without clicking mic again
            // Don't stop the resampler - keep recording active for continuous conversation
            setDisplayState('Thinking...');
          } else if (message.type === 'agent_speaking') {
            // Agent started speaking - keep recording active, just update display state
            // Don't stop recording - user can interrupt or continue after agent finishes
            // Don't stop the resampler - keep recording active for continuous conversation
            setIsSpeaking(true); // Set speaking state immediately so button stays pink
            setDisplayState('Agent speaking...');
          } else if (message.type === 'interrupted' && message.stopAudio) {
            stopAllPlayback();
            onAgentInterruptRef.current?.();
          } else if (message.type === 'text') {
            logger.debug('Text response:', message.text);
          } else if (message.type === 'error') {
            logger.error('Error from server:', message.message);
            setDisplayState('Click to start');
          } else if (message.type === 'session_ended') {
            // Server is disconnecting (timeout, max duration, etc.) – reset UI and stop mic
            const reason = message.reason || 'Session ended';
            logger.debug('Session ended by server', { reason });
            stopAllPlayback();
            onDisplayUrlRef.current?.(null);
            if (resamplerRef.current) {
              resamplerRef.current.stop();
              resamplerRef.current = null;
            }
            wsRef.current = null;
            setDisplayState(reason.length <= 40 ? reason : 'Session ended');
            setIsConnected(false);
            setIsRecording(false);
            willStartRecordingRef.current = false;
          } else if (message.type === 'intent' && message.intent === 'display-url' && message.payload) {
            const payload = message.payload as { url?: string; actionLabel?: string };
            if (payload.url && typeof payload.url === 'string') {
              const displayPayload = {
                url: payload.url,
                actionLabel: typeof payload.actionLabel === 'string' ? payload.actionLabel : 'Open link',
              };
              widgetLog.info('[AskableWS] Dispatching display-url to widget', displayPayload);
              const callback = onDisplayUrlRef.current;
              if (callback) {
                callback(displayPayload);
                widgetLog.debug('[AskableWS] onDisplayUrl callback executed');
              } else {
                widgetLog.warn('[AskableWS] onDisplayUrl ref is not set – URL bar may not show');
              }
            } else {
              widgetLog.warn('[AskableWS] display-url intent missing valid url', { payload });
            }
          } else if (message.type === 'intent' && message.intent === 'navigate-tab' && message.payload) {
            // For now, we treat navigate-tab as a request to surface a URL button that
            // the user can click to open the relevant dashboard/tab. This keeps the
            // widget logic simple and lets the host app handle actual navigation.
            const payload = message.payload as { tabId?: string; reason?: string; focusSectionId?: string };
            const rawTabId = typeof payload.tabId === 'string' ? payload.tabId.trim() : '';
            if (!rawTabId) {
              widgetLog.warn('[AskableWS] navigate-tab intent missing tabId', { payload });
            } else {
              try {
                let url: string;
                if (typeof window !== 'undefined') {
                  const base = new URL(window.location.href);
                  base.searchParams.set('tab', rawTabId);
                  url = base.toString();
                } else {
                  url = `/wealth-management/happyinvestor-in/portfolio?tab=${encodeURIComponent(rawTabId)}`;
                }
                const actionLabel =
                  typeof payload.reason === 'string' && payload.reason.trim()
                    ? payload.reason.trim()
                    : `Open ${rawTabId} tab`;

                const displayPayload = { url, actionLabel };
                widgetLog.info('[AskableWS] Converting navigate-tab → display-url', {
                  tabId: rawTabId,
                  url,
                  actionLabel,
                });
                const callback = onDisplayUrlRef.current;
                if (callback) {
                  callback(displayPayload);
                  widgetLog.debug('[AskableWS] onDisplayUrl callback executed for navigate-tab');
                } else {
                  widgetLog.warn(
                    '[AskableWS] onDisplayUrl ref is not set – URL bar may not show for navigate-tab',
                    { tabId: rawTabId },
                  );
                }
              } catch (e) {
                widgetLog.error('[AskableWS] Failed to build URL for navigate-tab intent', e);
              }
            }
          } else if (message.type === 'intent' && message.intent === 'form_field_update' && message.payload) {
            const payload = message.payload as { fieldName?: string; value?: string };
            if (typeof payload.fieldName === 'string' && payload.fieldName.trim()) {
              const value = payload.value != null ? String(payload.value) : '';
              widgetLog.info('[AskableWS] Form field update', { fieldName: payload.fieldName, valueLength: value.length });
              const callback = onFormFieldUpdateRef.current;
              if (callback) {
                callback(payload.fieldName.trim(), value);
              }
            }
          } else if (message.type === 'intent' && message.intent === 'form_submit') {
            widgetLog.info('[AskableWS] Form submit intent received');
            const callback = onFormSubmitRef.current;
            if (callback) {
              callback();
            }
          } else if (message.type && message.type !== 'audio' && message.type !== 'text' && message.type !== 'silence_detected' && message.type !== 'agent_speaking' && message.type !== 'interrupted' && message.type !== 'error' && message.type !== 'session_ended') {
            widgetLog.debug('[AskableWS] Unhandled message type', { type: message.type, message });
          }
        } catch (error) {
          widgetLog.error('[AskableWS] Error parsing message', error);
        }
      };

      ws.onerror = (error) => {
        // Clear connection timeout on error
        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }
        if (resamplerRef.current) {
          resamplerRef.current.stop();
          resamplerRef.current = null;
        }
        wsRef.current = null;
        logger.error('WebSocket error:', error);
        setDisplayState('Click to start');
        setIsConnected(false);
        willStartRecordingRef.current = false;
      };

      ws.onclose = () => {
        // Clear connection timeout on close
        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }
        // Stop microphone and reset refs so UI and mic state are fully disconnected
        if (resamplerRef.current) {
          resamplerRef.current.stop();
          resamplerRef.current = null;
        }
        wsRef.current = null;
        logger.debug('WebSocket closed');
        setIsConnected(false);
        setIsRecording(false);
        setDisplayState('Click to start');
        willStartRecordingRef.current = false;
      };
    } catch (error) {
      // Clear connection timeout on exception
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }
      
      logger.error('Connection error:', error);
      setDisplayState('Click to start');
      // Clear the flag on connection error
      willStartRecordingRef.current = false;
    }
  }, [wsUrl, playAudioChunk, stopAllPlayback, displayState]);

  // Start recording
  const startRecording = useCallback(async () => {
    if (isRecording) {
      return;
    }

    // Stop any existing resampler first
    if (resamplerRef.current) {
      resamplerRef.current.stop();
      resamplerRef.current = null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = ensureOutputContext();
      if (!ctx) {
        throw new Error('AudioContext not available');
      }

      await resumeAudio();

      const resampler = new AudioResampler(ctx, (base64Data) => {
        const wsReadyState = wsRef.current?.readyState;
        const isOpen = wsReadyState === WebSocket.OPEN;
        
        if (isOpen) {
          try {
            const message = JSON.stringify({
              type: 'audio',
              audio: base64Data,
            });
            wsRef.current.send(message);
          } catch (error) {
            console.error('❌ [Audio] Error sending audio chunk to WebSocket', error);
            logger.error('[Audio] Error sending audio chunk:', error);
          }
        }
      });

      await resampler.start(stream);
      resamplerRef.current = resampler;
      
      // Set both states together
      setIsRecording(true);
      setDisplayState('Listening');
      
      // Force immediate state update to Shadow DOM using requestAnimationFrame
      // This ensures the update happens after React processes the state changes
      requestAnimationFrame(() => {
        if (onStateChangeRef.current) {
          const stateToSend: WidgetState = {
            isRecording: true,
            isSpeaking: false,
            isConnected: true,
            displayState: 'Listening' as DisplayState,
            language,
          };
          onStateChangeRef.current(stateToSend);
        }
      });
      
      // Clear the flag after successfully starting recording
      willStartRecordingRef.current = false;
    } catch (error) {
      logger.error('Error starting recording:', error);
      setDisplayState('Click to start');
      // Clear the flag on error
      willStartRecordingRef.current = false;
    }
  }, [isRecording, ensureOutputContext, resumeAudio]);

  // Stop recording and disconnect
  const stopRecording = useCallback(() => {
    if (resamplerRef.current) {
      resamplerRef.current.stop();
      resamplerRef.current = null;
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'audioStreamEnd',
      }));
      
      // Close WebSocket immediately to disconnect
      logger.debug('Closing WebSocket to disconnect');
      wsRef.current.close();
    }

    setIsRecording(false);
    setIsConnected(false);
    setDisplayState('Click to start');
  }, []);

  // Handle mic click
  const handleMicClick = useCallback(async () => {
    if (isRecording) {
      // User clicked mic button while already recording - stop recording and terminate session
      stopRecording();
      return;
    }

    // Check WebSocket connection state - verify actual WebSocket state, not just React state
    const wsIsOpen = wsRef.current?.readyState === WebSocket.OPEN;
    const wsReadyState = wsRef.current?.readyState;
    
    // Use actual WebSocket state as source of truth, not just React state
    if (!wsIsOpen) {
      setDisplayState('Connecting...');
      
      // Mark that we're about to start recording after connection
      willStartRecordingRef.current = true;
      
      // Connect first, then start recording after connection is established
      await connect();
      
      // Poll for WebSocket to be open (with timeout)
      // Use configurable timeout (30 seconds default, supports cold boot scenarios)
      // Can be configured via window.__askableWsConnectionTimeout (in milliseconds)
      const maxWait = typeof window !== 'undefined' && (window as any).__askableWsConnectionTimeout
        ? parseInt((window as any).__askableWsConnectionTimeout, 10)
        : 30000; // Default 30 seconds to handle cold boot scenarios
      const startTime = Date.now();
      const checkInterval = 50; // Check every 50ms
      
      while (wsRef.current?.readyState !== WebSocket.OPEN) {
        if (Date.now() - startTime > maxWait) {
          logger.error('🎤 [Widget] WebSocket connection timeout', {
            wsReadyState: wsRef.current?.readyState,
            elapsed: Date.now() - startTime,
            maxWait,
          });
          willStartRecordingRef.current = false;
          setDisplayState('Connection timeout. Please try again.');
          return;
        }
        await new Promise(resolve => setTimeout(resolve, checkInterval));
      }
      
      stopAllPlayback();
      startRecording();
      // Clear the flag after starting recording
      willStartRecordingRef.current = false;
    } else {
      // WebSocket is open - start recording immediately (don't show "Connecting...")
      // Double-check WebSocket is actually open before starting recording
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        // Fall through to reconnect logic
        setDisplayState('Connecting...');
        willStartRecordingRef.current = true;
        await connect();
        // Poll for connection
        const maxWait = 30000;
        const startTime = Date.now();
        const checkInterval = 50;
        while (wsRef.current?.readyState !== WebSocket.OPEN) {
          if (Date.now() - startTime > maxWait) {
            logger.error('🎤 [Widget] WebSocket connection timeout after mic click');
            setDisplayState('Connection timeout. Please try again.');
            return;
          }
          await new Promise(resolve => setTimeout(resolve, checkInterval));
        }
      }
      
      stopAllPlayback();
      // Clear speaking state if it was set
      setIsSpeaking(false);
      // Ensure isConnected state is synced with WebSocket state
      if (!isConnected) {
        setIsConnected(true);
      }
      startRecording();
    }
  }, [isRecording, isConnected, connect, startRecording, stopRecording, stopAllPlayback, displayState]);

  // Expose mic API
  useEffect(() => {
    if (onMicApiReady) {
      onMicApiReady({ handleMicClick, disconnect: stopRecording });
    }
  }, [handleMicClick, onMicApiReady, stopRecording]);

  // Connect on mount
  /*
  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (resamplerRef.current) {
        resamplerRef.current.stop();
      }
      stopAllPlayback();
    };
  }, [connect, stopAllPlayback]);
  */

  // Update callback refs when they change
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);
  useEffect(() => {
    onDisplayUrlRef.current = onDisplayUrl;
  }, [onDisplayUrl]);
  useEffect(() => {
    onAgentAudioChunkRef.current = onAgentAudioChunk;
    onAgentAudioEndRef.current = onAgentAudioEnd;
    onAgentInterruptRef.current = onAgentInterrupt;
    playAgentAudioRef.current = playAgentAudio;
  }, [onAgentAudioChunk, onAgentAudioEnd, onAgentInterrupt, playAgentAudio]);

  // Update state - force update when recording starts to ensure UI transitions properly
  useEffect(() => {
    if (onStateChangeRef.current) {
      const state: WidgetState = {
        isRecording,
        isSpeaking,
        isConnected,
        displayState,
        language,
      };
      // Only log state changes that matter (recording state changes)
      if (isRecording || displayState === 'Listening' || displayState === 'Connecting...') {
        logger.debug('State changed (useEffect)', {
          isRecording,
          displayState,
          isConnected,
        });
      }
      onStateChangeRef.current(state);
    } else {
      logger.error('🔄 [Widget] onStateChangeRef.current is null in useEffect!');
    }
  }, [isRecording, isSpeaking, isConnected, displayState, language]);

  // Force state update after recording state changes to ensure UI updates
  useEffect(() => {
    if (isRecording && onStateChangeRef.current) {
      // Small delay to ensure state has settled
      const timeoutId = setTimeout(() => {
        if (onStateChangeRef.current) {
          onStateChangeRef.current({
            isRecording,
            isSpeaking,
            isConnected,
            displayState,
            language,
          });
        }
      }, 50);
      return () => clearTimeout(timeoutId);
    }
  }, [isRecording]);

  // Update display state based on speaking status
  useEffect(() => {
    // Don't override tool call states or other special states
    if (displayState === 'Submitting email address...' || displayState === 'Done') {
      return;
    }
    
    // When agent starts speaking, transition to "Agent speaking..."
    if (isSpeaking) {
      if (displayState === 'Connecting...' || displayState === 'Listening' || displayState === 'Thinking...') {
        setDisplayState('Agent speaking...');
      }
    }
    // When agent stops speaking and we're still recording, set back to "Listening"
    else if (!isSpeaking && isRecording) {
      if (displayState === 'Agent speaking...' || displayState === 'Speaking') {
        setDisplayState('Listening');
      }
    }
    // When agent stops speaking and we're not recording, set to "Thinking..."
    else if (!isSpeaking && !isRecording && displayState === 'Agent speaking...') {
      setDisplayState('Thinking...');
    }
  }, [isSpeaking, isRecording, displayState]);

  // Cleanup connection timeout on unmount
  useEffect(() => {
    return () => {
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }
      if (resamplerRef.current) {
        resamplerRef.current.stop();
        resamplerRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  return null;
}

/**
 * Vanilla JS / Shadow DOM wrapper
 */
class AskableWSWidget {
  private config: AskableWidgetConfig;
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  /** Script element that bootstrapped the widget (for embed auto container resolution). */
  private scriptElement: HTMLScriptElement | null = null;
  private fingerprint: string = '';
  private reactRoot: Root | null = null;
  private reactContainer: HTMLElement | null = null;
  private wsUrl: string | null = null;
  private sessionId: string | null = null;
  private micApi: { handleMicClick: () => void } | null = null;
  private lastScrollY: number = 0;
  private isVisible: boolean = true;
  private scrollTimeout: number | null = null;
  private initialScrollTimer: number | null = null;
  private isRecording: boolean = false;
  private isSpeaking: boolean = false;
  private autoOpenTimeout: number | null = null;
  private shouldAutoOpen: boolean = false;
  /** Widget UI from agent (color, status texts); set from /api/voice/proxy response. */
  private widgetConfig: WidgetConfigFromApi = { statusTexts: { ...DEFAULT_STATUS_TEXTS } };
  /** Analytics: track first mic click / session start events. */
  private hasSentMicClickEvent: boolean = false;
  private hasSentSessionStartEvent: boolean = false;

  constructor(config: AskableWidgetConfig) {
    this.config = {
      siteId: config.siteId,
      apiBaseUrl: config.apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
      position: config.position || 'bottom-right',
      language: config.language || 'en',
      autoOpen: config.autoOpen,
      autoOpenDelayMs: config.autoOpenDelayMs,
      embed: config.embed ?? false,
      embedContainer: config.embedContainer,
      autoStart: config.autoStart,
      theme: config.theme,
      size: config.size,
      label: config.label,
      formId: config.formId,
    };
    // Script element is only set when constructed from auto-init; optional for manual usage.
    this.scriptElement = (config as any).scriptElement || null;
    this.init();
  }

  /**
   * Send a single widget analytics event to the backend.
   * Best-effort: failures are logged in dev but never throw.
   */
  private async sendAnalyticsEvent(
    eventType: string,
    extraProperties?: Record<string, unknown>,
  ): Promise<void> {
    try {
      const baseUrl =
        this.config.apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
      const url = `${baseUrl}/api/widget/analytics`;
      const properties: Record<string, unknown> = {
        ...extraProperties,
      };
      if (typeof window !== 'undefined') {
        properties.pageUrl = window.location.href;
        properties.referrer = document.referrer || undefined;
      }

      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: this.config.siteId,
          sessionId: this.sessionId,
          widgetType: this.config.embed ? 'askable-ws-embed' : 'askable-ws',
          eventType,
          properties,
        }),
        keepalive: true,
      });
    } catch (error) {
      if (isDev) {
        // eslint-disable-next-line no-console
        console.error('[AskableWS] Failed to send widget analytics event', {
          eventType,
          error,
        });
      }
    }
  }

  /** AS-WIDGET-2-8: Discover form fields from host document (name, type, label, required). */
  private discoverFormFields(formId: string): Array<{ name: string; type?: string; label?: string; required?: boolean }> {
    if (typeof document === 'undefined') return [];
    let el: Element | null =
      document.getElementById(formId) ||
      document.querySelector(formId.startsWith('#') ? formId : `#${formId}`) ||
      document.querySelector(`[data-form-id="${formId}"]`);
    if (!el) return [];
    const form = el instanceof HTMLFormElement ? el : (el.querySelector('form') || el) as HTMLFormElement;
    if (!form || typeof form.elements === 'undefined') return [];
    const fields: Array<{ name: string; type?: string; label?: string; required?: boolean }> = [];
    const seen = new Set<string>();
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach((el) => {
      const name = (el as HTMLInputElement).name;
      if (!name || seen.has(name)) return;
      seen.add(name);
      const type = (el as HTMLInputElement).type || (el.tagName === 'SELECT' ? 'select-one' : el.tagName === 'TEXTAREA' ? 'textarea' : 'text');
      let label: string | undefined;
      const id = (el as HTMLElement).id;
      if (id) {
        const labelEl = form.querySelector(`label[for="${id}"]`);
        if (labelEl && labelEl.textContent) label = labelEl.textContent.trim();
      }
      if (!label && el.getAttribute('aria-label')) label = el.getAttribute('aria-label') || undefined;
      if (!label && el.getAttribute('data-label')) label = el.getAttribute('data-label') || undefined;
      const required = (el as HTMLInputElement).required === true;
      fields.push({ name, type, label, required });
    });
    return fields;
  }

  /**
   * AS-WIDGET-2-8: Set value on an input/textarea and notify React (and handlers that rely on input/change events).
   * Uses the native value setter when available so controlled components and handleChange see the update.
   */
  private setInputValueAndNotify(
    el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
    value: string
  ): void {
    const proto =
      el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    const nativeSet = descriptor?.set;
    if (nativeSet) {
      nativeSet.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      (el as HTMLInputElement).value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /** AS-WIDGET-2-8: Update a single field in the host form (called when form_field_update intent is received). */
  private updateHostFormField(formId: string, fieldName: string, value: string): void {
    if (typeof document === 'undefined') return;
    let el: Element | null =
      document.getElementById(formId) ||
      document.querySelector(formId.startsWith('#') ? formId : `#${formId}`) ||
      document.querySelector(`[data-form-id="${formId}"]`);
    if (!el) {
      widgetLog.warn('[AskableWS] Form not found for form_field_update', { formId, fieldName });
      return;
    }
    const form = el instanceof HTMLFormElement ? el : (el.querySelector('form') || el) as HTMLFormElement;
    const raw = form.elements?.namedItem(fieldName);
    const singleEl =
      raw && !('length' in raw)
        ? (raw as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)
        : raw && (raw as RadioNodeList).length
          ? (raw as RadioNodeList)[0]
          : form.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[name="${fieldName}"]`);
    if (singleEl && 'value' in singleEl) {
      this.setInputValueAndNotify(
        singleEl as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
        value
      );
      widgetLog.debug('[AskableWS] Form field updated', { formId, fieldName });
    } else {
      widgetLog.warn('[AskableWS] Form field not found', { formId, fieldName });
    }
  }

  /** AS-WIDGET-2-8: Submit the host form (called when form_submit intent is received). */
  private submitHostForm(formId: string): void {
    if (typeof document === 'undefined') return;
    let el: Element | null =
      document.getElementById(formId) ||
      document.querySelector(formId.startsWith('#') ? formId : `#${formId}`) ||
      document.querySelector(`[data-form-id="${formId}"]`);
    if (!el) {
      widgetLog.warn('[AskableWS] Form not found for form_submit', { formId });
      return;
    }
    const form = el instanceof HTMLFormElement ? el : (el.querySelector('form') || el) as HTMLFormElement;
    if (!form) {
      widgetLog.warn('[AskableWS] Form element not found for form_submit', { formId });
      return;
    }
    // Prefer clicking the submit button so React's onSubmit is reliably triggered (requestSubmit can miss in some React/event setups)
    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    if (submitBtn && !submitBtn.disabled) {
      submitBtn.click();
      widgetLog.debug('[AskableWS] Form submitted via submit button click', { formId });
      return;
    }
    if (typeof form.requestSubmit === 'function') {
      form.requestSubmit();
      widgetLog.debug('[AskableWS] Form submitted via requestSubmit', { formId });
    } else {
      // Fallback: dispatch submit event so React's onSubmit runs (e.g. React 17+ delegation)
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      widgetLog.debug('[AskableWS] Form submitted via dispatchEvent', { formId });
    }
  }

  private async init() {
    this.fingerprint = await this.generateFingerprint();

    // AS-WIDGET-2-8: Discover form fields when formId is set (voice form mode)
    const formFields =
      this.config.formId && typeof document !== 'undefined'
        ? this.discoverFormFields(this.config.formId)
        : undefined;

    // Fetch WebSocket connection info
    try {
      const body: Record<string, unknown> = {
        siteId: this.config.siteId,
        fingerprint: this.fingerprint,
        language: this.config.language || 'en',
      };
      if (formFields && formFields.length > 0) {
        body.formFields = formFields;
        widgetLog.info('[AskableWS] Voice form mode: sending form fields to proxy', {
          formId: this.config.formId,
          count: formFields.length,
          names: formFields.map((f) => f.name),
        });
      }
      const response = await fetch(`${this.config.apiBaseUrl}/api/voice/proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to get connection info' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      this.wsUrl = data.wsUrl;
      this.sessionId = data.sessionId;
      if (data.widgetConfig && typeof data.widgetConfig === 'object') {
        this.widgetConfig = {
          color: data.widgetConfig.color,
          statusTexts: {
            ...DEFAULT_STATUS_TEXTS,
            ...(data.widgetConfig.statusTexts || {}),
          },
        };
      }

      logger.debug('Connection info received', {
        hasWsUrl: !!this.wsUrl,
        hasSessionId: !!this.sessionId,
        hasWidgetConfig: !!data.widgetConfig,
      });
      // AS-WIDGET-2-2: widget_load – once per widget lifecycle.
      this.sendAnalyticsEvent('widget_load', {
        hasWsUrl: !!this.wsUrl,
        hasSessionId: !!this.sessionId,
      }).catch(() => {
        // Best-effort only.
      });
    } catch (error: any) {
      logger.error('Failed to fetch connection info', error);
      // AS-WIDGET-2-2: connection_error during initialization.
      this.sendAnalyticsEvent('connection_error', {
        phase: 'init',
        errorMessage: error?.message,
      }).catch(() => {
        // ignore
      });
      this.showError('Failed to initialize');
      return;
    }

    // Create Shadow DOM host
    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-ws-widget-host';

    const isEmbed = !!this.config.embed;
    if (isEmbed) {
      // Embed mode: inline in host container, no fixed positioning.
      this.hostElement.style.cssText = `
        position: relative;
        width: 100%;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        transition: transform 0.3s ease-in-out, opacity 0.3s ease-in-out;
        transform: translateY(0);
        opacity: 1;
      `;
    } else {
      // Floating mode (existing behavior): fixed in a corner.
      this.hostElement.style.cssText = `
        position: fixed;
        ${this.config.position?.includes('right') ? 'right: 20px;' : 'left: 20px;'}
        ${this.config.position?.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        transition: transform 0.3s ease-in-out, opacity 0.3s ease-in-out;
        transform: translateY(0);
        opacity: 1;
      `;
    }

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });
    this.injectStyles();
    this.createUI();
    this.mountReactComponent();

    // Append host either to embed container or document.body
    if (isEmbed) {
      const container = this.resolveEmbedContainer();
      (container || document.body).appendChild(this.hostElement);
      widgetLog.debug('[AskableWS] Embed mode enabled – mounted inline, skipping scroll detection');
    } else {
      document.body.appendChild(this.hostElement);
      // Initialize scroll detection only for floating mode
      this.initScrollDetection();
    }

    // Initialize auto-open behavior (time-based)
    this.initAutoOpen();
  }

  /** Resolve status area text from display state using agentConfig statusTexts. */
  private getStatusText(displayState: DisplayState): string {
    const key = DISPLAY_STATE_TO_KEY[displayState];
    const texts = this.widgetConfig?.statusTexts ?? DEFAULT_STATUS_TEXTS;
    return (key && texts[key]) || texts.clickToSpeak || 'Click to speak';
  }

  private async generateFingerprint(): Promise<string> {
    const components: string[] = [];
    components.push(navigator.userAgent);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('Askable Widget Fingerprint', 2, 2);
        const dataUrl = canvas.toDataURL();
        components.push(dataUrl.substring(0, 100));
      }
    } catch {
      // ignore
    }

    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

    const combined = components.join('|');
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private injectStyles() {
    if (!this.shadowRoot) return;

    const primaryColor = this.widgetConfig?.color || '#4facfe';
    const primaryGradientEnd = this.widgetConfig?.color ? this.lightenHex(primaryColor, 0.2) : '#00f2fe';
    const primaryRgb = this.hexToRgb(primaryColor);

    // Map size preset to concrete pixel size for mic button.
    let micSize = 64;
    if (this.config.size === 'small') {
      micSize = 48;
    } else if (this.config.size === 'large') {
      micSize = 80;
    }

    const style = document.createElement('style');
    style.textContent = `
      :host {
        all: initial;
        display: block;
      }
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      .askable-widget-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .askable-mic-button {
        width: ${micSize}px;
        height: ${micSize}px;
        border-radius: 50%;
        border: none;
        background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryGradientEnd} 100%);
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        transition: all 0.3s ease;
        font-size: 24px;
      }
      .askable-mic-button:hover {
        transform: scale(1.05);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
      }
      .askable-mic-button.recording {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%) !important;
        animation: pulse 1.5s ease-in-out infinite !important;
      }
      @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
      }
      /* Liquid glass: translucent, frosted, works on light and dark backgrounds */
      .askable-status {
        font-size: 12px;
        color: #333;
        text-align: center;
        padding: 6px 10px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.25);
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      }
      .askable-status.recording {
        color: #c62828;
        background: rgba(255, 255, 255, 0.16);
        border-color: rgba(245, 87, 108, 0.35);
        box-shadow: 0 2px 12px rgba(245, 87, 108, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      }
      .askable-status.speaking {
        color: ${primaryColor};
        background: rgba(255, 255, 255, 0.16);
        border-color: rgba(${primaryRgb}, 0.4);
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      }
      /* Liquid glass URL bar (server-sent display-url intent) */
      .askable-url-bar-container {
        width: 100%;
        max-width: 280px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .askable-url-bar {
        font-size: 11px;
        color: #333;
        text-align: left;
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.25);
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.2);
        word-break: break-all;
        line-height: 1.3;
      }
      .askable-url-action-btn {
        width: 100%;
        padding: 8px 12px;
        border-radius: 8px;
        border: none;
        background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryGradientEnd} 100%);
        color: white;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .askable-url-action-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }
      .askable-url-dismiss {
        align-self: flex-end;
        font-size: 10px;
        color: #666;
        background: none;
        border: none;
        cursor: pointer;
        padding: 2px 4px;
        margin-top: -4px;
      }
      .askable-url-dismiss:hover {
        color: #333;
      }
    `;
    this.shadowRoot.appendChild(style);
  }

  private lightenHex(hex: string, factor: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6 && clean.length !== 3) return '#00f2fe';
    const r = clean.length === 3
      ? parseInt(clean[0] + clean[0], 16)
      : parseInt(clean.slice(0, 2), 16);
    const g = clean.length === 3
      ? parseInt(clean[1] + clean[1], 16)
      : parseInt(clean.slice(2, 4), 16);
    const b = clean.length === 3
      ? parseInt(clean[2] + clean[2], 16)
      : parseInt(clean.slice(4, 6), 16);
    const lr = Math.min(255, Math.round(r + (255 - r) * factor));
    const lg = Math.min(255, Math.round(g + (255 - g) * factor));
    const lb = Math.min(255, Math.round(b + (255 - b) * factor));
    return `#${[lr, lg, lb].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  }

  private hexToRgb(hex: string): string {
    const clean = hex.replace('#', '');
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      return `${r}, ${g}, ${b}`;
    }
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return `${r}, ${g}, ${b}`;
    }
    return '79, 172, 254';
  }

  /**
   * Resolve the DOM container for embed mode.
   * - If embedContainer is a selector, use the first match.
   * - If embedContainer is \"auto\" or undefined, try to use the script tag's parent.
   * - Fallback: null (caller will append to document.body).
   */
  private resolveEmbedContainer(): HTMLElement | null {
    if (!this.config.embed) return null;

    const containerSelector = this.config.embedContainer;
    if (containerSelector && containerSelector !== 'auto') {
      const el = document.querySelector<HTMLElement>(containerSelector);
      if (el) {
        return el;
      }
      widgetLog.warn('[AskableWS] Embed container selector not found, falling back to auto', {
        selector: containerSelector,
      });
    }

    // Auto mode: use script tag's parent if available.
    if (this.scriptElement && this.scriptElement.parentElement) {
      return this.scriptElement.parentElement as HTMLElement;
    }

    return null;
  }

  private initScrollDetection() {
    // Check initial scroll position
    const initialScrollY = window.scrollY || document.documentElement.scrollTop;
    this.lastScrollY = initialScrollY;

    // If user is already scrolled down, show widget for 10 seconds then hide
    if (initialScrollY > 50) {
      logger.debug('User already scrolled on load, will hide after 10 seconds');
      this.initialScrollTimer = window.setTimeout(() => {
        this.hideWidget();
      }, 10000);
    } else {
      // User is at top, widget should be visible
      this.showWidget();
    }

    // Add scroll event listener with throttling
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          this.handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Store cleanup function
    (this as any).__scrollCleanup = () => {
      window.removeEventListener('scroll', handleScroll);
      if (this.scrollTimeout) {
        clearTimeout(this.scrollTimeout);
      }
      if (this.initialScrollTimer) {
        clearTimeout(this.initialScrollTimer);
      }
    };
  }

  /**
   * Initialize simple time-based auto-open.
   *
   * When enabled, this will:
   * - ensure the widget is visible, and
   * - programmatically trigger the same behavior as a mic click
   *   (connection + recording) after an optional delay.
   *
   * Future enhancement: replace or extend this with intent-based
   * triggers (scroll depth, exit intent, idle time, etc.).
   */
  private initAutoOpen() {
    if (!this.config.autoOpen || typeof window === 'undefined') {
      return;
    }

    // Guard against multiple initializations
    if (this.autoOpenTimeout !== null || this.shouldAutoOpen) {
      return;
    }

    const delay =
      typeof this.config.autoOpenDelayMs === 'number' && this.config.autoOpenDelayMs > 0
        ? this.config.autoOpenDelayMs
        : 0;

    this.shouldAutoOpen = true;
    this.autoOpenTimeout = window.setTimeout(() => {
      this.autoOpenTimeout = null;
      this.triggerAutoOpenIfReady();
    }, delay);
  }

  /**
   * Attempt to run auto-open if we have everything we need.
   * If the React mic API is not yet ready, this will retry once
   * shortly after.
   */
  private triggerAutoOpenIfReady() {
    if (!this.shouldAutoOpen) return;

    // If the widget has been destroyed or user is already interacting, abort.
    if (!this.hostElement || this.isRecording || this.isSpeaking) {
      this.shouldAutoOpen = false;
      return;
    }

    if (this.micApi && typeof this.micApi.handleMicClick === 'function') {
      // Ensure widget is visible before starting the session
      this.showWidget();
      this.micApi.handleMicClick();
      this.shouldAutoOpen = false;
      return;
    }

    // Mic API not yet ready; retry once after a short delay.
    if (typeof window !== 'undefined') {
      window.setTimeout(() => this.triggerAutoOpenIfReady(), 100);
    }
  }

  private handleScroll() {
    if (!this.hostElement) return;

    const currentScrollY = window.scrollY || document.documentElement.scrollTop;
    const scrollDifference = currentScrollY - this.lastScrollY;
    const scrollThreshold = 10; // Minimum scroll distance to trigger show/hide

    // Only react to significant scroll movements
    if (Math.abs(scrollDifference) < scrollThreshold) {
      return;
    }

    // Clear any pending timeout
    if (this.scrollTimeout) {
      clearTimeout(this.scrollTimeout);
      this.scrollTimeout = null;
    }

    // Determine scroll direction
    const isScrollingDown = scrollDifference > 0;
    const isScrollingUp = scrollDifference < 0;
    const isAtTop = currentScrollY < 50;

    // If at top, always show
    if (isAtTop) {
      this.showWidget();
      this.lastScrollY = currentScrollY;
      return;
    }

    // Show/hide immediately based on scroll direction
    // Don't hide if user is recording or speaking
    if (isScrollingDown && this.isVisible && !this.isRecording && !this.isSpeaking) {
      this.hideWidget();
    } else if (isScrollingUp && !this.isVisible) {
      this.showWidget();
    }
    
    this.lastScrollY = currentScrollY;
  }

  private showWidget() {
    if (!this.hostElement || this.isVisible) return;
    
    this.isVisible = true;
    this.hostElement.style.transform = 'translateY(0)';
    this.hostElement.style.opacity = '1';
    logger.debug('📜 [Widget] Widget shown');
  }

  private hideWidget() {
    if (!this.hostElement || !this.isVisible) return;
    
    this.isVisible = false;
    // Calculate translateY based on position (only meaningful for floating mode).
    const translateY = this.config.position?.includes('bottom') ? '100%' : '-100%';
    this.hostElement.style.transform = `translateY(${translateY})`;
    this.hostElement.style.opacity = '0';
    logger.debug('📜 [Widget] Widget hidden');
  }

  private createUI() {
    if (!this.shadowRoot) return;

    const container = document.createElement('div');
    container.className = 'askable-widget-container';

    const micButton = document.createElement('button');
    micButton.className = 'askable-mic-button';
    micButton.innerHTML = '🎤';
    const micLabel = this.config.label || 'Start voice conversation';
    micButton.setAttribute('aria-label', micLabel);
    micButton.setAttribute('type', 'button'); // Ensure it's a button, not submit
    micButton.tabIndex = 0; // Make it focusable
    
    // Add multiple event listeners to catch clicks
    const clickHandler = (e: MouseEvent | KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this.handleMicClick();
    };
    
    micButton.addEventListener('click', clickHandler, { capture: true });
    micButton.addEventListener('click', clickHandler, { capture: false });
    // Also add keyboard support
    micButton.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        clickHandler(e);
      }
    });

    const status = document.createElement('div');
    status.className = 'askable-status';
    status.textContent = this.getStatusText('Click to start');

    const urlBarContainer = document.createElement('div');
    urlBarContainer.className = 'askable-url-bar-container';
    urlBarContainer.style.display = 'none';

    container.appendChild(micButton);
    container.appendChild(status);
    container.appendChild(urlBarContainer);
    this.shadowRoot.appendChild(container);

    (this.shadowRoot as any).micButton = micButton;
    (this.shadowRoot as any).status = status;
    (this.shadowRoot as any).urlBarContainer = urlBarContainer;
  }

  /**
   * Show or hide the liquid glass URL bar (from server display-url intent).
   * Called by the React component when it receives an intent message.
   */
  private setDisplayUrl(payload: DisplayUrlPayload | null): void {
    widgetLog.info('[AskableWS] setDisplayUrl called', payload ? { url: payload.url, actionLabel: payload.actionLabel } : 'null (clear)');
    const urlBarContainer = (this.shadowRoot as any)?.urlBarContainer as HTMLElement | undefined;
    if (!urlBarContainer) {
      widgetLog.warn('[AskableWS] setDisplayUrl: urlBarContainer not found in shadow root');
      return;
    }

    urlBarContainer.innerHTML = '';
    urlBarContainer.style.display = payload ? 'flex' : 'none';

    if (!payload) return;

    const maxUrlLen = 60;
    const displayUrl = payload.url.length > maxUrlLen ? payload.url.slice(0, maxUrlLen) + '…' : payload.url;

    const bar = document.createElement('div');
    bar.className = 'askable-url-bar';
    bar.textContent = displayUrl;
    bar.setAttribute('title', payload.url);

    const btn = document.createElement('button');
    btn.className = 'askable-url-action-btn';
    btn.textContent = payload.actionLabel || 'Open link';
    btn.setAttribute('type', 'button');
    btn.addEventListener('click', () => {
      try {
        window.open(payload.url, '_blank', 'noopener,noreferrer');
      } catch {
        (window as any).location.href = payload.url;
      }
    });

    const dismiss = document.createElement('button');
    dismiss.className = 'askable-url-dismiss';
    dismiss.textContent = 'Dismiss';
    dismiss.setAttribute('type', 'button');
    dismiss.addEventListener('click', () => this.setDisplayUrl(null));

    urlBarContainer.appendChild(bar);
    urlBarContainer.appendChild(btn);
    urlBarContainer.appendChild(dismiss);
    widgetLog.debug('[AskableWS] URL bar DOM updated', { containerDisplay: urlBarContainer.style.display });
  }

  private mountReactComponent() {
    if (!this.shadowRoot || !this.wsUrl || !this.sessionId) return;

    this.reactContainer = document.createElement('div');
    this.reactContainer.style.display = 'none';
    this.shadowRoot.appendChild(this.reactContainer);

    this.reactRoot = createRoot(this.reactContainer);
    this.reactRoot.render(
      React.createElement(AskableWSWidgetComponent, {
        key: this.config.language || 'en',
        language: this.config.language || 'en',
        wsUrl: this.wsUrl,
        sessionId: this.sessionId,
        initialConnected: true, // Set to true after initialization to show light blue button
        onStateChange: (state: WidgetState) => this.updateUIFromReact(state),
        onMicApiReady: (api: { handleMicClick: () => void }) => {
          this.micApi = api;
          // If auto-open is configured and pending, attempt it now.
          this.triggerAutoOpenIfReady();
        },
        onDisplayUrl: (payload: DisplayUrlPayload | null) => this.setDisplayUrl(payload),
        onFormFieldUpdate: this.config.formId
          ? (fieldName: string, value: string) => this.updateHostFormField(this.config.formId!, fieldName, value)
          : undefined,
        onFormSubmit: this.config.formId ? () => this.submitHostForm(this.config.formId!) : undefined,
      }),
    );

    // Trigger initial state update after mounting
    setTimeout(() => {
      this.updateUIFromReact({
        isRecording: false,
        isSpeaking: false,
        isConnected: true, // Since initialConnected is true
        displayState: 'Click to start',
        language: this.config.language || 'en',
      });
    }, 100);
  }

  private handleMicClick() {
    if (this.micApi && typeof this.micApi.handleMicClick === 'function') {
      try {
        // AS-WIDGET-2-2: mic_click and session_start (first logical session).
        if (!this.hasSentMicClickEvent) {
          this.hasSentMicClickEvent = true;
          this.sendAnalyticsEvent('mic_click').catch(() => {
            // best-effort
          });
        }
        if (!this.isRecording && !this.hasSentSessionStartEvent) {
          this.hasSentSessionStartEvent = true;
          this.sendAnalyticsEvent('session_start', {
            sessionId: this.sessionId,
            source: 'widget_mic_click',
          }).catch(() => {
            // best-effort
          });
        }
        this.micApi.handleMicClick();
      } catch (error) {
        logger.error('Error calling handleMicClick:', error);
      }
    }
  }

  private openAndStartRetryCount = 0;
  private static readonly OPEN_AND_START_MAX_RETRIES = 20;

  /**
   * Public API: show the widget and start the voice session (same as clicking the mic).
   * Call from in-page CTA (e.g. large mic button) so the agent opens and starts speaking.
   */
  public openAndStart(): void {
    this.showWidget();
    if (this.micApi && typeof this.micApi.handleMicClick === 'function') {
      this.openAndStartRetryCount = 0;
      this.micApi.handleMicClick();
    } else if (typeof window !== 'undefined' && this.openAndStartRetryCount < AskableWSWidget.OPEN_AND_START_MAX_RETRIES) {
      this.openAndStartRetryCount += 1;
      window.setTimeout(() => this.openAndStart(), 150);
    } else {
      this.openAndStartRetryCount = 0;
    }
  }

  private updateUIFromReact(state?: WidgetState) {

    // Update recording/speaking state for scroll detection
    if (state) {
      this.isRecording = state.isRecording;
      this.isSpeaking = state.isSpeaking;
      
      // Always show widget when recording or speaking
      if ((state.isRecording || state.isSpeaking) && !this.isVisible) {
        this.showWidget();
        // Clear initial scroll timer if user starts interacting
        if (this.initialScrollTimer) {
          clearTimeout(this.initialScrollTimer);
          this.initialScrollTimer = null;
        }
      }
    }

    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      const micButton = (this.shadowRoot as any)?.micButton as HTMLButtonElement | undefined;
      const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;

      if (!micButton || !status) {
        // Retry once if elements not found (might be timing issue)
        setTimeout(() => this.updateUIFromReact(state), 50);
        return;
      }

      const fallbackState: DisplayState = 'Click to start';
      const effectiveState: WidgetState =
        state || {
          isRecording: false,
          isSpeaking: false,
          isConnected: false,
          displayState: fallbackState,
          language: this.config.language || 'en',
        };

      // Clear all classes first (but preserve button functionality)
      micButton.className = 'askable-mic-button';
      // Ensure button is always enabled and clickable
      micButton.disabled = false;
      micButton.style.pointerEvents = 'auto';
      micButton.style.cursor = 'pointer';
      // Ensure button is visible and accessible
      micButton.style.display = 'flex';
      micButton.style.visibility = 'visible';
      micButton.style.opacity = '1';
      status.className = 'askable-status';

      // Button stays pink during active session states (recording, speaking, or waiting for response)
      // Active states: Connecting, Listening, Speaking, Agent speaking, Waiting for response
      // Inactive states: Click to start, Connection timeout, Done, Session ended
      const activeDisplayStates: DisplayState[] = [
        'Connecting...',
        'Listening',
        'Speaking',
        'Agent speaking...',
        'Thinking...',
      ];
      const isActiveSession = 
        effectiveState.isRecording || 
        effectiveState.isSpeaking || 
        (effectiveState.displayState && activeDisplayStates.includes(effectiveState.displayState));
      
      if (isActiveSession) {
        micButton.classList.add('recording');
      }

      // Status styling: recording (red) when recording, speaking (primary color) when speaking
      if (effectiveState.isRecording) {
        status.classList.add('recording');
      } else if (effectiveState.isSpeaking) {
        status.classList.add('speaking');
      }

      const newStatusText = this.getStatusText(effectiveState.displayState || fallbackState);
      status.textContent = newStatusText;
    });
  }

  private showError(message: string) {
    const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;
    if (status) {
      status.textContent = message;
    }
  }

  public destroy() {
    // Clear scroll listeners and timers
    if ((this as any).__scrollCleanup) {
      try {
        (this as any).__scrollCleanup();
      } catch {
        // ignore
      }
    }
    if (this.autoOpenTimeout !== null) {
      clearTimeout(this.autoOpenTimeout);
      this.autoOpenTimeout = null;
    }
    this.shouldAutoOpen = false;

    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
    this.hostElement = null;
    this.shadowRoot = null;
    this.hasSentMicClickEvent = false;
    this.hasSentSessionStartEvent = false;
  }
}

// Auto-initialize from script tag
if (typeof window !== 'undefined') {
  (window as any).initAskableWSWidget = (config: AskableWidgetConfig) => {
    return new AskableWSWidget(config);
  };

  const script = document.querySelector('script[data-site-id][data-widget-type="ws"]') as HTMLScriptElement | null;
  if (script) {
    const siteId = script.getAttribute('data-site-id');
    const apiBaseUrl = script.getAttribute('data-api-base-url');
    const position = script.getAttribute('data-position') as any;
    const language = script.getAttribute('data-language');
    const autoOpenAttr = script.getAttribute('data-auto-open');
    const autoOpenDelayAttr = script.getAttribute('data-auto-open-delay');
    const embedAttr = script.getAttribute('data-embed');
    const embedContainerAttr = script.getAttribute('data-embed-container') || undefined;
    const autoStartAttr = script.getAttribute('data-auto-start');
    const themeAttr = script.getAttribute('data-theme') as any;
    const sizeAttr = script.getAttribute('data-size') as any;
    const labelAttr = script.getAttribute('data-label') || undefined;
    const formIdAttr = script.getAttribute('data-form-id') || undefined;

    const autoOpen =
      autoOpenAttr === 'true' ||
      autoOpenAttr === '1' ||
      autoOpenAttr === '' /* presence without value means enabled */;

    const autoOpenDelayMs = autoOpenDelayAttr ? parseInt(autoOpenDelayAttr, 10) : undefined;

    const embed =
      embedAttr === 'true' ||
      embedAttr === '1' ||
      embedAttr === '' /* presence without value means enabled */;

    const autoStart =
      autoStartAttr === 'true' ||
      autoStartAttr === '1' ||
      autoStartAttr === '' /* presence without value means enabled */;

    if (siteId) {
      (window as any).askableWSWidget = new AskableWSWidget({
        siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position || undefined,
        language: language || undefined,
        autoOpen: autoOpen || undefined,
        autoOpenDelayMs: Number.isFinite(autoOpenDelayMs as number) ? autoOpenDelayMs : undefined,
        embed: embed || undefined,
        embedContainer: embedContainerAttr,
        autoStart: autoStart || undefined,
        theme: themeAttr || undefined,
        size: sizeAttr || undefined,
        label: labelAttr,
        formId: formIdAttr || undefined,
        // pass script element so embed auto container resolution can work
        scriptElement: script,
      });
    }
  }
}

export default AskableWSWidget;

