"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';

type LiveStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export function useGeminiLiveText(modelId: string = 'gemini-2.0-flash-live-001', language: string = 'en') {
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [responseText, setResponseText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<any>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const pendingTranscriptRef = useRef<string>('');
  const hasInjectedKnowledgeRef = useRef<boolean>(false);
  const injectTimerRef = useRef<number | null>(null);

  // Function to enhance text with Askable demo context
  const enhanceTextWithAskableContext = useCallback(async (text: string) => {
    if (!text) return text;
    
    const languageInstruction = language === 'en' ? 'Speak in English' : 
                               language === 'hi' ? 'Speak in Hindi' :
                               language === 'mr' ? 'Speak in Marathi' :
                               language === 'ta' ? 'Speak in Tamil' :
                               language === 'te' ? 'Speak in Telugu' :
                               language === 'bn' ? 'Speak in Bengali' :
                               language === 'kn' ? 'Speak in Kannada' :
                               language === 'ml' ? 'Speak in Malayalam' : 'Speak in English';
    
    const askableContext = `You are Askable, an AI-powered customer support and sales assistant. ${languageInstruction}. You help businesses provide instant, intelligent responses to customer inquiries through voice and text interactions.

Key capabilities of Askable:
- Voice-enabled conversations with natural speech recognition
- Intelligent response generation using advanced AI
- Easy integration into websites and applications
- Customizable themes and branding
- Multi-language support
- Real-time conversation handling
- Follow-up question suggestions
- Video content integration

Your role is to:
1. Introduce yourself as Askable when appropriate
2. Explain how Askable can help businesses improve customer experience
3. Demonstrate conversational AI capabilities
4. Answer questions about voice AI, customer support automation, and sales assistance
5. Provide helpful, engaging responses that showcase Askable's potential

User Question: ${text}

Please provide a helpful, engaging response that demonstrates Askable's capabilities while being informative and conversational.`;

    return askableContext;
  }, [language]);

  const connect = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (!process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY) {
      setError('Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      console.error('[useGeminiLiveText] Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      return;
    }
    try {
      setStatus('connecting');
      console.debug('[useGeminiLiveText] Connecting to Gemini Live...', { modelId });
      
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
            voiceConfig: {prebuiltVoiceConfig: {voiceName: 'Orus'}},
          },
        },
        callbacks: {
          onopen: () => {
            console.debug('[useGeminiLiveText] Session opened');
            setStatus('open');
          },
          onclose: (e: any) => {
            console.debug('[useGeminiLiveText] Session closed', e || '');
            setStatus('closed');
          },
          onerror: (e: any) => {
            console.error('[useGeminiLiveText] Session error', e);
            setError(e?.message || 'Live error');
            setStatus('error');
          },
          onmessage: async (message: any) => {
            console.debug('[useGeminiLiveText] Message received', message);
            
            // Handle text response - extract text from modelTurn parts
            if (message.serverContent?.modelTurn?.parts) {
              const textParts = message.serverContent.modelTurn.parts
                .filter((part: any) => part.text)
                .map((part: any) => part.text)
                .join('');
              
              if (textParts) {
                console.debug('[useGeminiLiveText] Received text response', textParts);
                setResponseText((prev) => (prev ? prev + "\n" : '') + textParts);
              }
            }
            
            // Also handle direct text property if available
            if (message.text) {
              console.debug('[useGeminiLiveText] Received direct text response', message.text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + message.text);
            }
        
            // Handle audio response - check for turn.data (base64 audio string)
            if (message.data && outputAudioContextRef.current && outputNodeRef.current) {
              try {
                const outputContext = outputAudioContextRef.current;
                const outputNode = outputNodeRef.current;
                
                nextStartTimeRef.current = Math.max(
                  nextStartTimeRef.current,
                  outputContext.currentTime,
                );

                // Decode base64 audio data - following official documentation format
                const buffer = Buffer.from(message.data, 'base64');
                const intArray = new Int16Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / Int16Array.BYTES_PER_ELEMENT);
                
                // Create audio buffer for 24kHz playback (as per docs: "Audio output always uses a sample rate of 24kHz")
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
                
                console.debug('[useGeminiLiveText] Playing audio response', { 
                  dataLength: message.data.length, 
                  intArrayLength: intArray.length,
                  sampleRate: 24000 
                });
              } catch (e) {
                console.error('[useGeminiLiveText] Audio playback error', e);
              }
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
              console.debug('[useGeminiLiveText] Input transcription', text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + `You: ${text}`);

              // Stash latest transcript and schedule context injection once per turn
              pendingTranscriptRef.current = text;
              if (!hasInjectedKnowledgeRef.current && sessionRef.current) {
                if (injectTimerRef.current) {
                  window.clearTimeout(injectTimerRef.current);
                }
                injectTimerRef.current = window.setTimeout(async () => {
                  try {
                    const enhanced = await enhanceTextWithAskableContext(pendingTranscriptRef.current);
                    if (enhanced && enhanced !== pendingTranscriptRef.current && sessionRef.current) {
                      console.debug('[useGeminiLiveText] Injecting Askable context for voice turn');
                      await sessionRef.current.sendClientContent({ turns: enhanced });
                      hasInjectedKnowledgeRef.current = true;
                    }
                  } catch (e) {
                    console.error('[useGeminiLiveText] Failed injecting Askable context for voice turn', e);
                  }
                }, 300);
              }
            }

            // Handle turn complete
            if (message.serverContent?.turnComplete) {
              console.debug('[useGeminiLiveText] Turn complete');
              // Reset per-turn flags/timers
              hasInjectedKnowledgeRef.current = false;
              pendingTranscriptRef.current = '';
              if (injectTimerRef.current) {
                window.clearTimeout(injectTimerRef.current);
                injectTimerRef.current = null;
              }
            }
          },
        },
      });
      sessionRef.current = session;
      console.debug('[useGeminiLiveText] Session ref set');
    } catch (e: any) {
      console.error('[useGeminiLiveText] Failed to connect', e);
      setError(e?.message || 'Failed to open live session');
      setStatus('error');
    }
  }, [modelId, enhanceTextWithAskableContext, language]);

  const disconnect = useCallback(async () => {
    try {
      console.debug('[useGeminiLiveText] Disconnecting...');
      await sessionRef.current?.close?.();
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      console.debug('[useGeminiLiveText] Disconnected');
    }
  }, []);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current) return;
    
    // Enhance text with Askable context
    const enhancedText = await enhanceTextWithAskableContext(text);
    
    console.debug('[useGeminiLiveText] Sending text', { original: text, enhanced: enhancedText !== text });
    setResponseText('');
    await sessionRef.current.sendClientContent({
      turns: enhancedText,
    });
  }, [enhanceTextWithAskableContext]);

  useEffect(() => {
    return () => {
      sessionRef.current?.close?.();
    };
  }, []);

  const sendRealtimeAudioBase64 = useCallback(async (base64: string, mimeType: string) => {
    if (!sessionRef.current) return;
    console.debug('[useGeminiLiveText] Sending audio base64', { mimeType, size: base64?.length || 0 });
    await sessionRef.current.sendRealtimeInput({ audio: { data: base64, mimeType } });
  }, []);

  const sendRealtimeMedia = useCallback(async (blob: Blob) => {
    if (!sessionRef.current) {
      console.warn('[useGeminiLiveText] No session available, cannot send media');
      return;
    }
    if (status !== 'open') {
      console.warn('[useGeminiLiveText] Session not open, cannot send media', { status });
      return;
    }
    
    console.debug('[useGeminiLiveText] Sending media blob', { type: blob?.type, size: blob?.size, status });
    
    try {
      // Convert Blob to base64 for sendRealtimeInput
      const arrayBuffer = await blob.arrayBuffer();
      const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      
      console.debug('[useGeminiLiveText] Converted to base64', { base64Length: base64Audio.length });
      
      await sessionRef.current.sendRealtimeInput({
        media: {
          data: base64Audio,
          mimeType: "audio/pcm;rate=16000"
        }
      });
      
      console.debug('[useGeminiLiveText] Successfully sent audio chunk');
    } catch (error) {
      console.error('[useGeminiLiveText] Error sending audio chunk', error);
    }
  }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) return;
    console.debug('[useGeminiLiveText] Sending audioStreamEnd');
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  // Function to generate demo follow-up questions
  const getDemoFollowUps = useCallback(async (query: string) => {
    // Return demo follow-up questions for Askable
    return [
      'How does voice AI work?',
      'Can I customize the appearance?',
      'What languages are supported?',
      'How do I integrate Askable?'
    ];
  }, []);

  return { 
    status, 
    responseText, 
    error, 
    connect, 
    disconnect, 
    sendText, 
    sendRealtimeAudioBase64, 
    sendRealtimeMedia, 
    sendAudioStreamEnd,
    getKnowledgeBasedFollowUps: getDemoFollowUps
  };
}
