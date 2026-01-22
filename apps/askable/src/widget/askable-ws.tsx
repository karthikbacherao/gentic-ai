'use client';

/**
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
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('AskableWS');

interface AskableWidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;
}

type DisplayState =
  | 'Connecting...'
  | 'Listening'
  | 'Click to start';

interface WidgetState {
  isRecording: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  displayState: DisplayState;
  language: string;
}

/**
 * Audio resampling using AudioWorklet
 * Converts browser audio (44.1kHz/48kHz) to 16kHz PCM
 */
class AudioResampler {
  private audioContext: AudioContext;
  private workletNode: AudioWorkletNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private onChunk: (data: string) => void;
  private stream: MediaStream | null = null;

  constructor(
    audioContext: AudioContext,
    onChunk: (base64Data: string) => void
  ) {
    this.audioContext = audioContext;
    this.onChunk = onChunk;
  }

  async start(stream: MediaStream): Promise<void> {
    this.stream = stream;
    
    try {
      // Load AudioWorklet processor
      await this.audioContext.audioWorklet.addModule(
        URL.createObjectURL(
          new Blob([`
            class ResampleProcessor extends AudioWorkletProcessor {
              constructor() {
                super();
                this.buffer = [];
                this.targetSampleRate = 16000;
                this.sourceSampleRate = sampleRate;
                this.ratio = this.sourceSampleRate / this.targetSampleRate;
                this.counter = 0;
              }

              process(inputs, outputs) {
                const input = inputs[0];
                if (input.length > 0) {
                  const inputChannel = input[0];
                  
                  // Simple downsampling
                  for (let i = 0; i < inputChannel.length; i++) {
                    this.counter += this.ratio;
                    if (this.counter >= 1.0) {
                      const sample = inputChannel[i];
                      // Convert to Int16
                      const int16 = Math.max(-32768, Math.min(32767, Math.floor(sample * 32768)));
                      this.buffer.push(int16);
                      this.counter -= 1.0;
                    }
                  }

                  // Send chunks every ~100ms (1600 samples at 16kHz)
                  if (this.buffer.length >= 1600) {
                    const chunk = new Int16Array(this.buffer.slice(0, 1600));
                    this.buffer = this.buffer.slice(1600);
                    this.port.postMessage({ audio: chunk });
                  }
                }
                return true;
              }
            }
            registerProcessor('resample-processor', ResampleProcessor);
          `], { type: 'application/javascript' })
        )
      );

      this.sourceNode = this.audioContext.createMediaStreamSource(stream);
      this.workletNode = new AudioWorkletNode(
        this.audioContext,
        'resample-processor'
      );

      this.workletNode.port.onmessage = (event) => {
        if (event.data.audio) {
          // Convert Int16Array to Base64 (handle large arrays efficiently)
          const int16Array = event.data.audio;
          const bytes = new Uint8Array(int16Array.buffer);
          // Use chunked encoding to avoid stack overflow
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          this.onChunk(base64);
        }
      };

      this.sourceNode.connect(this.workletNode);
    } catch (error) {
      logger.error('[AudioResampler] Error starting:', error);
      throw error;
    }
  }

