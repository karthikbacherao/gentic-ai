'use client';

/**
 * Askable Voice AI Widget (Native Audio) - Shadow DOM variant with
 * cleaner separation between:
 * - DOM / Shadow UI
 * - React + useGemini* hooks
 * - Server-side token & systemPrompt creation per language
 *
 * This file is a refactor of `askable.tsx` into a more modular design
 * that fixes reinitialization issues when changing language by
 * requesting a fresh token from the /api/askable/widget-session
 * endpoint for every language change.
 *
 * NOTE: The existing useGemini* hooks are used as-is; this file only
 * adds orchestration around them and does not change their behavior.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useGeminiLiveNative } from '@/lib/hooks/useGeminiLiveNative';
import { useGeminiLiveVoice } from '@/lib/hooks/useGeminiLiveVoice';
import { getNativeAudioLiveModelResource } from '@/lib/config/ai';
import { NATIVE_AUDIO_WIDGET_GREETING_TEXT } from '@/lib/gemini-live/native-audio-live';
import { logger } from '@/lib/utils/logger';

interface AskableWidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;
}

type DisplayState =
  | 'Connecting...'
  | 'Listening'
  | 'Speaking'
  | 'Handling your request...'
  | 'Submitting email address...'
  | 'Done'
  | 'Click mic to start';

interface WidgetState {
  isRecording: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  displayState: DisplayState;
  language: string;
}

interface AskableNativeWidgetComponentProps {
  language: string;
  apiKey?: string; // Ephemeral token / API key
  systemPrompt?: string; // Optional system prompt from backend
  onStateChange?: (state: WidgetState) => void;
  onMicApiReady?: (api: { handleMicClick: () => void }) => void;
}

/**
 * Internal React component that owns:
 * - useGeminiLiveNative (streaming output)
 * - useGeminiLiveVoice (microphone capture)
 * - high-level conversation state
 *
 * It exposes a simple imperative API (handleMicClick) and state updates
 * to the outer Shadow DOM widget via callbacks, avoiding global window
 * variables in the new implementation.
 */
