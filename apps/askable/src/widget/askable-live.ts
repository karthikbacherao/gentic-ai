/**
 * Askable Voice AI Widget (Live API)
 * A simple, browser-compatible voice AI widget using Gemini Live API
 *
 * Usage:
 * <script src="https://your-domain.com/askable-live.js" data-site-id="your-site-id"></script>
 */

import { GoogleGenAI, Modality } from '@google/genai';
import { logger } from '@/lib/utils/logger';

interface WidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  language?: string;
}

interface WidgetState {
  isConnected: boolean;
  isRecording: boolean;
  isSpeaking: boolean;
  error: string | null;
}

class AskableLiveWidget {
  private config: WidgetConfig;
  private shadowRoot: ShadowRoot;
  private hostElement: HTMLDivElement;
  private state: WidgetState;
  private session: any = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private outputAudioContext: AudioContext | null = null;
  private outputNode: GainNode | null = null;
  private nextStartTime: number = 0;
  private audioSources: Set<AudioBufferSourceNode> = new Set();
  private fingerprint: string | null = null;

  constructor(config: WidgetConfig) {
    this.config = {
      apiBaseUrl: config.apiBaseUrl || window.location.origin,
      position: config.position || 'bottom-right',
      language: config.language || 'en',
      ...config,
    };
    this.state = {
      isConnected: false,
      isRecording: false,
      isSpeaking: false,
      error: null,
    };
    this.init();
  }

  private async init() {
    // Generate browser fingerprint
    this.fingerprint = await this.generateFingerprint();

    // Create host element
    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-live-widget-host';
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
  }