  stop(): void {
    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode = null;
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
function AskableWSWidgetComponent(props: {
  language: string;
  wsUrl: string;
  sessionId: string;
  onStateChange?: (state: WidgetState) => void;
  onMicApiReady?: (api: { handleMicClick: () => void }) => void;
  initialConnected?: boolean;
}) {
  const { language, wsUrl, sessionId, onStateChange, onMicApiReady, initialConnected = false } = props;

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
    if (sourcesRef.current.size > 0) {
      for (const src of sourcesRef.current.values()) {
        try {
          src.stop();
        } catch {}
        sourcesRef.current.delete(src);
      }
    }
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

      ws.onopen = () => {
        logger.debug('WebSocket connected');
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

          if (message.type === 'audio' && message.data) {
            playAudioChunk(message.data);
          } else if (message.type === 'interrupted' && message.stopAudio) {
            stopAllPlayback();
          } else if (message.type === 'text') {
            logger.debug('Text response:', message.text);
          } else if (message.type === 'error') {
            logger.error('Error from server:', message.message);
            setDisplayState('Click to start');
          }
        } catch (error) {
          logger.error('Error parsing message:', error);
        }
      };

      ws.onerror = (error) => {
        logger.error('WebSocket error:', error);
        setDisplayState('Click to start');
        setIsConnected(false);
        // Clear the flag on error
        willStartRecordingRef.current = false;
      };

      ws.onclose = () => {
        logger.debug('WebSocket closed');
        setIsConnected(false);
        setIsRecording(false);
        setDisplayState('Click to start');
        // Clear the flag on close
        willStartRecordingRef.current = false;
      };
    } catch (error) {
      logger.error('Connection error:', error);
      setDisplayState('Click to start');
      // Clear the flag on connection error
      willStartRecordingRef.current = false;
    }
  }, [wsUrl, playAudioChunk, stopAllPlayback]);

  // Start recording
  const startRecording = useCallback(async () => {
    if (isRecording) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = ensureOutputContext();
      if (!ctx) {
        throw new Error('AudioContext not available');
      }

      await resumeAudio();

      const resampler = new AudioResampler(ctx, (base64Data) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: 'audio',
            audio: base64Data,
          }));
        }
      });

      await resampler.start(stream);
      resamplerRef.current = resampler;
      setIsRecording(true);
      setDisplayState('Listening');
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
      stopRecording();
      return;
    }

    // Always show "Connecting..." first, then connect and start recording
    setDisplayState('Connecting...');
    
    if (!isConnected || wsRef.current?.readyState !== WebSocket.OPEN) {
      // Mark that we're about to start recording after connection
      willStartRecordingRef.current = true;
      // Connect first, then start recording after connection is established
      await connect();
      // Wait a bit for connection to establish
      await new Promise(resolve => setTimeout(resolve, 300));
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        stopAllPlayback();
        startRecording();
        // Clear the flag after starting recording
        willStartRecordingRef.current = false;
      } else {
        // Connection failed, clear the flag
        willStartRecordingRef.current = false;
      }
    } else {
      // Already connected, just start recording
      stopAllPlayback();
      startRecording();
    }
  }, [isRecording, isConnected, connect, startRecording, stopRecording, stopAllPlayback]);

  // Expose mic API
  useEffect(() => {
    if (onMicApiReady) {
      onMicApiReady({ handleMicClick });
    }
  }, [handleMicClick, onMicApiReady]);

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

  // Store callback in ref to avoid dependency issues
  const onStateChangeRef = useRef(onStateChange);
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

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
      onStateChangeRef.current(state);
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

  // Keep display state as "Listening" when recording, regardless of speaking
  useEffect(() => {
    // Don't change display state when speaking - keep it as "Listening"
    // This simplifies the UI to just two states
  }, [isSpeaking, isRecording, displayState]);

  return null;
}

/**
 * Vanilla JS / Shadow DOM wrapper
 */
class AskableWSWidget {
  private config: AskableWidgetConfig;
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private fingerprint: string = '';
  private reactRoot: Root | null = null;
  private reactContainer: HTMLElement | null = null;
  private wsUrl: string | null = null;
  private sessionId: string | null = null;
  private micApi: { handleMicClick: () => void } | null = null;

  constructor(config: AskableWidgetConfig) {
    this.config = {
      siteId: config.siteId,
      apiBaseUrl: config.apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
      position: config.position || 'bottom-right',
      language: config.language || 'en',
    };
    this.init();
  }