export function AskableNativeWidgetComponent(props: AskableNativeWidgetComponentProps) {
  const { language, apiKey, systemPrompt, onStateChange, onMicApiReady } = props;

  const [hasGreeted, setHasGreeted] = useState(false);
  const [displayState, setDisplayState] = useState<DisplayState>('Click mic to start');

  const {
    status: nativeStatus,
    error: nativeError,
    connect: nativeConnect,
    close: nativeClose,
    sendRealtimeMedia: nativeSendRealtimeMedia,
    sendAudioStreamEnd: nativeSendAudioStreamEnd,
    resumeAudio,
    sendInitialPrompt,
    stopAllPlayback,
    isSpeaking: nativeIsSpeaking,
  } = useGeminiLiveNative({
    model: getNativeAudioLiveModelResource(),
    language,
    apiKey,
    buildContext: systemPrompt ? () => systemPrompt : undefined,
    initialGreetingText: NATIVE_AUDIO_WIDGET_GREETING_TEXT,
    onDisplayStateChange: setDisplayState,
  });

  // Buffer audio chunks for native (matching existing Askable behavior)
  const nativeBufferRef = useRef<Blob[]>([]);
  const nativeTimerRef = useRef<number | null>(null);

  const flushNative = useCallback(() => {
    if (nativeBufferRef.current.length === 0) return;
    const combined = new Blob(nativeBufferRef.current, { type: 'audio/pcm' });
    const chunkCount = nativeBufferRef.current.length;
    nativeBufferRef.current = [];
    logger.debug('[AskableNativeWidgetComponent] Flushing audio buffer', {
      chunkCount,
      totalSize: combined.size,
      sessionStatus: nativeStatus,
    });
    nativeSendRealtimeMedia(combined);
  }, [nativeSendRealtimeMedia, nativeStatus]);

  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording } = useGeminiLiveVoice({
    onChunk: (blob: Blob) => {
      // Native: accumulate up to ~4 chunks or 100ms window
      nativeBufferRef.current.push(blob);
      logger.debug('[AskableNativeWidgetComponent] Audio chunk received', {
        chunkSize: blob.size,
        bufferLength: nativeBufferRef.current.length,
        sessionStatus: nativeStatus,
      });
      if (nativeBufferRef.current.length >= 4) {
        flushNative();
      } else {
        if (nativeTimerRef.current) window.clearTimeout(nativeTimerRef.current);
        nativeTimerRef.current = window.setTimeout(flushNative, 100);
      }
    },
  });

  // Simple connect-on-mount / close-on-unmount behavior.
  // Language changes are handled at the widget (Shadow DOM) level by remounting
  // this component with a new apiKey + language, so we intentionally avoid
  // any internal language-change reconnect logic here to prevent loops.
  useEffect(() => {
    if (!apiKey) {
      logger.debug('[AskableNativeWidgetComponent] Skipping connect (no apiKey)', { language });
      return;
    }

    logger.debug('[AskableNativeWidgetComponent] Connecting session', {
      language,
      hasApiKey: !!apiKey,
      statusBefore: nativeStatus,
    });

    nativeConnect();

    return () => {
      logger.debug('[AskableNativeWidgetComponent] Cleanup: closing connection', {
        language,
        statusAtCleanup: nativeStatus,
      });
      nativeClose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, language]);

  // Reset greeting when language changes
  useEffect(() => {
    setHasGreeted(false);
  }, [language]);

  // Auto-send audioStreamEnd after 2 seconds of recording
  useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        nativeSendAudioStreamEnd();
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [isRecording, nativeSendAudioStreamEnd]);

  const handleMicClick = useCallback(() => {
    if (isRecording) {
      logger.debug('[AskableNativeWidgetComponent] Stopping recording');
      stopVoiceRecording();
      nativeSendAudioStreamEnd();
      setDisplayState('Click mic to start');
      return;
    }

    logger.debug('[AskableNativeWidgetComponent] Starting recording', {
      sessionStatus: nativeStatus,
      hasGreeted,
      isConnected: nativeStatus === 'open',
    });
    setDisplayState('Connecting...');
    // Ensure output audio context is resumed on user gesture and interrupt current playback
    try {
      resumeAudio();
    } catch {
      // ignore
    }
    try {
      stopAllPlayback();
    } catch {
      // ignore
    }
    // Small delay to show "Connecting..." before starting recording
    setTimeout(() => {
      startVoiceRecording();
    }, 100);
    if (!hasGreeted) {
      setTimeout(() => {
        try {
          logger.debug('[AskableNativeWidgetComponent] Sending initial prompt', {
            sessionStatus: nativeStatus,
          });
          sendInitialPrompt();
        } catch (error) {
          logger.error('[AskableNativeWidgetComponent] Error sending initial prompt', error);
        }
        setHasGreeted(true);
      }, 1000);
    }
  }, [
    isRecording,
    startVoiceRecording,
    stopVoiceRecording,
    nativeSendAudioStreamEnd,
    resumeAudio,
    sendInitialPrompt,
    stopAllPlayback,
    hasGreeted,
    nativeStatus,
  ]);

  // Expose mic API to outer widget
  useEffect(() => {
    if (onMicApiReady) {
      onMicApiReady({ handleMicClick });
    }
  }, [handleMicClick, onMicApiReady]);

  // Notify outer widget of state changes
  useEffect(() => {
    if (!onStateChange) return;
    const state: WidgetState = {
      isRecording,
      isSpeaking: nativeIsSpeaking,
      isConnected: nativeStatus === 'open',
      displayState,
      language,
    };
    onStateChange(state);
  }, [isRecording, nativeIsSpeaking, nativeStatus, displayState, language, onStateChange]);

  // Keep display state in sync with agent speaking state
  useEffect(() => {
    if (displayState === 'Submitting email address...' || displayState === 'Done') {
      return;
    }
    if (nativeIsSpeaking) {
      if (displayState === 'Connecting...' || displayState === 'Listening') {
        setDisplayState('Speaking');
      }
    } else if (!nativeIsSpeaking && isRecording && displayState === 'Speaking') {
      setDisplayState('Listening');
    } else if (!nativeIsSpeaking && isRecording && displayState === 'Click mic to start') {
      setDisplayState('Connecting...');
    }
  }, [nativeIsSpeaking, isRecording, displayState]);

  // No visible React UI; Shadow DOM handles rendering
  return null;
}

