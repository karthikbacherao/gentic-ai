/**
 * Askable Voice AI Widget (Native Audio) - React Component
 * Uses useGeminiLiveNative and useGeminiLiveVoice hooks
 */

'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useGeminiLiveNative } from '@/lib/hooks/useGeminiLiveNative';
import { useGeminiLiveVoice } from '@/lib/hooks/useGeminiLiveVoice';
import { ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';

interface AskableWidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;
  apiKey?: string; // Ephemeral token
  systemPrompt?: string; // System prompt from backend
}

interface AskableWidgetProps {
  config: AskableWidgetConfig;
  onDestroy?: () => void;
}

// Language options matching DemoAgent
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

// Internal React component that uses the hooks
function AskableWidgetComponent({ config, onDestroy }: AskableWidgetProps) {
  const [hasGreeted, setHasGreeted] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(config.language || 'en');
  type DisplayState = 'Connecting...' | 'Listening' | 'Speaking' | 'Submitting email address...' | 'Done' | 'Click mic to start';
  const [displayState, setDisplayState] = useState<DisplayState>('Click mic to start');
  
  // Expose state to parent widget for UI updates
  const stateRef = useRef({ isRecording: false, isSpeaking: false, isConnected: false, displayState: 'Click mic to start' as DisplayState });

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
    model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`.startsWith('models/')
      ? `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`.replace('models/models/', 'models/')
      : `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
    language: selectedLanguage,
    apiKey: config.apiKey, // Use ephemeral token
    buildContext: config.systemPrompt ? () => config.systemPrompt : undefined,
    onDisplayStateChange: setDisplayState,
  });

  // Buffer audio chunks for native (matching DemoAgent pattern)
  const nativeBufferRef = useRef<Blob[]>([]);
  const nativeTimerRef = useRef<number | null>(null);

  const flushNative = useCallback(() => {
    if (nativeBufferRef.current.length === 0) return;
    const combined = new Blob(nativeBufferRef.current, { type: 'audio/pcm' });
    nativeBufferRef.current = [];
    nativeSendRealtimeMedia(combined);
  }, [nativeSendRealtimeMedia]);

  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording } = useGeminiLiveVoice({
    onChunk: (blob: Blob) => {
      // Native: accumulate up to ~4 chunks or 100ms window (matching DemoAgent)
      nativeBufferRef.current.push(blob);
      if (nativeBufferRef.current.length >= 4) {
        flushNative();
      } else {
        if (nativeTimerRef.current) window.clearTimeout(nativeTimerRef.current);
        nativeTimerRef.current = window.setTimeout(flushNative, 100);
      }
    },
  });

  // Connect on mount
  useEffect(() => {
    console.log('[AskableWidgetComponent] 🔌 Connecting with language:', selectedLanguage);
    nativeConnect();
    return () => {
      console.log('[AskableWidgetComponent] 🔌 Cleanup: closing connection');
      nativeClose();
    };
  }, [nativeConnect, nativeClose, selectedLanguage]);

  // Handle language change - reconnect with new language
  const handleLanguageChange = useCallback((newLanguage: string) => {
    console.log('[AskableWidgetComponent] 🔄 Language change requested:', {
      from: selectedLanguage,
      to: newLanguage,
      currentStatus: nativeStatus,
    });
    
    if (newLanguage === selectedLanguage) {
      console.log('[AskableWidgetComponent] ⏭️ Language unchanged, skipping');
      return;
    }
    
    console.log('[AskableWidgetComponent] 📝 Updating language state...');
    setSelectedLanguage(newLanguage);
    setHasGreeted(false); // Reset greeting for new language
    
    // Close current session and reconnect with new language
    if (nativeStatus === 'open' || nativeStatus === 'connecting') {
      console.log('[AskableWidgetComponent] 🔌 Closing current session before language change...');
      try {
        nativeClose();
        console.log('[AskableWidgetComponent] ✅ Session close initiated');
        // Small delay before reconnecting to ensure clean disconnect
        setTimeout(() => {
          console.log('[AskableWidgetComponent] 🔄 Reconnecting with new language:', newLanguage);
          nativeConnect();
        }, 200);
      } catch (error) {
        console.error('[AskableWidgetComponent] ❌ Error closing session:', error);
      }
    } else {
      console.log('[AskableWidgetComponent] 🔄 Session not open, connecting directly with new language:', newLanguage);
      // If not connected, just connect with new language
      nativeConnect();
    }
  }, [selectedLanguage, nativeStatus, nativeClose, nativeConnect]);

  // Expose language change handler and current language to parent
  useEffect(() => {
    console.log('[AskableWidgetComponent] 🔗 Exposing language change handler:', {
      currentLanguage: selectedLanguage,
      hasHandler: typeof handleLanguageChange === 'function',
    });
    (window as any).__askableWidgetHandleLanguageChange = handleLanguageChange;
    (window as any).__askableWidgetCurrentLanguage = selectedLanguage;
    return () => {
      console.log('[AskableWidgetComponent] 🧹 Cleaning up language change handler');
      delete (window as any).__askableWidgetHandleLanguageChange;
      delete (window as any).__askableWidgetCurrentLanguage;
    };
  }, [handleLanguageChange, selectedLanguage]);

  // Auto-send audioStreamEnd after 2 seconds of recording (matching DemoAgent)
  useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        nativeSendAudioStreamEnd();
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [isRecording, nativeSendAudioStreamEnd]);

  // Handle mic click (matching DemoAgent pattern)
  const handleMicClick = useCallback(() => {
    if (isRecording) {
      stopVoiceRecording();
      nativeSendAudioStreamEnd();
      setDisplayState('Click mic to start');
    } else {
      setDisplayState('Connecting...');
      // Ensure output audio context is resumed on user gesture and interrupt current playback
      try {
        resumeAudio();
      } catch {}
      try {
        stopAllPlayback();
      } catch {}
      // Small delay to show "Connecting..." before starting recording
      setTimeout(() => {
        startVoiceRecording();
      }, 100);
      if (!hasGreeted) {
        setTimeout(() => {
          try {
            sendInitialPrompt();
          } catch {}
          setHasGreeted(true);
        }, 1000);
      }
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
  ]);

  // Expose handler and state to parent widget
  useEffect(() => {
    stateRef.current = {
      isRecording,
      isSpeaking: nativeIsSpeaking,
      isConnected: nativeStatus === 'open',
      displayState,
    };
    (window as any).__askableWidgetHandleMicClick = handleMicClick;
    (window as any).__askableWidgetState = stateRef.current;
    
    // Notify parent of state changes
    if ((window as any).__askableWidgetUpdateUI) {
      (window as any).__askableWidgetUpdateUI(stateRef.current);
    }
    
    return () => {
      delete (window as any).__askableWidgetHandleMicClick;
      delete (window as any).__askableWidgetState;
    };
  }, [handleMicClick, isRecording, nativeIsSpeaking, nativeStatus, displayState]);

  // Update display state based on agent speaking (matching DemoAgent)
  useEffect(() => {
    // Don't override tool call states
    if (displayState === 'Submitting email address...' || displayState === 'Done') {
      return;
    }
    // When agent starts speaking, transition from "Connecting..." to "Speaking"
    if (nativeIsSpeaking) {
      if (displayState === 'Connecting...' || displayState === 'Listening') {
        setDisplayState('Speaking');
      }
    }
    // When agent stops speaking and we're recording, set to "Listening"
    else if (!nativeIsSpeaking && isRecording && displayState === 'Speaking') {
      setDisplayState('Listening');
    }
    // If we're recording but agent hasn't spoken yet, keep "Connecting..." until they do
    else if (!nativeIsSpeaking && isRecording && displayState === 'Click mic to start') {
      setDisplayState('Connecting...');
    }
  }, [nativeIsSpeaking, isRecording, displayState]);

  return null; // This component doesn't render - it just manages hooks
}