  private async init() {
    this.fingerprint = await this.generateFingerprint();

    // Fetch WebSocket connection info
    try {
      const response = await fetch(`${this.config.apiBaseUrl}/api/voice/proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: this.config.siteId,
          fingerprint: this.fingerprint,
          language: this.config.language || 'en',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to get connection info' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      this.wsUrl = data.wsUrl;
      this.sessionId = data.sessionId;

      logger.debug('Connection info received', {
        hasWsUrl: !!this.wsUrl,
        hasSessionId: !!this.sessionId,
      });
    } catch (error: any) {
      logger.error('Failed to fetch connection info', error);
      this.showError('Failed to initialize');
      return;
    }

    // Create Shadow DOM
    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-ws-widget-host';
    this.hostElement.style.cssText = `
      position: fixed;
      ${this.config.position?.includes('right') ? 'right: 20px;' : 'left: 20px;'}
      ${this.config.position?.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    `;

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });
    this.injectStyles();
    this.createUI();
    this.mountReactComponent();

    document.body.appendChild(this.hostElement);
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
    const style = document.createElement('style');
    style.textContent = `
      :host {
        all: initial; /* Reset any inherited styles */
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
        width: 64px;
        height: 64px;
        border-radius: 50%;
        border: none;
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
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

      .askable-status {
        font-size: 12px;
        color: #666;
        text-align: center;
        padding: 4px 8px;
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.05);
      }

      .askable-status.recording {
        color: #f5576c;
        background: rgba(245, 87, 108, 0.1);
      }

      .askable-status.speaking {
        color: #4facfe;
        background: rgba(79, 172, 254, 0.1);
      }
    `;
    this.shadowRoot.appendChild(style);
  }

  private createUI() {
    if (!this.shadowRoot) return;

    const container = document.createElement('div');
    container.className = 'askable-widget-container';

    const micButton = document.createElement('button');
    micButton.className = 'askable-mic-button';
    micButton.innerHTML = '🎤';
    micButton.setAttribute('aria-label', 'Start voice conversation');
    micButton.addEventListener('click', () => this.handleMicClick());

    const status = document.createElement('div');
    status.className = 'askable-status';
    status.textContent = 'Click to start';

    container.appendChild(micButton);
    container.appendChild(status);
    this.shadowRoot.appendChild(container);

    (this.shadowRoot as any).micButton = micButton;
    (this.shadowRoot as any).status = status;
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
        },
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
    if (this.micApi && this.micApi.handleMicClick) {
      this.micApi.handleMicClick();
    }
  }

  private updateUIFromReact(state?: WidgetState) {
    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      const micButton = (this.shadowRoot as any)?.micButton as HTMLElement | undefined;
      const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;

      if (!micButton || !status) {
        // Retry once if elements not found (might be timing issue)
        setTimeout(() => this.updateUIFromReact(state), 50);
        return;
      }

      const effectiveState: WidgetState =
        state || {
          isRecording: false,
          isSpeaking: false,
          isConnected: false,
          displayState: 'Click to start',
          language: this.config.language || 'en',
        };

      // Clear all classes first
      micButton.className = 'askable-mic-button';
      status.className = 'askable-status';

      // Apply recording state
      if (effectiveState.isRecording) {
        micButton.classList.add('recording');
        status.classList.add('recording');
      }

      // Apply speaking state (if needed)
      if (effectiveState.isSpeaking) {
        status.classList.add('speaking');
      }

      status.textContent = effectiveState.displayState || 'Click to start';
    });
  }

  private showError(message: string) {
    const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;
    if (status) {
      status.textContent = message;
    }
  }

  public destroy() {
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
    this.hostElement = null;
    this.shadowRoot = null;
  }
}

// Auto-initialize from script tag
if (typeof window !== 'undefined') {
  (window as any).initAskableWSWidget = (config: AskableWidgetConfig) => {
    return new AskableWSWidget(config);
  };

  const script = document.querySelector('script[data-site-id][data-widget-type="ws"]');
  if (script) {
    const siteId = script.getAttribute('data-site-id');
    const apiBaseUrl = script.getAttribute('data-api-base-url');
    const position = script.getAttribute('data-position') as any;
    const language = script.getAttribute('data-language');

    if (siteId) {
      (window as any).askableWSWidget = new AskableWSWidget({
        siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position || undefined,
        language: language || undefined,
      });
    }
  }
}

export default AskableWSWidget;

