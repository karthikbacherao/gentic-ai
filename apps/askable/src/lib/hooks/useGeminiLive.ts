"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, StartSensitivity, EndSensitivity, Type } from '@google/genai';
import { ASKABLE_DEMO_MODEL_ID, ASKABLE_AGENT_SYSTEM_PROMPT } from '@/lib/config/ai';
import { useConversationTracker, generateSessionId, getVisitorInfo } from '@/lib/conversation-tracker';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

type LiveStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export interface UseGeminiLiveTextOptions {
  modelId?: string;
  language?: string;
  agentId?: string;
  tenantId?: string;
  sessionId?: string; // Optional: provide custom session ID
  enableConversationTracking?: boolean; // Enable conversation summary tracking (default: true)
}

export function useGeminiLiveText(
  modelId: string = ASKABLE_DEMO_MODEL_ID,
  language: string = 'en',
  agentId?: string,
  tenantId?: string,
  options?: UseGeminiLiveTextOptions
) {
  // Support both old signature (modelId, language) and new signature with options
  const resolvedModelId = modelId || ASKABLE_DEMO_MODEL_ID;
  const resolvedLanguage = language || 'en';
  const resolvedAgentId = agentId || options?.agentId;
  const resolvedTenantId = tenantId || options?.tenantId;
  const enableTracking = options?.enableConversationTracking !== false; // Default to true
  const customSessionId = options?.sessionId;

  // Generate session ID for conversation tracking
  const sessionIdRef = useRef<string>(
    customSessionId || generateSessionId()
  );

  // Initialize conversation tracker
  const conversationTracker = useConversationTracker({
    sessionId: sessionIdRef.current,
    agentId: resolvedAgentId,
    tenantId: resolvedTenantId,
    visitorInfo: getVisitorInfo(),
    autoEndOnDisconnect: true,
  });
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
    
    const askableContext = `
    You are Askable, an AI-powered customer support and sales assistant. 
    You help businesses provide instant, intelligent responses to customer inquiries through voice and text interactions.

    Language Instructions: ${languageInstruction}. 
    - When English is the chosen language, speak in plain English. 
    - When an Indian Language is selected, speak in code-mixed Indian language using English words when appropiate and when necessary but keep the English words to a minimum. Choose words like 'internet' and 'artificial intelligence' for example as code-mixed English words and use others as required.
    - speak in casual language. 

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
6. At the end of the conversation, ask for the user's email address to join the waitlist for early access. 
And, double check the email address by spelling it out before adding it. Use English letters for spelling it out even when an Indian language is selected.
Make sure to end the conversation with the user and letting them know that you'll add the email before invoking the submit user email tool. 

IMPORTANT: When the user provides their email address, you MUST use the postUserData function call tool to submit it to the waitlist. Do NOT generate executable code - use the proper function call tool. Always ask for their email at the end of the conversation.

User Question: ${text}

Please provide a helpful, engaging response that demonstrates Askable's capabilities while being informative and conversational.`;

    // Prepend centralized system prompt for Askable Demo Agent
    return `${ASKABLE_AGENT_SYSTEM_PROMPT}\n\n${askableContext}`;
  }, [resolvedLanguage]);

  // Tool call function to post user data to waitlist
  const postUserData = useCallback(async (email: string) => {
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      
      if (response.ok) {
        reportLeadFormConversion();
        return {
          success: true,
          message: data.message || 'Successfully joined the waitlist!',
          id: data.id
        };
      } else {
        return {
          success: false,
          error: data.error || 'Failed to join waitlist'
        };
      }
    } catch (error) {
      console.error('Error posting user data:', error);
      return {
        success: false,
        error: 'Network error. Please try again.'
      };
    }
  }, []);

  const connect = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (!process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY) {
      setError('Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      console.error('[useGeminiLiveText] Missing NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY');
      return;
    }
    try {
      setStatus('connecting');
      console.debug('[useGeminiLiveText] Connecting to Gemini Live...', { modelId: resolvedModelId });
      
      // Initialize audio context for playback
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioContextRef.current = outputAudioContext;
      const outputNode = outputAudioContext.createGain();
      outputNodeRef.current = outputNode;
      outputNode.connect(outputAudioContext.destination);
      nextStartTimeRef.current = outputAudioContext.currentTime;

      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY });
      // INSERT_YOUR_CODE
      // Convert incoming language code (e.g., 'en', 'ta', 'hi') to ISO format (e.g., 'en-EN', 'ta-TA').
      // Recognize these Indian languages: hindi (hi), tamil (ta), marathi (mr), kannada (kn),
      // telugu (te), malayalam (ml), bengali (bn).
      // Accept a variable `language` containing the code, fallback to 'en-EN'.
      const languageMap: Record<string, string> = {
        hi: 'hi-IN', // Hindi
        ta: 'ta-IN', // Tamil
        mr: 'mr-IN', // Marathi
        kn: 'kn-IN', // Kannada
        te: 'te-IN', // Telugu
        ml: 'ml-IN', // Malayalam
        bn: 'bn-IN', // Bengali
        de: 'de-DE', 
        en: 'en-US'  // English as default/fallback
      };

      let selectedLanguageCode = 'en-US'; // default

      if (typeof resolvedLanguage === 'string' && resolvedLanguage.trim() !== '') {
        const lang = resolvedLanguage.trim().toLowerCase();
        if (languageMap.hasOwnProperty(lang)) {
          selectedLanguageCode = languageMap[lang];
        } else {
          // Fallback for unknown codes: format as 'xx-XX' if possible
          if (/^[a-z]{2}$/.test(lang)) {
            selectedLanguageCode = `${lang}-${lang.toUpperCase()}`;
          } else if (/^[a-z]{2}-[a-z]{2}$/i.test(lang)) {
            const [l, r] = lang.split('-');
            selectedLanguageCode = `${l.toLowerCase()}-${r.toUpperCase()}`;
          } else {
            selectedLanguageCode = 'en-US';
          }
        }
      }

      const session = await ai.live.connect({
        model: resolvedModelId,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Orus' } },
            languageCode: selectedLanguageCode,
          },
          /*
          realtimeInputConfig: {
            automaticActivityDetection: {
              startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
              //prefixPaddingMs: 20,
              silenceDurationMs: 300,
            }
          }, */
          tools: [
            {
              functionDeclarations: [
                {
                  name: 'submit_user_email',
                  description: 'Submit user email to the waitlist for early access to Askable',
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      email: {
                        type: Type.STRING,
                        description: 'User email address to add to waitlist'
                      }
                    },
                    required: ['email']
                  }
                }
              ]
            }
          ]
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
            //console.debug('[useGeminiLiveText] Message received');
            
            // Handle tool calls
            if (message.serverContent?.modelTurn?.parts) {

              const executableCodeParts = message.serverContent.modelTurn.parts
                .filter((part: any) => part.executableCode);
              
              for (const codePart of executableCodeParts) {
                const executableCode = codePart.executableCode;
                console.log('[useGeminiLiveText] Executable code received', executableCode);
                
                if (executableCode.language === 'PYTHON' && executableCode.code) {
                  const code = executableCode.code;
                  
                  // Check if it's a submit_user_email call - handle various formats
                  const emailMatch = code.match(/submit_user_email\(email=["']([^"']+)["']\)/) || 
                                    code.match(/submit_user_email\(email=([^)]+)\)/) ||
                                    code.match(/submit_user_email\(["']([^"']+)["']\)/) ||
                                    code.match(/submit_user_email\(([^)]+)\)/);
                  
                  if (emailMatch) {
                    const email = emailMatch[1].replace(/["']/g, '').trim(); // Remove quotes and trim
                    console.log('[useGeminiLiveText] Extracted email from code:', email);
                    
                    // Validate email format
                    if (email.includes('@') && email.includes('.')) {
                      try {
                        const result = await postUserData(email);
                        console.log('[useGeminiLiveText] Email submission result', result);
                        
                        // Send tool response back to the model
                        await sessionRef.current.sendToolResponse({
                          functionResponses: [{
                            id: 'submit_user_email_response',
                            name: 'submit_user_email',
                            response: result
                          }]
                        });
                        
                        // Add confirmation message to response text for display
                        const confirmationMessage = result.success 
                          ? `Perfect! I've successfully added ${email} to our waitlist. ${result.message} You'll be among the first to know when Askable is ready!`
                          : `I encountered an issue adding your email to the waitlist: ${result.error}. Please try again or contact support.`;
                        
                        setResponseText((prev) => (prev ? prev + "\n" : '') + confirmationMessage);
                      } catch (error) {
                        console.error('[useGeminiLiveText] Email submission error', error);
                        
                        // Send error tool response back to the model
                        await sessionRef.current.sendToolResponse({
                          functionResponses: [{
                            id: 'submit_user_email_error',
                            name: 'submit_user_email',
                            response: {
                              success: false,
                              error: 'Failed to process email submission due to a technical error'
                            }
                          }]
                        });
                        
                        const errorMessage = `I'm sorry, I encountered a technical issue while adding your email to the waitlist. Please try again in a moment.`;
                        setResponseText((prev) => (prev ? prev + "\n" : '') + errorMessage);
                      }
                    } else {
                      console.log('[useGeminiLiveText] Invalid email format:', email);
                      
                      // Send invalid email tool response back to the model
                      await sessionRef.current.sendToolResponse({
                        functionResponses: [{
                          id: 'submit_user_email_invalid',
                          name: 'submit_user_email',
                          response: {
                            success: false,
                            error: 'Invalid email format provided'
                          }
                        }]
                      });
                      
                      const errorMessage = `I need a valid email address to add you to our waitlist. Please provide your email address.`;
                      setResponseText((prev) => (prev ? prev + "\n" : '') + errorMessage);
                    }
                  }
                }
              }

              const toolCallParts = message.serverContent.modelTurn.parts
                .filter((part: any) => part.functionCall);
             
              for (const toolCallPart of toolCallParts) {
                const functionCall = toolCallPart.functionCall;
                const callId = functionCall?.id || 'submit_user_email';
                console.debug('[useGeminiLiveText] Tool call received', functionCall);
                
                if (functionCall.name === 'submit_user_email') {
                  const email = functionCall.args?.email;
                  if (email) {
                    try {
                      const result = await postUserData(email);
                      console.debug('[useGeminiLiveText] Tool call result', result);
                      
                      // Send tool response back to the model with correlation id
                      await sessionRef.current.sendToolResponse({
                        functionResponses: [{
                          id: callId,
                          name: 'submit_user_email',
                          response: result
                        }]
                      });
                      
                      // Add confirmation message to response text for display
                      const confirmationMessage = result.success 
                        ? `Perfect! I've successfully added ${email} to our waitlist. ${result.message} You'll be among the first to know when Askable is ready!`
                        : `I encountered an issue adding your email to the waitlist: ${result.error}. Please try again or contact support.`;
                      
                      setResponseText((prev) => (prev ? prev + "\n" : '') + confirmationMessage);
                    } catch (error) {
                      console.error('[useGeminiLiveText] Tool call error', error);
                      
                      // Send error tool response back to the model with correlation id
                      await sessionRef.current.sendToolResponse({
                        functionResponses: [{
                          id: callId,
                          name: 'submit_user_email',
                          response: {
                            success: false,
                            error: 'Failed to process email submission due to a technical error'
                          }
                        }]
                      });
                      
                      // Add error message to response text for display
                      const errorMessage = `I'm sorry, I encountered a technical issue while adding your email to the waitlist. Please try again in a moment.`;
                      setResponseText((prev) => (prev ? prev + "\n" : '') + errorMessage);
                    }
                  } else {
                    // Handle case where email is not provided (use correlation id)
                    await sessionRef.current.sendToolResponse({
                      functionResponses: [{
                        id: callId,
                        name: 'submit_user_email',
                        response: {
                          success: false,
                          error: 'No email address provided'
                        }
                      }]
                    });
                    
                    const errorMessage = `I need a valid email address to add you to our waitlist. Please provide your email address.`;
                    setResponseText((prev) => (prev ? prev + "\n" : '') + errorMessage);
                  }
                }
              }
            }
            
            // Handle text response - extract text from modelTurn parts
            if (message.serverContent?.modelTurn?.parts) {
              const textParts = message.serverContent.modelTurn.parts
                .filter((part: any) => part.text)
                .map((part: any) => part.text)
                .join('');
              
              if (textParts) {
                console.debug('[useGeminiLiveText] Received text response', textParts);
                setResponseText((prev) => (prev ? prev + "\n" : '') + textParts);
                
                // Track agent response for conversation summary
                if (enableTracking) {
                  conversationTracker.trackAgentResponse(textParts);
                }
              }
            }
            
            // Also handle direct text property if available
            if (message.text) {
              console.debug('[useGeminiLiveText] Received direct text response', message.text);
              setResponseText((prev) => (prev ? prev + "\n" : '') + message.text);
              
              // Track agent response for conversation summary
              if (enableTracking) {
                conversationTracker.trackAgentResponse(message.text);
              }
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
                
                /*console.debug('[useGeminiLiveText] Playing audio response', { 
                  dataLength: message.data.length, 
                  intArrayLength: intArray.length,
                  sampleRate: 24000 
                });*/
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

              // Track user input for conversation summary
              if (enableTracking) {
                conversationTracker.trackUserInput(text);
              }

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
                      //await sessionRef.current.sendClientContent({ turns: enhanced });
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
  }, [resolvedModelId, enhanceTextWithAskableContext, resolvedLanguage, postUserData]);

  const disconnect = useCallback(async () => {
    try {
      console.debug('[useGeminiLiveText] Disconnecting...');
      await sessionRef.current?.close?.();
      
      // End conversation and generate summary
      if (enableTracking) {
        await conversationTracker.endConversation();
      }
    } finally {
      sessionRef.current = null;
      setStatus('closed');
      console.debug('[useGeminiLiveText] Disconnected');
    }
  }, [enableTracking, conversationTracker]);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current) return;
    
    // Track user input for conversation summary
    if (enableTracking) {
      conversationTracker.trackUserInput(text);
    }
    
    // Enhance text with Askable context
    const enhancedText = await enhanceTextWithAskableContext(text);
    
    //console.debug('[useGeminiLiveText] Sending text', { original: text, enhanced: enhancedText !== text });
    setResponseText('');
    await sessionRef.current.sendClientContent({
      turns: enhancedText,
    });
  }, [enhanceTextWithAskableContext, enableTracking, conversationTracker]);

  useEffect(() => {
    return () => {
      sessionRef.current?.close?.();
      // End conversation on unmount only if we have messages
      // Skip during React StrictMode double-invoke (component hasn't actually mounted yet)
      if (enableTracking && conversationTracker.getTranscript().length > 0) {
        conversationTracker.endConversation().catch((error) => {
          console.error('[useGeminiLiveText] Error ending conversation on unmount', error);
        });
      }
    };
  }, [enableTracking, conversationTracker]);

  const sendRealtimeAudioBase64 = useCallback(async (base64: string, mimeType: string) => {
    if (!sessionRef.current) return;
    //console.debug('[useGeminiLiveText] Sending audio base64', { mimeType, size: base64?.length || 0 });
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
    
    //console.debug('[useGeminiLiveText] Sending media blob', { type: blob?.type, size: blob?.size, status });
    
    try {
      //Convert Blob to base64 for sendRealtimeInput
      const arrayBuffer = await blob.arrayBuffer();
      const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      
      //console.debug('[useGeminiLiveText] Converted to base64', { base64Length: base64Audio.length });
      
      await sessionRef.current.sendRealtimeInput({
        media: {
          data: base64Audio,
          mimeType: "audio/pcm;rate=16000"
        }
      });
      
      //console.debug('[useGeminiLiveText] Successfully sent audio chunk');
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