/**
 * Vanilla JS / Shadow DOM wrapper that:
 * - Manages fingerprint & token fetching
 * - Owns language selection UI
 * - Hosts a hidden React root that runs the useGemini* hooks
 */
class AskableNativeWidget {
  private config: AskableWidgetConfig;
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private fingerprint: string = '';
  private reactRoot: Root | null = null;
  private reactContainer: HTMLElement | null = null;
  private apiKey: string | null = null;
  private systemPrompt: string | null = null;
  private micApi: { handleMicClick: () => void } | null = null;

  constructor(config: AskableWidgetConfig) {
    logger.debug('[AskableNativeWidget] Constructor', {
      siteId: config.siteId,
      apiBaseUrl: config.apiBaseUrl,
      position: config.position,
      language: config.language,
    });
    this.config = {
      siteId: config.siteId,
      apiBaseUrl: config.apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
      position: config.position || 'bottom-right',
      language: config.language || 'en',
    };
    this.init();
  }

  private async init() {
    logger.debug('[AskableNativeWidget] Initializing widget');
    this.fingerprint = await this.generateFingerprint();
    logger.debug('[AskableNativeWidget] Fingerprint generated', {
      fingerprint: this.fingerprint.substring(0, 10) + '...',
    });

    // Initial token fetch for starting language
    try {
      const { token, systemPrompt } = await this.fetchTokenAndConfig(this.config.language);
      this.apiKey = token;
      this.systemPrompt = systemPrompt || null;
      logger.debug('[AskableNativeWidget] Token + systemPrompt fetched', {
        hasToken: !!this.apiKey,
        hasSystemPrompt: !!this.systemPrompt,
        language: this.config.language,
      });
    } catch (error: any) {
      logger.error('[AskableNativeWidget] Failed to fetch token', error);
      this.showError('Failed to initialize');
      return;
    }

    // Create Shadow DOM host
    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-native-widget-host';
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
    logger.debug('[AskableNativeWidget] Widget initialized and added to DOM');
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
      // ignore canvas errors
    }

    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

    const combined = components.join('|');
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  private async fetchTokenAndConfig(language?: string): Promise<{ token: string; systemPrompt?: string }> {
    const currentLanguage = language || this.config.language || 'en';
    logger.debug('[AskableNativeWidget] Fetching token', {
      apiBaseUrl: this.config.apiBaseUrl,
      siteId: this.config.siteId,
      fingerprint: this.fingerprint.substring(0, 10) + '...',
      language: currentLanguage,
    });

    const isLocalhost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '0.0.0.0' ||
        window.location.hostname.startsWith('192.168.') ||
        window.location.hostname.startsWith('10.0.'));

