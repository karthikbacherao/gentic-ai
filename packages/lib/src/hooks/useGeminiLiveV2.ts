"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { knowledgeServiceV2, type KnowledgeBaseV2, type KnowledgeSearchResultV2 } from '../services/knowledgeServiceV2';
import { dbOperation } from '../services/dbOperations';

type LiveStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export function useGeminiLiveTextV2(modelId: string = 'gemini-2.0-flash-live-001', agentId?: string, tenantIdOverride?: string) {
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [responseText, setResponseText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBaseV2 | null>(null);
  const sessionRef = useRef<any>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const pendingTranscriptRef = useRef<string>('');
  const hasInjectedKnowledgeRef = useRef<boolean>(false);
  const injectTimerRef = useRef<number | null>(null);

  // Function to fetch agent and get tenantId
  const fetchAgentTenantId = useCallback(async (id: string): Promise<string | null> => {
    try {
      const agent = await dbOperation('read', 'askb-agents', { where: { id } });
      if (agent && agent.tenantId) {
        return agent.tenantId;
      }
      return null;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[useGeminiLiveTextV2] Failed to fetch agent:', error);
      return null;
    }
  }, []);

  // Set tenantId from override or agentId
  useEffect(() => {
    if (tenantIdOverride) {
      knowledgeServiceV2.setTenantId(tenantIdOverride);
      // eslint-disable-next-line no-console
      console.debug('[useGeminiLiveTextV2] TenantId set from override:', { tenantIdOverride });
      return;
    }
    if (agentId) {
      fetchAgentTenantId(agentId).then((tenantId) => {
        if (tenantId) {
          knowledgeServiceV2.setTenantId(tenantId);
          // eslint-disable-next-line no-console
          console.debug('[useGeminiLiveTextV2] TenantId set from agent:', { agentId, tenantId });
        } else {
          // eslint-disable-next-line no-console
          console.warn('[useGeminiLiveTextV2] Could not find tenantId for agent:', agentId);
        }
      });
    }
  }, [agentId, tenantIdOverride, fetchAgentTenantId]);

  // Load knowledge base on mount and when agentId changes
  useEffect(() => {
    const loadKnowledge = async () => {
      try {
        // If we have an agentId, wait a bit for the tenantId to be set
        if (agentId) {
          // Small delay to ensure tenantId is set from the previous effect
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        const kb = await knowledgeServiceV2.loadKnowledgeBase();
        setKnowledgeBase(kb);
        // eslint-disable-next-line no-console
        console.debug('[useGeminiLiveTextV2] Knowledge base loaded', { 
          totalDocuments: kb.totalDocuments, 
          agentId, 
          tenantId: knowledgeServiceV2.getTenantId() 
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('[useGeminiLiveTextV2] Failed to load knowledge base', error);
      }
    };
    
    loadKnowledge();
  }, [agentId, tenantIdOverride]);

  // Function to enhance text with knowledge context
  const enhanceTextWithKnowledge = useCallback(async (text: string) => {
    if (!text) return text;
    
    try {
      const searchResult = await knowledgeServiceV2.searchKnowledge(text, 'gemini-live');
      
      if (searchResult.results.length === 0) {
        return text;
      }
      
      // Log token usage
      if (searchResult.tokenLimitExceeded) {
        console.warn('[useGeminiLiveTextV2] Token limit exceeded:', {
          totalTokens: searchResult.totalTokenCount,
          limit: searchResult.tokenLimit,
          modelType: searchResult.modelType
        });
      } else {
        console.log('[useGeminiLiveTextV2] Token usage:', {
          totalTokens: searchResult.totalTokenCount,
          limit: searchResult.tokenLimit,
          utilization: Math.round((searchResult.totalTokenCount / searchResult.tokenLimit) * 100) + '%'
        });
      }
      
      return `You are an AI coach with access to a comprehensive knowledge base. Respond as an expert coach would by understanding the user's query and responding knowledgeably using the provided context. Provide relevant insights and information from the knowledge base to keep the user engaged and informed.

${searchResult.context}

User Question: ${text}

Please provide a helpful, detailed response. If the question relates to topics covered in the knowledge base, reference specific sources, insights, or examples from the relevant content. Be factual and cite specific sources when appropriate.`;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[useGeminiLiveTextV2] Error enhancing text with knowledge', error);
      return text;
    }
  }, []);

  const connect = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (!process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY) {
      setError('Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      // eslint-disable-next-line no-console
      console.error('[useGeminiLiveTextV2] Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      return;
    }
    try {
      setStatus('connecting');
      // eslint-disable-next-line no-console
      console.debug('[useGeminiLiveTextV2] Connecting to Gemini Live...', { modelId });
      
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
            // languageCode: 'en-GB'
          },
        },
        callbacks: {
          onopen: () => {
            // eslint-disable-next-line no-console
            console.debug('[useGeminiLiveTextV2] Session opened');
            setStatus('open');
          },
          onclose: (e: any) => {
            // eslint-disable-next-line no-console
            console.debug('[useGeminiLiveTextV2] Session closed', e || '');
            setStatus('closed');
          },
          onerror: (e: any) => {
            // eslint-disable-next-line no-console
            console.error('[useGeminiLiveTextV2] Session error', e);
            setError(e?.message || 'Live error');
            setStatus('error');
          },
          onmessage: async (message: any) => {
            // eslint-disable-next-line no-console
            //console.debug('[useGeminiLiveTextV2] Message received', message);
            
                // Handle text response - extract text from modelTurn parts
                if (message.serverContent?.modelTurn?.parts) {
                  const textParts = message.serverContent.modelTurn.parts
                    .filter((part: any) => part.text)
                    .map((part: any) => part.text)
                    .join('');
                  
                  if (textParts) {
                    // eslint-disable-next-line no-console
                    console.debug('[useGeminiLiveTextV2] Received text response', textParts);
                    setResponseText((prev) => (prev ? prev + "\n" : '') + textParts);
                  }
                }
                
                // Also handle direct text property if available
                if (message.text) {
                  // eslint-disable-next-line no-console
                  console.debug('[useGeminiLiveTextV2] Received direct text response', message.text);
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
                    
                    // eslint-disable-next-line no-console
                    /*
                    console.debug('[useGeminiLiveTextV2] Playing audio response', { 
                      dataLength: message.data.length, 
                      intArrayLength: intArray.length,
                      sampleRate: 24000 
                    });
                    */
                  } catch (e) {
                    // eslint-disable-next-line no-console
                    console.error('[useGeminiLiveTextV2] Audio playback error', e);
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
              // eslint-disable-next-line no-console
              console.debug('[useGeminiLiveTextV2] Input transcription', text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + `You: ${text}`);

              // Stash latest transcript and schedule knowledge injection once per turn
              pendingTranscriptRef.current = text;
              if (!hasInjectedKnowledgeRef.current && sessionRef.current) {
                if (injectTimerRef.current) {
                  window.clearTimeout(injectTimerRef.current);
                }
                injectTimerRef.current = window.setTimeout(async () => {
                  try {
                    const enhanced = await enhanceTextWithKnowledge(pendingTranscriptRef.current);
                    if (enhanced && enhanced !== pendingTranscriptRef.current && sessionRef.current) {
                      // eslint-disable-next-line no-console
                      console.debug('[useGeminiLiveTextV2] Injecting knowledge context for voice turn');
                      await sessionRef.current.sendClientContent({ turns: enhanced });
                      hasInjectedKnowledgeRef.current = true;
                    }
                  } catch (e) {
                    // eslint-disable-next-line no-console
                    console.error('[useGeminiLiveTextV2] Failed injecting knowledge context for voice turn', e);
                  }
                }, 300);
              }
            }

            // Handle turn complete
            if (message.serverContent?.turnComplete) {
              // eslint-disable-next-line no-console
              console.debug('[useGeminiLiveTextV2] Turn complete');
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
      // eslint-disable-next-line no-console
      console.debug('[useGeminiLiveTextV2] Session ref set');
    } catch (e: any) {
      // eslint-disable-next-line no-console
      console.error('[useGeminiLiveTextV2] Failed to connect', e);
      setError(e?.message || 'Failed to open live session');
      setStatus('error');
    }
  }, [modelId]);

  const disconnect = useCallback(async () => {
    try {
      // eslint-disable-next-line no-console
      console.debug('[useGeminiLiveTextV2] Disconnecting...');
      await sessionRef.current?.close?.();
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      // eslint-disable-next-line no-console
      console.debug('[useGeminiLiveTextV2] Disconnected');
    }
  }, []);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current) return;
    
    // Enhance text with knowledge context
    const enhancedText = await enhanceTextWithKnowledge(text);
    
    // eslint-disable-next-line no-console
    console.debug('[useGeminiLiveTextV2] Sending text', { original: text, enhanced: enhancedText !== text });
    setResponseText('');
    await sessionRef.current.sendClientContent({
      turns: enhancedText,
    });
  }, [enhanceTextWithKnowledge]);

  useEffect(() => {
    return () => {
      sessionRef.current?.close?.();
    };
  }, []);

  const sendRealtimeAudioBase64 = useCallback(async (base64: string, mimeType: string) => {
    if (!sessionRef.current) return;
    // eslint-disable-next-line no-console
    console.debug('[useGeminiLiveTextV2] Sending audio base64', { mimeType, size: base64?.length || 0 });
    await sessionRef.current.sendRealtimeInput({ audio: { data: base64, mimeType } });
  }, []);

      const sendRealtimeMedia = useCallback(async (blob: Blob) => {
        if (!sessionRef.current) {
          // eslint-disable-next-line no-console
          console.warn('[useGeminiLiveTextV2] No session available, cannot send media');
          return;
        }
        if (status !== 'open') {
          // eslint-disable-next-line no-console
          console.warn('[useGeminiLiveTextV2] Session not open, cannot send media', { status });
          return;
        }
        
        // eslint-disable-next-line no-console
        console.debug('[useGeminiLiveTextV2] Sending media blob', { type: blob?.type, size: blob?.size, status });
        
        try {
          // Convert Blob to base64 for sendRealtimeInput
          const arrayBuffer = await blob.arrayBuffer();
          const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
          
          // eslint-disable-next-line no-console
          console.debug('[useGeminiLiveTextV2] Converted to base64', { base64Length: base64Audio.length });
          
          await sessionRef.current.sendRealtimeInput({
            media: {
              data: base64Audio,
              mimeType: "audio/pcm;rate=16000"
            }
          });
          
          // eslint-disable-next-line no-console
          console.debug('[useGeminiLiveTextV2] Successfully sent audio chunk');
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error('[useGeminiLiveTextV2] Error sending audio chunk', error);
        }
      }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) return;
    // eslint-disable-next-line no-console
    console.debug('[useGeminiLiveTextV2] Sending audioStreamEnd');
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  // Function to generate knowledge-based follow-up questions
  const getKnowledgeBasedFollowUps = useCallback(async (query: string) => {
    try {
      const searchResult = await knowledgeServiceV2.searchKnowledge(query, 'gemini-live');
      return knowledgeServiceV2.generateFollowUpQuestions(query, searchResult.results);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[useGeminiLiveTextV2] Error generating follow-ups', error);
      return [];
    }
  }, []);

  return { 
    status, 
    responseText, 
    error, 
    knowledgeBase,
    connect, 
    disconnect, 
    sendText, 
    sendRealtimeAudioBase64, 
    sendRealtimeMedia, 
    sendAudioStreamEnd,
    getKnowledgeBasedFollowUps
  };
}
