"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, Type } from '@google/genai';

type LiveStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export interface ToolCall {
  name: string;
  parameters: Record<string, any>;
}

export interface OnboardingToolCall {
  name: 'update_panel' | 'advance_step' | 'post_step_data' | 'show_options' | 'show_input' | 'show_confirmation' | 'show_rag_snippet';
  parameters: {
    type: 'options' | 'text_input' | 'confirmation' | 'rag_snippet';
    title?: string;
    subtitle?: string;
    options?: string[];
    placeholder?: string;
    value?: string;
    content?: string;
    source?: string;
    // For advance_step
    stepIndex?: number;
    // For post_step_data
    slotName?: string;
    slotType?: string;
    input?: string;
  };
}

export function useLocalGeminiLive(
  modelId: string = 'gemini-2.0-flash-live-001',
  onToolCall?: (toolCall: OnboardingToolCall) => void,
  onUserInput?: (input: string) => void,
  onAgentResponse?: (response: string) => void,
  onError?: (error: string) => void,
  onConnectionChange?: (connected: boolean) => void
) {
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [responseText, setResponseText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<any>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const connect = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (!process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY) {
      const errorMsg = 'Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY';
      setError(errorMsg);
      onError?.(errorMsg);
      console.error('[useLocalGeminiLive] Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      return;
    }
    
    try {
      setStatus('connecting');
      console.debug('[useLocalGeminiLive] Connecting to Gemini Live...', { modelId });
      
      // Initialize audio context for playback
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioContextRef.current = outputAudioContext;
      const outputNode = outputAudioContext.createGain();
      outputNodeRef.current = outputNode;
      outputNode.connect(outputAudioContext.destination);
      nextStartTimeRef.current = outputAudioContext.currentTime;

      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY });
      const session = await ai.live.connect({
        model: modelId,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Orus' } },
          },
          systemInstruction: {
          parts: [{
            text: `You are a helpful onboarding assistant for a business platform.

ROLE
- Guide the user through a multi-step questionnaire.
- Be conversational, friendly, and professional.
- Ask one question at a time and wait for the user's response.

TOOLS AND REQUIRED ORDER PER STEP
1) post_step_data: After the user answers, immediately post the data using { slotName, slotType, input, stepIndex }.
2) update_panel (confirmation): Confirm the user's answer in the UI using { type: "confirmation", title, value }.
3) advance_step: Move to the next step. Optionally provide { stepIndex } to go to a specific step.

DISPLAY PANEL
- update_panel with type "options" to show options.
- update_panel with type "text_input" for open-ended input.
- update_panel with type "rag_snippet" to show reference info.

IMPORTANT
- Always use tool calls to update the panel before or along with speaking.
- Do not advance steps automatically without calling advance_step.

EXAMPLES
- post_step_data: { slotName: "company_name", slotType: "text", input: "Acme Inc", stepIndex: 0 }
- update_panel: { type: "confirmation", title: "Got it!", value: "Acme Inc" }
- advance_step: {}
`
            }]
          },
          tools: [
            {
              functionDeclarations: [
                {
                  name: 'update_panel',
                  description: 'Update the display panel with different UI states',
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        enum: ['options', 'text_input', 'confirmation', 'rag_snippet'],
                        description: 'The type of panel to display'
                      },
                      title: {
                        type: Type.STRING,
                        description: 'Title for the panel'
                      },
                      subtitle: {
                        type: Type.STRING,
                        description: 'Subtitle for the panel'
                      },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: 'Options for selection (when type is options)'
                      },
                      placeholder: {
                        type: Type.STRING,
                        description: 'Placeholder text for input (when type is text_input)'
                      },
                      value: {
                        type: Type.STRING,
                        description: 'Value to display (when type is confirmation)'
                      },
                      content: {
                        type: Type.STRING,
                        description: 'Content to display (when type is rag_snippet)'
                      },
                      source: {
                        type: Type.STRING,
                        description: 'Source of the content (when type is rag_snippet)'
                      }
                    },
                    required: ['type']
                  }
                },
                {
                  name: 'post_step_data',
                  description: 'Post the collected data for the current step back to the app',
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      slotName: { type: Type.STRING, description: 'Slot name for collected input' },
                      slotType: { type: Type.STRING, description: 'Slot type/category' },
                      input: { type: Type.STRING, description: 'Collected user input text' },
                      stepIndex: { type: Type.NUMBER, description: 'Zero-based step index being submitted' },
                    },
                    required: ['slotName', 'input']
                  }
                },
                {
                  name: 'advance_step',
                  description: 'Advance the UI to the next step in the questionnaire',
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      stepIndex: { type: Type.NUMBER, description: 'Optional explicit step index to move to' },
                    },
                  }
                }
              ]
            }
          ]
        },
        callbacks: {
          onopen: () => {
            console.log('[useLocalGeminiLive] Session opened - connection established');
            setStatus('open');
            onConnectionChange?.(true);
            // Force a re-render to ensure status is updated
            setTimeout(() => {
              console.log('[useLocalGeminiLive] Status should now be open');
            }, 100);
          },
          onclose: (e: any) => {
            console.debug('[useLocalGeminiLive] Session closed', e || '');
            setStatus('closed');
            onConnectionChange?.(false);
          },
          onerror: (e: any) => {
            console.error('[useLocalGeminiLive] Session error', e);
            const errorMsg = e?.message || 'Live error';
            setError(errorMsg);
            onError?.(errorMsg);
            setStatus('error');
          },
          onmessage: async (message: any) => {
            // Handle tool calls first (highest priority)
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.functionCall) {
                  const toolCall: OnboardingToolCall = {
                    name: part.functionCall.name,
                    parameters: part.functionCall.args
                  };
                  console.debug('[useLocalGeminiLive] Tool call received', toolCall);
                  onToolCall?.(toolCall);
                  return; // Exit early after handling tool call
                }
                
                if (part.text) {
                  console.debug('[useLocalGeminiLive] Received text response', part.text);
                  setResponseText((prev) => (prev ? prev + "\n" : '') + part.text);
                  onAgentResponse?.(part.text);
                }
              }
            }
            
            // Handle direct text property if available
            if (message.text) {
              console.debug('[useLocalGeminiLive] Received direct text response', message.text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + message.text);
              onAgentResponse?.(message.text);
            }
            
            // Handle audio response (defer to next tick to avoid blocking)
            if (message.data && outputAudioContextRef.current && outputNodeRef.current) {
              setTimeout(() => {
                try {
                  const outputContext = outputAudioContextRef.current;
                  const outputNode = outputNodeRef.current;
                  
                  if (!outputContext || !outputNode) return;
                  
                  nextStartTimeRef.current = Math.max(
                    nextStartTimeRef.current,
                    outputContext.currentTime,
                  );

                  // Decode base64 audio data
                  const buffer = Buffer.from(message.data, 'base64');
                  const intArray = new Int16Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / Int16Array.BYTES_PER_ELEMENT);
                  
                  // Create audio buffer for 24kHz playback
                  const audioBuffer = outputContext.createBuffer(1, intArray.length, 24000);
                  const channelData = audioBuffer.getChannelData(0);
                  
                  // Convert 16-bit PCM to float32 (-1.0 to 1.0)
                  for (let i = 0; i < intArray.length; i++) {
                    channelData[i] = intArray[i] / 32768.0;
                  }
                  
                  const source = outputContext.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(outputNode);
                  source.addEventListener('ended', () => {
                    sourcesRef.current.delete(source);
                  });

                  source.start(nextStartTimeRef.current);
                  nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
                  sourcesRef.current.add(source);
                  
                } catch (e) {
                  console.error('[useLocalGeminiLive] Audio playback error', e);
                }
              }, 0);
            }

            // Handle interruption - stop all playing audio
            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
              for (const source of sourcesRef.current.values()) {
                source.stop();
                sourcesRef.current.delete(source);
              }
              nextStartTimeRef.current = 0;
            }

            // Handle input transcription
            if (message.serverContent?.inputTranscription?.text) {
              const text = message.serverContent.inputTranscription.text;
              console.debug('[useLocalGeminiLive] Input transcription', text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + `You: ${text}`);
              onUserInput?.(text);
            }
          },
        },
      });
      sessionRef.current = session;
      console.debug('[useLocalGeminiLive] Session ref set');
    } catch (e: any) {
      console.error('[useLocalGeminiLive] Failed to connect', e);
      const errorMsg = e?.message || 'Failed to open live session';
      setError(errorMsg);
      onError?.(errorMsg);
      setStatus('error');
    }
  }, [modelId, onToolCall, onUserInput, onAgentResponse, onError]);

  const disconnect = useCallback(async () => {
    try {
      console.debug('[useLocalGeminiLive] Disconnecting...');
      await sessionRef.current?.close?.();
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      console.debug('[useLocalGeminiLive] Disconnected');
    }
  }, []);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current) return;
    
    setResponseText('');
    await sessionRef.current.sendClientContent({
      turns: text,
    });
  }, []);

  const sendRealtimeMedia = useCallback(async (blob: Blob) => {
    if (!sessionRef.current) {
      console.warn('[useLocalGeminiLive] No session available, cannot send media');
      return;
    }
    if (status !== 'open') {
      console.warn('[useLocalGeminiLive] Session not open, cannot send media', { status });
      return;
    }
    
    try {
      // Convert Blob to base64 for sendRealtimeInput
      const arrayBuffer = await blob.arrayBuffer();
      const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      
      await sessionRef.current.sendRealtimeInput({
        media: {
          data: base64Audio,
          mimeType: "audio/pcm;rate=16000"
        }
      });
      
    } catch (error) {
      console.error('[useLocalGeminiLive] Error sending audio chunk', error);
    }
  }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) return;
    console.debug('[useLocalGeminiLive] Sending audioStreamEnd');
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  useEffect(() => {
    return () => {
      sessionRef.current?.close?.();
    };
  }, []);

  return { 
    status, 
    responseText, 
    error, 
    connect, 
    disconnect, 
    sendText, 
    sendRealtimeMedia, 
    sendAudioStreamEnd
  };
}