    const response = await fetch(`${this.config.apiBaseUrl}/api/askable/widget-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteId: this.config.siteId,
        fingerprint: this.fingerprint,
        bypassQuota: isLocalhost,
        language: currentLanguage,
        mode: 'native-audio',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to get token' }));
      const errorMessage = errorData.error || `HTTP ${response.status}`;
      const errorDetails = errorData.details || errorData.fullError || '';
      let fullError = errorMessage;
      if (errorDetails) {
        fullError += `: ${errorDetails}`;
      }
      if (errorData.note) {
        fullError += ` (${errorData.note})`;
      }
      throw new Error(fullError);
    }

    const data = await response.json();
    if (!data.token) {
      throw new Error('Token not found in response');
    }

    return {
      token: data.token,
      systemPrompt: data.systemPrompt,
    };
  }

  private injectStyles() {
    if (!this.shadowRoot) return;
    const style = document.createElement('style');
    style.textContent = `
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
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

      .askable-mic-button:active {
        transform: scale(0.95);
      }

      .askable-mic-button.recording {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        animation: pulse 1.5s ease-in-out infinite;
      }

      .askable-mic-button.connected {
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
      }

      .askable-mic-button.error {
        background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
      }

      @keyframes pulse {
        0%, 100% {
          transform: scale(1);
        }
        50% {
          transform: scale(1.1);
        }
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

      .askable-status.error {
        color: #fa709a;
        background: rgba(250, 112, 154, 0.1);
      }

      .askable-language-selector {
        position: relative;
        margin-bottom: 8px;
      }

      .askable-language-select {
        width: 100%;
        padding: 6px 8px;
        font-size: 11px;
        border: 1px solid rgba(0, 0, 0, 0.1);
        border-radius: 4px;
        background: white;
        color: #333;
        cursor: pointer;
        appearance: none;
        -webkit-appearance: none;
        -moz-appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23333' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 6px center;
        background-size: 12px;
        padding-right: 24px;
      }

      .askable-language-select:hover {
        border-color: rgba(102, 126, 234, 0.5);
      }

      .askable-language-select:focus {
        outline: none;
        border-color: #667eea;
        box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
      }

      .askable-language-select option {
        padding: 4px;
      }
    `;
    this.shadowRoot.appendChild(style);
  }

  private createUI() {
    if (!this.shadowRoot) return;

    const container = document.createElement('div');
    container.className = 'askable-widget-container';

    // Language selector
    const languageSelector = document.createElement('div');
    languageSelector.className = 'askable-language-selector';
    const languageSelect = document.createElement('select');
    languageSelect.className = 'askable-language-select';
    languageSelect.setAttribute('aria-label', 'Select language');

    const languages = [
      { code: 'en', name: 'English' },
      { code: 'hi', name: 'Hindi' },
      { code: 'mr', name: 'Marathi' },
      { code: 'ta', name: 'Tamil' },
      { code: 'te', name: 'Telugu' },
      { code: 'bn', name: 'Bengali' },
      { code: 'kn', name: 'Kannada' },
      { code: 'ml', name: 'Malayalam' },
      { code: 'de', name: 'German' },
      { code: 'th', name: 'Thai' },
    ];

    languages.forEach((lang) => {
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = lang.name;
      if (lang.code === (this.config.language || 'en')) {
        option.selected = true;
      }
      languageSelect.appendChild(option);
    });

    languageSelect.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement;
      const newLanguage = target.value;
      const currentLanguage = this.config.language || 'en';

      console.log('[AskableNativeWidget] 🌐 Language changed', {
        from: currentLanguage,
        to: newLanguage,
      });

      this.handleLanguageChange(newLanguage, target);
    });

    languageSelector.appendChild(languageSelect);

    const micButton = document.createElement('button');
    micButton.className = 'askable-mic-button';
    micButton.innerHTML = '🎤';
    micButton.setAttribute('aria-label', 'Start voice conversation');
    micButton.addEventListener('click', () => this.handleMicClick());

    const status = document.createElement('div');
    status.className = 'askable-status';
    status.textContent = 'Click to start';

    container.appendChild(languageSelector);
    container.appendChild(micButton);
    container.appendChild(status);
    this.shadowRoot.appendChild(container);

    // Store references on shadow root for easy access
    (this.shadowRoot as any).micButton = micButton;
    (this.shadowRoot as any).status = status;
    (this.shadowRoot as any).languageSelect = languageSelect;
  }

  private mountReactComponent() {
    if (!this.shadowRoot) return;

    this.reactContainer = document.createElement('div');
    this.reactContainer.style.display = 'none'; // Hidden container; Shadow DOM owns visible UI
    this.shadowRoot.appendChild(this.reactContainer);

    this.reactRoot = createRoot(this.reactContainer);
    this.renderReact();
  }

  private renderReact() {
    if (!this.reactRoot) return;

    this.reactRoot.render(
      React.createElement(AskableNativeWidgetComponent, {
        // Key forces a full remount when language changes, so the internal
        // hook/session lifecycle starts fresh for each language/token pair.
        key: this.config.language || 'en',
        language: this.config.language || 'en',
        apiKey: this.apiKey || undefined,
        systemPrompt: this.systemPrompt || undefined,
        onStateChange: (state: WidgetState) => this.updateUIFromReact(state),
        onMicApiReady: (api: { handleMicClick: () => void }) => {
          this.micApi = api;
        },
      }),
    );
  }

  private handleMicClick() {
    if (this.micApi && this.micApi.handleMicClick) {
      this.micApi.handleMicClick();
    } else {
      console.warn('[AskableNativeWidget] Mic API not ready yet');
    }
  }

  private async handleLanguageChange(newLanguage: string, selectEl: HTMLSelectElement) {
    if (newLanguage === (this.config.language || 'en')) {
      return;
    }

    const previousLanguage = this.config.language || 'en';
    this.config.language = newLanguage;

    const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;
    if (status) {
      status.textContent = 'Switching language...';
    }

    selectEl.disabled = true;

    try {
      const { token, systemPrompt } = await this.fetchTokenAndConfig(newLanguage);
      this.apiKey = token;
      this.systemPrompt = systemPrompt || null;

      console.log('[AskableNativeWidget] ✅ Language token refreshed', {
        previousLanguage,
        newLanguage,
        hasToken: !!this.apiKey,
      });

      // Re-render React with new language + token props; key prop in the
      // component ensures a full remount so the session is freshly initialized
      // for the new language.
      this.renderReact();
    } catch (error: any) {
      console.error('[AskableNativeWidget] ❌ Failed to switch language', error);
      this.showError('Failed to switch language');
      // Revert select to previous language on error
      this.config.language = previousLanguage;
      selectEl.value = previousLanguage;
    } finally {
      selectEl.disabled = false;
    }
  }

  private updateUIFromReact(state?: WidgetState) {
    const micButton = (this.shadowRoot as any)?.micButton as HTMLElement | undefined;
    const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;
    const languageSelect = (this.shadowRoot as any)?.languageSelect as HTMLSelectElement | undefined;

    if (!micButton || !status) return;

    const effectiveState: WidgetState =
      state || {
        isRecording: false,
        isSpeaking: false,
        isConnected: false,
        displayState: 'Click mic to start',
        language: this.config.language || 'en',
      };

    // Sync language selector with React state
    if (languageSelect && languageSelect.value !== effectiveState.language) {
      languageSelect.value = effectiveState.language;
    }

    micButton.className = 'askable-mic-button';
    status.className = 'askable-status';

    if (effectiveState.isRecording) {
      micButton.classList.add('recording');
      status.classList.add('recording');
    } else if (effectiveState.isConnected) {
      micButton.classList.add('connected');
    }

    if (effectiveState.isSpeaking) {
      status.classList.add('speaking');
    }

    status.textContent = effectiveState.displayState || 'Click mic to start';
  }

  private showError(message: string) {
    const status = (this.shadowRoot as any)?.status as HTMLElement | undefined;
    if (status) {
      status.textContent = message;
      status.classList.add('error');
    }
  }

  public destroy() {
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }

    this.micApi = null;

    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
    this.hostElement = null;
    this.shadowRoot = null;
    this.reactContainer = null;
  }
}

// Auto-initialize from script tag (similar contract to original askable.tsx)
if (typeof window !== 'undefined') {
  (window as any).initAskableNativeWidget = (config: AskableWidgetConfig) => {
    return new AskableNativeWidget(config);
  };

  const script = document.querySelector('script[data-site-id]');
  if (script) {
    const siteId = script.getAttribute('data-site-id');
    const apiBaseUrl = script.getAttribute('data-api-base-url');
    const position = script.getAttribute('data-position') as any;
    const language = script.getAttribute('data-language');

    if (siteId) {
      (window as any).askableNativeWidget = new AskableNativeWidget({
        siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position || undefined,
        language: language || undefined,
      });
    }
  }
}

export default AskableNativeWidget;


