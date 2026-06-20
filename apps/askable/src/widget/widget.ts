/**
 * Askable Voice AI Widget
 * A secure, client-side voice AI widget that connects to Gemini Multimodal Live API
 *
 * @deprecated Legacy embed path — prefer `askable-native.tsx` for new integrations.
 * Model id is sourced from `getNativeAudioLiveModelResource()` (central config in ai.ts).
 *
 * Usage:
 * <script src="https://your-domain.com/widget.js" data-site-id="your-site-id"></script>
 */

import { GoogleGenAI, Modality } from '@google/genai';
import { getNativeAudioLiveModelResource } from '@/lib/config/ai';
import { logger } from '@/lib/utils/logger';

interface WidgetConfig {
  siteId: string;
  apiBaseUrl?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

interface WidgetState {
  isConnected: boolean;
  isRecording: boolean;
  isSpeaking: boolean;
  error: string | null;
}

class AskableWidget {
  private config: WidgetConfig;
  private shadowRoot: ShadowRoot;
  private hostElement: HTMLDivElement;
  private state: WidgetState;
  private session: any = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private outputAudioContext: AudioContext | null = null;
  private outputNode: GainNode | null = null;
  private nextStartTime: number = 0;
  private audioSources: Set<AudioBufferSourceNode> = new Set();
  private fingerprint: string | null = null;

  constructor(config: WidgetConfig) {
    this.config = {
      apiBaseUrl: config.apiBaseUrl || window.location.origin,
      position: config.position || 'bottom-right',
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
  }

  private injectStyles() {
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
        background: white;
        border-radius: 12px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        min-width: 80px;
      }

      .askable-status.error {
        color: #d32f2f;
        background: #ffebee;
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

    // Store references
    (this.shadowRoot as any).micButton = micButton;
    (this.shadowRoot as any).status = status;
  }

  private updateUI() {
    const micButton = (this.shadowRoot as any).micButton;
    const status = (this.shadowRoot as any).status;

    if (!micButton || !status) return;

    // Update button state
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
      status.className = 'askable-status';
    } else if (this.state.isRecording) {
      status.textContent = 'Listening...';
      status.className = 'askable-status';
    } else if (this.state.isConnected) {
      status.textContent = 'Ready';
      status.className = 'askable-status';
    } else {
      status.textContent = 'Click to start';
      status.className = 'askable-status';
    }
  }

  /**
   * Generate browser fingerprint using canvas and user agent
   */
  private async generateFingerprint(): Promise<string> {
    const components: string[] = [];

    // User agent
    components.push(navigator.userAgent);

    // Canvas fingerprint
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('Askable Widget Fingerprint', 2, 2);
        const canvasData = canvas.toDataURL();
        components.push(canvasData.substring(0, 100)); // Use first 100 chars
      }
    } catch (e) {
      // Canvas fingerprinting blocked
    }

