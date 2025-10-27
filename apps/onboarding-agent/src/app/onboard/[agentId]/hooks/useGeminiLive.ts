"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, Type } from '@google/genai';

type LiveStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export type OnboardingToolCall = {
  name: 'update_panel' | 'advance_step' | 'post_step_data' | 'show_options' | 'show_input' | 'show_confirmation' | 'show_rag_snippet';
  parameters: Record<string, any>;
};

export function useGeminiLive(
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
      console.error('[useGeminiLive] Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      return;
    }

    try {
      setStatus('connecting');
      console.debug('[useGeminiLive] Connecting...', { modelId });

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
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Orus' } } },
          systemInstruction: {
            parts: [{
              text: `You are a state-aware onboarding assistant.
Always use tool calls to update the UI and progress. After each user response:
1) post_step_data { slotName, slotType, input, stepIndex }
2) update_panel { type: "confirmation", title, value }
3) advance_step {}
Respond concisely.`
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
                      type: { type: Type.STRING, enum: ['options', 'text_input', 'confirmation', 'rag_snippet'] },
                      title: { type: Type.STRING },
                      subtitle: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      placeholder: { type: Type.STRING },
                      value: { type: Type.STRING },
                      content: { type: Type.STRING },
                      source: { type: Type.STRING },
                    },
                    required: ['type']
                  }
                },
                {
                  name: 'post_step_data',
                  description: 'Post collected data for current step',
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      slotName: { type: Type.STRING },
                      slotType: { type: Type.STRING },
                      input: { type: Type.STRING },
                      stepIndex: { type: Type.NUMBER },
                    },
                    required: ['slotName', 'input']
                  }
                },
                {
                  name: 'advance_step',
                  description: 'Advance to next step',
                  parameters: { type: Type.OBJECT, properties: { stepIndex: { type: Type.NUMBER } } }
                }
              ]
            }
          ]
        },
        callbacks: {
          onopen: () => {
            console.log('[useGeminiLive] Session opened');
            setStatus('open');
            onConnectionChange?.(true);
          },
          onclose: (e: any) => {
            console.debug('[useGeminiLive] Session closed', e || '');
            setStatus('closed');
            onConnectionChange?.(false);
          },
          onerror: (e: any) => {
            console.error('[useGeminiLive] Session error', e);
            const errorMsg = e?.message || 'Live error';
            setError(errorMsg);
            onError?.(errorMsg);
            setStatus('error');
          },
          onmessage: async (message: any) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.functionCall) {
                  const toolCall: OnboardingToolCall = { name: part.functionCall.name, parameters: part.functionCall.args } as any;
                  console.debug('[useGeminiLive] Tool call', toolCall);
                  onToolCall?.(toolCall);
                  return;
                }
                if (part.text) {
                  console.debug('[useGeminiLive] Text', part.text);
                  setResponseText((prev) => (prev ? prev + "\n" : '') + part.text);
                  onAgentResponse?.(part.text);
                }
              }
            }

            if (message.text) {
              console.debug('[useGeminiLive] Direct text', message.text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + message.text);
              onAgentResponse?.(message.text);
            }

            if (message.data && outputAudioContextRef.current && outputNodeRef.current) {
              setTimeout(() => {
                try {
                  const outputContext = outputAudioContextRef.current!;
                  const outputNode = outputNodeRef.current!;
                  nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputContext.currentTime);
                  const buffer = Buffer.from(message.data, 'base64');
                  const intArray = new Int16Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / Int16Array.BYTES_PER_ELEMENT);
                  const audioBuffer = outputContext.createBuffer(1, intArray.length, 24000);
                  const channelData = audioBuffer.getChannelData(0);
                  for (let i = 0; i < intArray.length; i++) channelData[i] = intArray[i] / 32768.0;
                  const source = outputContext.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(outputNode);
                  source.addEventListener('ended', () => { sourcesRef.current.delete(source); });
                  source.start(nextStartTimeRef.current);
                  nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
                  sourcesRef.current.add(source);
                } catch (e) {
                  console.error('[useGeminiLive] Audio playback error', e);
                }
              }, 0);
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
              for (const source of sourcesRef.current.values()) {
                source.stop();
                sourcesRef.current.delete(source);
              }
              nextStartTimeRef.current = 0;
            }

            if (message.serverContent?.inputTranscription?.text) {
              const text = message.serverContent.inputTranscription.text;
              console.debug('[useGeminiLive] Transcription', text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + `You: ${text}`);
              onUserInput?.(text);
            }
          },
        },
      });
      sessionRef.current = session;
      console.debug('[useGeminiLive] Session ref set');
    } catch (e: any) {
      console.error('[useGeminiLive] Failed to connect', e);
      const errorMsg = e?.message || 'Failed to open live session';
      setError(errorMsg);
      onError?.(errorMsg);
      setStatus('error');
    }
  }, [modelId]);

  const disconnect = useCallback(async () => {
    try {
      console.debug('[useGeminiLive] Disconnecting...');
      await sessionRef.current?.close?.();
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      console.debug('[useGeminiLive] Disconnected');
    }
  }, []);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current) return;
    setResponseText('');
    await sessionRef.current.sendClientContent({ turns: text });
  }, []);

  const sendRealtimeMedia = useCallback(async (blob: Blob) => {
    if (!sessionRef.current) {
      console.warn('[useGeminiLive] No session available, cannot send media');
      return;
    }
    if (status !== 'open') {
      console.warn('[useGeminiLive] Session not open, cannot send media', { status });
      return;
    }
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      // Additional guard: if the underlying socket is closing/closed, abort
      if (sessionRef.current.ws && (sessionRef.current.ws.readyState === 2 || sessionRef.current.ws.readyState === 3)) {
        console.warn('[useGeminiLive] WebSocket not open, skipping media send', { readyState: sessionRef.current.ws.readyState });
        return;
      }
      await sessionRef.current.sendRealtimeInput({
        media: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' }
      });
    } catch (err) {
      console.error('[useGeminiLive] Error sending audio chunk', err);
    }
  }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) return;
    if (status !== 'open') return;
    if (sessionRef.current.ws && (sessionRef.current.ws.readyState === 2 || sessionRef.current.ws.readyState === 3)) return;
    console.debug('[useGeminiLive] Sending audioStreamEnd');
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  useEffect(() => {
    return () => { sessionRef.current?.close?.(); };
  }, []);

  return { status, responseText, error, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd };
}