// Vanilla JS wrapper class
class AskableWidget {
  private config: AskableWidgetConfig;
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private fingerprint: string = '';
  private reactRoot: Root | null = null;
  private apiKey: string | null = null;
  private systemPrompt: string | null = null;

  constructor(config: AskableWidgetConfig) {
    console.log('[AskableWidget] 🚀 Widget constructor called:', {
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
    console.log('[AskableWidget] 🔧 Initializing widget...');
    // Generate browser fingerprint
    this.fingerprint = await this.generateFingerprint();
    console.log('[AskableWidget] Fingerprint generated:', this.fingerprint.substring(0, 10) + '...');

    // Fetch token and system prompt from backend with initial language
    try {
      const { token, systemPrompt } = await this.fetchTokenAndConfig(this.config.language);
      this.apiKey = token;
      this.systemPrompt = systemPrompt || null;
      console.log('[AskableWidget] Token and config fetched:', {
        hasToken: !!this.apiKey,
        hasSystemPrompt: !!this.systemPrompt,
        language: this.config.language,
      });
    } catch (error: any) {
      console.error('[AskableWidget] Failed to fetch token:', error);
      this.showError('Failed to initialize');
      return;
    }

    // Create host element
    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-widget-host';
    this.hostElement.style.cssText = `
      position: fixed;
      ${this.config.position?.includes('right') ? 'right: 20px;' : 'left: 20px;'}
      ${this.config.position?.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    `;

    // Create Shadow DOM
    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

    // Inject CSS reset and styles
    this.injectStyles();

    // Create UI
    this.createUI();

    // Append to document
    document.body.appendChild(this.hostElement);
    console.log('[AskableWidget] ✅ Widget initialized and added to DOM');

    // Mount React component
    this.mountReactComponent();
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
    } catch (e) {
      // Ignore canvas errors
    }

    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

    const combined = components.join('|');
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  private async fetchTokenAndConfig(language?: string): Promise<{ token: string; systemPrompt?: string }> {
    const currentLanguage = language || this.config.language || 'en';
    console.log('[AskableWidget] 🔑 Starting token fetch...', {
      apiBaseUrl: this.config.apiBaseUrl,
      siteId: this.config.siteId,
      fingerprint: this.fingerprint.substring(0, 10) + '...',
      language: currentLanguage,
      requestedLanguage: language,
      configLanguage: this.config.language,
    });

    // Auto-detect localhost for quota bypass in development
    const isLocalhost = typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '0.0.0.0' ||
      window.location.hostname.startsWith('192.168.') ||
      window.location.hostname.startsWith('10.0.')
    );

    try {
      const response = await fetch(`${this.config.apiBaseUrl}/api/askable/widget-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          siteId: this.config.siteId,
          fingerprint: this.fingerprint,
          bypassQuota: isLocalhost,
          language: currentLanguage,
        }),
      });

      console.log('[AskableWidget] Token fetch response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to get token' }));
        const errorMessage = errorData.error || `HTTP ${response.status}`;
        const errorDetails = errorData.details || errorData.fullError || '';

        console.error('[AskableWidget] Token fetch failed:', {
          status: response.status,
          error: errorMessage,
          details: errorDetails,
          fullResponse: errorData,
        });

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
      console.log('[AskableWidget] ✅ Token fetch successful:', {
        hasToken: !!data.token,
        hasSystemPrompt: !!data.systemPrompt,
        tokenLength: data.token?.length || 0,
        expiresIn: data.expiresIn,
        language: currentLanguage,
        systemPromptLength: data.systemPrompt?.length || 0,
      });

      if (!data.token) {
        throw new Error('Token not found in response');
      }
      return {
        token: data.token,
        systemPrompt: data.systemPrompt,
      };
    } catch (error: any) {
      console.error('[AskableWidget] Error fetching token:', error);
      throw error;
    }
  }

  private injectStyles() {
    if (!this.shadowRoot) return;

    const style = document.createElement('style');
    style.textContent = `
      /* CSS Reset */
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
    
    // Add language options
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
      
      console.log('[AskableWidget] 🌐 Language selector changed:', {
        from: currentLanguage,
        to: newLanguage,
        hasHandler: !!(window as any).__askableWidgetHandleLanguageChange,
      });
      
      if ((window as any).__askableWidgetHandleLanguageChange) {
        console.log('[AskableWidget] 📞 Calling React component language change handler...');
        (window as any).__askableWidgetHandleLanguageChange(newLanguage);
      } else {
        console.warn('[AskableWidget] ⚠️ Language change handler not available yet');
      }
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

    // Store references
    (this.shadowRoot as any).micButton = micButton;
    (this.shadowRoot as any).status = status;
    (this.shadowRoot as any).container = container;
    (this.shadowRoot as any).languageSelect = languageSelect;
  }

  private mountReactComponent() {
    if (!this.shadowRoot) return;

    // Create a container for React
    const reactContainer = document.createElement('div');
    reactContainer.style.display = 'none'; // Hide React container
    this.shadowRoot.appendChild(reactContainer);

    // Set up UI update callback
    (window as any).__askableWidgetUpdateUI = (state: any) => {
      this.updateUIFromReact(state);
    };

    // Dynamically import React and mount
    import('react').then((React) => {
      import('react-dom/client').then((ReactDOM) => {
        this.reactRoot = ReactDOM.createRoot(reactContainer);
        this.reactRoot.render(
          React.createElement(AskableWidgetComponent, {
            config: {
              ...this.config,
              apiKey: this.apiKey || undefined,
              systemPrompt: this.systemPrompt || undefined,
            },
            onDestroy: () => this.destroy(),
          })
        );
      });
    }).catch((error) => {
      console.error('[AskableWidget] Failed to mount React component:', error);
      this.showError('Failed to initialize');
    });
  }

  private handleMicClick() {
    // Delegate to React component's handler
    if ((window as any).__askableWidgetHandleMicClick) {
      (window as any).__askableWidgetHandleMicClick();
    } else {
      console.warn('[AskableWidget] Mic click handler not ready yet');
    }
  }

  private updateUIFromReact(state?: any) {
    const micButton = (this.shadowRoot as any)?.micButton;
    const status = (this.shadowRoot as any)?.status;
    const languageSelect = (this.shadowRoot as any)?.languageSelect;

    if (!micButton || !status) return;

    // Get state from React component
    const reactState = state || (window as any).__askableWidgetState || {
      isRecording: false,
      isSpeaking: false,
      isConnected: false,
      displayState: 'Click mic to start',
    };

    // Update language selector if language changed
    if (languageSelect) {
      const currentLanguage = (window as any).__askableWidgetCurrentLanguage || this.config.language || 'en';
      if (languageSelect.value !== currentLanguage) {
        languageSelect.value = currentLanguage;
      }
    }

    // Reset classes
    micButton.className = 'askable-mic-button';
    status.className = 'askable-status';

    // Update based on state
    if (reactState.isRecording) {
      micButton.classList.add('recording');
      status.classList.add('recording');
    } else if (reactState.isConnected) {
      micButton.classList.add('connected');
    }

    if (reactState.isSpeaking) {
      status.classList.add('speaking');
    }

    status.textContent = reactState.displayState || 'Click to start';
  }

  private showError(message: string) {
    const status = (this.shadowRoot as any)?.status;
    if (status) {
      status.textContent = message;
      status.classList.add('error');
    }
  }

  public destroy() {
    // Clean up React component
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
    
    // Clean up global references
    delete (window as any).__askableWidgetHandleMicClick;
    delete (window as any).__askableWidgetState;
    delete (window as any).__askableWidgetUpdateUI;
    
    // Remove DOM elements
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
    this.hostElement = null;
    this.shadowRoot = null;
  }
}

// Auto-initialize from script tag
if (typeof window !== 'undefined') {
  (window as any).initAskableWidget = (config: AskableWidgetConfig) => {
    return new AskableWidget(config);
  };

  // Auto-initialize from data attributes
  const script = document.querySelector('script[data-site-id]');
  if (script) {
    const siteId = script.getAttribute('data-site-id');
    const apiBaseUrl = script.getAttribute('data-api-base-url');
    const position = script.getAttribute('data-position') as any;
    const language = script.getAttribute('data-language');

    if (siteId) {
      (window as any).askableWidget = new AskableWidget({
        siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position || undefined,
        language: language || undefined,
      });
    }
  }
}

export default AskableWidget;