    // Screen properties
    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);

    // Timezone
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

    // Hash the components
    const combined = components.join('|');
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Fetch token and system prompt from backend
   */
  private async fetchTokenAndConfig(): Promise<{ token: string; systemPrompt?: string }> {
    console.log('[AskableWidget] Starting token fetch...', {
      apiBaseUrl: this.config.apiBaseUrl,
      siteId: this.config.siteId,
      fingerprint: this.fingerprint.substring(0, 10) + '...',
    });

    try {
      // Auto-detect localhost for quota bypass in development
      const isLocalhost = typeof window !== 'undefined' && (
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '0.0.0.0' ||
        window.location.hostname.startsWith('192.168.') ||
        window.location.hostname.startsWith('10.0.')
      );

      const response = await fetch(`${this.config.apiBaseUrl}/api/askable/widget-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          siteId: this.config.siteId,
          fingerprint: this.fingerprint,
          bypassQuota: isLocalhost, // Auto-bypass quota for localhost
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
        
        // Create a more descriptive error message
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
      console.log('[AskableWidget] Token fetch successful:', {
        hasToken: !!data.token,
        hasSystemPrompt: !!data.systemPrompt,
        tokenLength: data.token?.length || 0,
        expiresIn: data.expiresIn,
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

  /**
   * Initialize audio input (microphone)
   */
  private async initAudioInput(): Promise<void> {
    console.log('[AskableWidget] Initializing audio input...');
    try {
      console.log('[AskableWidget] Requesting microphone access...');
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      console.log('[AskableWidget] Microphone access granted:', {
        tracks: this.mediaStream.getTracks().length,
        trackLabels: this.mediaStream.getTracks().map(t => t.label),
      });

      // Create AudioContext for processing
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });

      console.log('[AskableWidget] Audio context created:', {
        sampleRate: this.audioContext.sampleRate,
        state: this.audioContext.state,
      });

      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      const processor = this.audioContext.createScriptProcessor(4096, 1, 1);

      let audioChunkCount = 0;
      let lastLogTime = Date.now();
      processor.onaudioprocess = (e) => {
        if (this.session && this.state.isRecording) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            pcm16[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768));
          }
          const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)));
          
          try {
            this.session.sendRealtimeInput({
              media: {
                data: base64,
                mimeType: 'audio/pcm;rate=16000',
              },
            });

            audioChunkCount++;
            const now = Date.now();
            if (now - lastLogTime > 2000) { // Log every 2 seconds
              console.log('[AskableWidget] 📤 Sent audio chunks:', audioChunkCount, {
                isRecording: this.state.isRecording,
                hasSession: !!this.session,
              });
              lastLogTime = now;
            }
          } catch (error) {
            console.error('[AskableWidget] ❌ Error sending audio:', error);
          }
        } else if (this.session && this.state.isConnected && !this.state.isRecording) {
          // Log when audio is not being sent but session is ready
          const now = Date.now();
          if (now - lastLogTime > 5000) { // Log every 5 seconds
            console.warn('[AskableWidget] ⚠️ Audio not being sent - recording not started:', {
              hasSession: !!this.session,
              isRecording: this.state.isRecording,
              isConnected: this.state.isConnected,
            });
            lastLogTime = now;
          }
        }
      };

      source.connect(processor);
      processor.connect(this.audioContext.destination);
      console.log('[AskableWidget] Audio input initialized successfully');
    } catch (error: any) {
      console.error('[AskableWidget] Audio input initialization failed:', error);
      throw new Error(`Microphone access denied: ${error.message}`);
    }
  }

  /**
   * Initialize audio output (speaker)
   */
  private initAudioOutput(): void {
    console.log('[AskableWidget] Initializing audio output...');
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 24000,
    });
    this.outputNode = this.outputAudioContext.createGain();
    this.outputNode.connect(this.outputAudioContext.destination);
    this.nextStartTime = this.outputAudioContext.currentTime;
    console.log('[AskableWidget] Audio output initialized:', {
      sampleRate: this.outputAudioContext.sampleRate,
      state: this.outputAudioContext.state,
    });
  }

  /**
   * Connect to Gemini Live API
   */
  private async connect(): Promise<void> {
    console.log('[AskableWidget] Starting connection process...');
    try {
      this.state.error = null;
      this.updateUI();

      // Fetch token and system prompt from backend
      console.log('[AskableWidget] Step 1: Fetching token and config...');
      const { token, systemPrompt } = await this.fetchTokenAndConfig();

      // Initialize Gemini SDK
      console.log('[AskableWidget] Step 2: Initializing Gemini SDK...');
      const ai = new GoogleGenAI({ apiKey: token });
      
      // Initialize audio
      console.log('[AskableWidget] Step 3: Initializing audio...');
      await this.initAudioInput();
      this.initAudioOutput();

      // Build config with system instruction if provided (using native audio format)
      console.log('[AskableWidget] Step 4: Building connection config...');
      const config: any = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Orus' },
          },
        },
        // Use realtimeInputConfig for native audio model
        realtimeInputConfig: {
          automaticActivityDetection: true,
        },
      };

      // Add system instruction if provided (from backend)
      if (systemPrompt) {
        config.systemInstruction = {
          parts: [
            {
              text: systemPrompt,
            },
          ],
        };
        console.log('[AskableWidget] System instruction added to config:', {
          promptLength: systemPrompt.length,
        });
      } else {
        console.log('[AskableWidget] No system prompt provided');
      }

      const nativeAudioModel = getNativeAudioLiveModelResource();
      console.log('[AskableWidget] Step 5: Connecting to Gemini Live Native...', {
        model: nativeAudioModel,
        hasSystemInstruction: !!config.systemInstruction,
      });

      // Connect to Gemini Live Native
      this.session = await ai.live.connect({
        model: nativeAudioModel,
        config,
        callbacks: {
          onopen: () => {
            console.log('[AskableWidget] ✅ WebSocket connection opened');
            this.state.isConnected = true;
            this.updateUI();
          },
          onclose: (event?: any) => {
            console.log('[AskableWidget] ❌ WebSocket connection closed', event);
            this.state.isConnected = false;
            this.state.isRecording = false;
            this.cleanup();
            this.updateUI();
          },
          onerror: (error: any) => {
            console.error('[AskableWidget] ❌ WebSocket error:', error);
            this.state.error = error?.message || 'Connection error';
            this.state.isConnected = false;
            this.cleanup();
            this.updateUI();
          },
          onmessage: (message: any) => {
            console.log('[AskableWidget] 📨 Message received:', {
              hasData: !!message.data,
              hasServerContent: !!message.serverContent,
              serverContentType: message.serverContent?.modelTurn ? 'modelTurn' : message.serverContent?.interrupted ? 'interrupted' : 'other',
            });
            this.handleMessage(message);
          },
        },
      });

      console.log('[AskableWidget] ✅ Session created, waiting for connection...', {
        sessionExists: !!this.session,
      });

      // Wait a bit for the connection to fully establish, then start recording
      // The onopen callback will set isConnected, but we need to ensure session is ready
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Auto-start recording for native audio model (continuous streaming)
      if (this.session && this.state.isConnected) {
        console.log('[AskableWidget] Auto-starting recording after connection...');
        this.startRecording();
      } else {
        console.warn('[AskableWidget] Session or connection not ready for recording:', {
          hasSession: !!this.session,
          isConnected: this.state.isConnected,
        });
      }

      this.state.isConnected = true;
      this.updateUI();
    } catch (error: any) {
      console.error('[AskableWidget] ❌ Connection failed:', error);
      this.state.error = error.message || 'Failed to connect';
      this.cleanup();
      this.updateUI();
    }
  }

  /**
   * Helper to decode base64 to Int16Array (matching useGeminiLiveNative pattern)
   */
  private b64ToUint8(b64: string): Uint8Array {
    const binaryString = atob(b64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  private b64ToInt16(b64: string): Int16Array {
    const bytes = this.b64ToUint8(b64);
    return new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / Int16Array.BYTES_PER_ELEMENT));
  }

  /**
   * Handle incoming messages from Gemini (matching useGeminiLiveNative pattern)
   */
  private handleMessage(message: any): void {
    const parts = message.serverContent?.modelTurn?.parts || [];
    const inlineData = parts[0]?.inlineData;
    const wasInterrupted = !!message.serverContent?.interrupted;

    console.log('[AskableWidget] 📨 Handling message:', {
      hasData: !!message.data,
      hasServerContent: !!message.serverContent,
      hasModelTurn: !!message.serverContent?.modelTurn,
      hasParts: parts.length > 0,
      hasInlineData: !!inlineData?.data,
      interrupted: wasInterrupted,
    });

    // Handle interruption first - stop all playing audio
    if (wasInterrupted && this.audioSources.size > 0) {
      console.log('[AskableWidget] ⚠️ Message interrupted, stopping audio');
      for (const source of this.audioSources.values()) {
        try {
          source.stop();
        } catch (e) {
          // Ignore errors when stopping
        }
        this.audioSources.delete(source);
      }
      this.nextStartTime = this.outputAudioContext ? this.outputAudioContext.currentTime : 0;
      this.state.isSpeaking = false;
      this.updateUI();
    }

    // Handle audio response from native audio model (inlineData format)
    if (inlineData?.data && this.outputAudioContext && this.outputNode) {
      try {
        console.log('[AskableWidget] Processing native audio data from inlineData...');
        
        // Decode 16-bit PCM base64 to Int16Array (matching useGeminiLiveNative)
        const int16 = this.b64ToInt16(inlineData.data);
        
        // Create audio buffer at 24kHz
        const audioBuf = this.outputAudioContext.createBuffer(1, int16.length, 24000);
        const channelData = audioBuf.getChannelData(0);
        
        // Convert Int16 to float32 (-1.0 to 1.0)
        for (let i = 0; i < int16.length; i++) {
          channelData[i] = int16[i] / 32768.0;
        }

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuf;
        source.connect(this.outputNode);
        
        // Schedule playback with proper timing (matching useGeminiLiveNative)
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuf.duration;
        
        this.audioSources.add(source);
        this.state.isSpeaking = true;
        this.updateUI();

        source.addEventListener('ended', () => {
          this.audioSources.delete(source);
          if (this.audioSources.size === 0) {
            this.state.isSpeaking = false;
            this.updateUI();
          }
        });

        console.log('[AskableWidget] ✅ Audio playback started:', {
          bufferLength: audioBuf.length,
          duration: audioBuf.duration,
          nextStartTime: this.nextStartTime,
        });
      } catch (error) {
        console.error('[AskableWidget] ❌ Audio playback error:', error);
      }
    }
    // Fallback: Handle audio from regular live model (message.data format)
    else if (message.data && this.outputAudioContext && this.outputNode) {
      try {
        console.log('[AskableWidget] Processing audio data from message.data (fallback)...');
        const int16 = this.b64ToInt16(message.data);
        const audioBuf = this.outputAudioContext.createBuffer(1, int16.length, 24000);
        const channelData = audioBuf.getChannelData(0);

        for (let i = 0; i < int16.length; i++) {
          channelData[i] = int16[i] / 32768.0;
        }

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuf;
        source.connect(this.outputNode);

        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuf.duration;
        this.audioSources.add(source);
        this.state.isSpeaking = true;
        this.updateUI();

        source.addEventListener('ended', () => {
          this.audioSources.delete(source);
          if (this.audioSources.size === 0) {
            this.state.isSpeaking = false;
            this.updateUI();
          }
        });
      } catch (error) {
        console.error('[AskableWidget] ❌ Audio playback error (fallback):', error);
      }
    }

    // Handle text content if present
    const textParts = parts.filter((p: any) => p?.text).map((p: any) => p.text).join('');
    if (textParts) {
      console.log('[AskableWidget] 📝 Text content received:', textParts.substring(0, 100));
    }
  }

  /**
   * Handle microphone button click
   */
  private async handleMicClick(): Promise<void> {
    console.log('[AskableWidget] 🎤 Mic button clicked:', {
      isConnected: this.state.isConnected,
      isRecording: this.state.isRecording,
    });

    if (!this.state.isConnected) {
      console.log('[AskableWidget] Not connected, initiating connection...');
      await this.connect();
      return;
    }

    if (this.state.isRecording) {
      console.log('[AskableWidget] Stopping recording...');
      this.stopRecording();
    } else {
      console.log('[AskableWidget] Starting recording...');
      this.startRecording();
    }
  }

  /**
   * Start recording audio
   */
  private startRecording(): void {
    console.log('[AskableWidget] 🎙️ Starting recording...', {
      hasSession: !!this.session,
      isConnected: this.state.isConnected,
    });

    if (!this.session || !this.state.isConnected) {
      console.warn('[AskableWidget] Cannot start recording - session or connection missing');
      return;
    }

    this.state.isRecording = true;
    this.updateUI();
    console.log('[AskableWidget] ✅ Recording started - audio will be sent via onaudioprocess');
  }

  /**
   * Stop recording audio
   */
  private stopRecording(): void {
    console.log('[AskableWidget] 🛑 Stopping recording...');

    if (!this.session) {
      console.warn('[AskableWidget] Cannot stop recording - session missing');
      return;
    }

    this.state.isRecording = false;
    this.updateUI();

    // Send audio stream end signal
    try {
      this.session.sendRealtimeInput({ audioStreamEnd: true });
      console.log('[AskableWidget] ✅ Audio stream end signal sent');
    } catch (error) {
      console.error('[AskableWidget] Error sending audio stream end:', error);
    }
  }

  /**
   * Cleanup resources
   */
  private cleanup(): void {
    // Stop all audio playback
    for (const source of this.audioSources.values()) {
      source.stop();
    }
    this.audioSources.clear();

    // Stop media recorder
    if (this.mediaRecorder && this.state.isRecording) {
      this.mediaRecorder.stop();
    }

    // Stop media stream
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    // Close audio contexts
    if (this.audioContext) {
      try {
        const closeResult = this.audioContext.close();
        if (closeResult && typeof closeResult.catch === 'function') {
          closeResult.catch(() => {});
        }
      } catch (error) {
        // Ignore errors during cleanup
      }
      this.audioContext = null;
    }

    if (this.outputAudioContext) {
      try {
        const closeResult = this.outputAudioContext.close();
        if (closeResult && typeof closeResult.catch === 'function') {
          closeResult.catch(() => {});
        }
      } catch (error) {
        // Ignore errors during cleanup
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
      } catch (error) {
        // Ignore errors during cleanup
      }
      this.session = null;
    }
  }

  /**
   * Destroy widget and cleanup
   */
  public destroy(): void {
    this.cleanup();
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
  }
}

// Auto-initialize from script tag
if (typeof window !== 'undefined') {
  (window as any).initAskableWidget = (config: WidgetConfig) => {
    return new AskableWidget(config);
  };

  // Auto-initialize from data attributes
  const scriptTag = document.querySelector('script[data-site-id]');
  if (scriptTag) {
    const siteId = scriptTag.getAttribute('data-site-id');
    const apiBaseUrl = scriptTag.getAttribute('data-api-base-url');
    const position = scriptTag.getAttribute('data-position') as WidgetConfig['position'];

    if (siteId) {
      (window as any).askableWidget = new AskableWidget({
        siteId,
        apiBaseUrl: apiBaseUrl || undefined,
        position: position || undefined,
      });
    }
  }
}

export default AskableWidget;