  private injectStyles() {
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

      .askable-status.listening {
        color: #f5576c;
        background: rgba(245, 87, 108, 0.1);
      }

      .askable-status.speaking {
        color: #4facfe;
        background: rgba(79, 172, 254, 0.1);
      }

      .askable-status.connected {
        color: #4facfe;
        background: rgba(79, 172, 254, 0.1);
      }

      .askable-status.error {
        color: #fa709a;
        background: rgba(250, 112, 154, 0.1);
      }
    `;
    this.shadowRoot.appendChild(style);
  }

  private createUI() {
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
  }

  private updateUI() {
    const micButton = this.shadowRoot.querySelector('.askable-mic-button') as HTMLButtonElement;
    const status = this.shadowRoot.querySelector('.askable-status') as HTMLDivElement;

    if (!micButton || !status) return;

    // Update mic button classes
    micButton.className = 'askable-mic-button';
    if (this.state.error) {
      micButton.classList.add('error');
    } else if (this.state.isRecording) {
      micButton.classList.add('recording');
    } else if (this.state.isConnected) {
      micButton.classList.add('connected');
    }

    // Update status text
    if (this.state.error) {
      status.textContent = 'Error';
      status.className = 'askable-status error';
    } else if (this.state.isSpeaking) {
      status.textContent = 'Speaking...';
      status.className = 'askable-status speaking';
    } else if (this.state.isRecording) {
      status.textContent = 'Listening...';
      status.className = 'askable-status listening';
    } else if (this.state.isConnected) {
      status.textContent = 'Ready';
      status.className = 'askable-status connected';
    } else {
      status.textContent = 'Click to start';
      status.className = 'askable-status';
    }
  }

  private async generateFingerprint(): Promise<string> {
    const components: string[] = [];

    // User agent
    components.push(navigator.userAgent);

    // Canvas fingerprint (simple fallback if blocked)
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('Askable Widget', 2, 2);
        const canvasData = canvas.toDataURL();
        components.push(canvasData.substring(0, 100));
      }
    } catch (e) {
      // Canvas blocked, continue without it
    }

    // Screen properties
    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);

    // Timezone
    try {
      components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch (e) {
      components.push(String(new Date().getTimezoneOffset()));
    }

    // Simple hash
    const combined = components.join('|');
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private async fetchTokenAndConfig(): Promise<{ token: string; systemPrompt?: string }> {
    const isLocalhost = window.location.hostname === 'localhost' ||
                        window.location.hostname === '127.0.0.1' ||
                        window.location.hostname === '0.0.0.0' ||
                        window.location.hostname.startsWith('192.168.');

    const response = await fetch(`${this.config.apiBaseUrl}/api/askable/widget-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        siteId: this.config.siteId,
        fingerprint: this.fingerprint,
        bypassQuota: isLocalhost,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to get token' }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data.token) {
      throw new Error('Token not found in response');
    }
    return data;
  }

  private async initAudioInput(): Promise<void> {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx({ sampleRate: 16000 });

      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

      this.processor.onaudioprocess = (e) => {
        if (this.session && this.state.isRecording) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            pcm16[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768));
          }
          
          // Convert to base64
          const bytes = new Uint8Array(pcm16.buffer);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);

          try {
            this.session.sendRealtimeInput({
              media: {
                data: base64,
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          } catch (error) {
            console.error('[AskableLiveWidget] Error sending audio:', error);
          }
        }
      };

      source.connect(this.processor);
      this.processor.connect(this.audioContext.destination);
    } catch (error: any) {
      throw new Error(`Microphone access denied: ${error.message}`);
    }
  }

  private initAudioOutput(): void {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    this.outputAudioContext = new AudioCtx({ sampleRate: 24000 });
    this.outputNode = this.outputAudioContext.createGain();
    this.outputNode.connect(this.outputAudioContext.destination);
    this.nextStartTime = this.outputAudioContext.currentTime;
  }

  private async connect(): Promise<void> {
    try {
      this.state.error = null;
      this.updateUI();

      const { token, systemPrompt } = await this.fetchTokenAndConfig();

      const ai = new GoogleGenAI({ apiKey: token });
      
      await this.initAudioInput();
      this.initAudioOutput();

      // Map language code (simple mapping)
      const languageMap: Record<string, string> = {
        hi: 'hi-IN',
        ta: 'ta-IN',
        mr: 'mr-IN',
        kn: 'kn-IN',
        te: 'te-IN',
        ml: 'ml-IN',
        bn: 'bn-IN',
        de: 'de-DE',
        en: 'en-US',
      };
      const languageCode = languageMap[this.config.language || 'en'] || 'en-US';

      const config: any = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Orus' },
          },
          languageCode: languageCode,
        },
      };

      if (systemPrompt) {
        config.systemInstruction = {
          parts: [{ text: systemPrompt }],
        };
      }

      this.session = await ai.live.connect({
        model: 'gemini-2.0-flash-live-001',
        config,
        callbacks: {
          onopen: () => {
            this.state.isConnected = true;
            this.updateUI();
          },
          onclose: () => {
            this.state.isConnected = false;
            this.state.isRecording = false;
            this.cleanup();
            this.updateUI();
          },
          onerror: (error: any) => {
            this.state.error = error?.message || 'Connection error';
            this.state.isConnected = false;
            this.cleanup();
            this.updateUI();
          },
          onmessage: (message: any) => {
            this.handleMessage(message);
          },
        },
      });

      this.state.isConnected = true;
      this.updateUI();
    } catch (error: any) {
      this.state.error = error.message || 'Failed to connect';
      this.cleanup();
      this.updateUI();
    }
  }

  private handleMessage(message: any): void {
    // Handle audio response (Live API format: message.data is base64)
    if (message.data && this.outputAudioContext && this.outputNode) {
      try {
        // Decode base64 to binary
        const binaryString = atob(message.data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        // Convert to Int16Array (16-bit PCM)
        const intArray = new Int16Array(bytes.buffer);

        // Create audio buffer (24kHz for Live API)
        const audioBuffer = this.outputAudioContext.createBuffer(1, intArray.length, 24000);
        const channelData = audioBuffer.getChannelData(0);

        // Convert 16-bit PCM to float32 (-1.0 to 1.0)
        for (let i = 0; i < intArray.length; i++) {
          channelData[i] = intArray[i] / 32768.0;
        }

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);

        source.addEventListener('ended', () => {
          this.audioSources.delete(source);
          if (this.audioSources.size === 0) {
            this.state.isSpeaking = false;
            this.updateUI();
          }
        });

        this.state.isSpeaking = true;
        this.updateUI();

        source.start(this.nextStartTime);
        this.nextStartTime = this.nextStartTime + audioBuffer.duration;
        this.audioSources.add(source);
      } catch (error) {
        console.error('[AskableLiveWidget] Audio playback error:', error);
      }
    }

    // Handle interruption
    if (message.serverContent?.interrupted) {
      for (const source of this.audioSources.values()) {
        try {
          source.stop();
        } catch (e) {
          // Ignore errors
        }
      }
      this.audioSources.clear();
      this.nextStartTime = 0;
      this.state.isSpeaking = false;
      this.updateUI();
    }
  }

  private async handleMicClick(): Promise<void> {
    if (!this.state.isConnected) {
      await this.connect();
      return;
    }

    if (this.state.isRecording) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  }

  private startRecording(): void {
    if (!this.session || !this.state.isConnected) {
      return;
    }

    this.state.isRecording = true;
    this.updateUI();
  }

  private stopRecording(): void {
    if (!this.session) {
      return;
    }

    this.state.isRecording = false;
    this.updateUI();
    
    try {
      this.session.sendRealtimeInput({ audioStreamEnd: true });
    } catch (error) {
      console.error('[AskableLiveWidget] Error sending audioStreamEnd:', error);
    }
  }

  private cleanup(): void {
    // Stop all audio playback
    for (const source of this.audioSources.values()) {
      try {
        source.stop();
      } catch (e) {
        // Ignore errors
      }
    }
    this.audioSources.clear();

    // Stop audio processing
    if (this.processor) {
      try {
        this.processor.disconnect();
      } catch (e) {
        // Ignore errors
      }
      this.processor = null;
    }

    // Stop media stream
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          // Ignore errors
        }
      });
      this.mediaStream = null;
    }

    // Close audio contexts
    if (this.audioContext) {
      try {
        const closeResult = this.audioContext.close();
        if (closeResult && typeof closeResult.catch === 'function') {
          closeResult.catch(() => {});
        }
      } catch (e) {
        // Ignore errors
      }
      this.audioContext = null;
    }

    if (this.outputAudioContext) {
      try {
        const closeResult = this.outputAudioContext.close();
        if (closeResult && typeof closeResult.catch === 'function') {
          closeResult.catch(() => {});
        }
      } catch (e) {
        // Ignore errors
      }
      this.outputAudioContext = null;
    }

    // Close session
    if (this.session) {
      try {
        const closeResult = this.session.close();
        if (closeResult && typeof closeResult.catch === 'function') {
          closeResult.catch(() => {});
        }
      } catch (e) {
        // Ignore errors
      }
      this.session = null;
    }
  }

  public destroy(): void {
    this.cleanup();
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
  }
}

// Global initialization
if (typeof window !== 'undefined') {
  (window as any).initAskableLiveWidget = (config: WidgetConfig) => {
    // Destroy existing instance if any
    if ((window as any).askableLiveWidget && typeof (window as any).askableLiveWidget.destroy === 'function') {
      (window as any).askableLiveWidget.destroy();
    }
    const instance = new AskableLiveWidget(config);
    (window as any).askableLiveWidget = instance;
    return instance;
  };

  // Auto-initialize from script tag
  const scriptTag = document.querySelector('script[data-site-id]');
  if (scriptTag) {
    const siteId = scriptTag.getAttribute('data-site-id');
    const apiBaseUrl = scriptTag.getAttribute('data-api-base-url');
    const position = scriptTag.getAttribute('data-position');
    const language = scriptTag.getAttribute('data-language');

    if (siteId) {
      (window as any).initAskableLiveWidget({
        siteId: siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position as any || undefined,
        language: language || undefined,
      });
    }
  }
}

