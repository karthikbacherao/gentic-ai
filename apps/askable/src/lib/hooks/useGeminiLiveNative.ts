/* tslint:disable */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
"use client";
import { useCallback, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Session, Type, StartSensitivity, EndSensitivity } from '@google/genai';
import { ASKABLE_AGENT_SYSTEM_PROMPT } from '@/lib/config/ai';
import { logger } from '@/lib/utils/logger';

type LiveNativeStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export type UseGeminiLiveNativeOptions = {
  model?: string;
  languageCode?: string;
  voiceName?: string;
  language?: string; // e.g., 'en', 'hi', 'ta' etc. (maps to BCP-47 like useGeminiLive)
  onDisplayStateChange?: (state: 'Connecting...' | 'Listening' | 'Speaking' | 'Submitting email address...' | 'Done' | 'Click mic to start') => void;
  buildContext?: (languageShort?: string) => string; // Optional custom context builder
  apiKey?: string; // Optional API key override (for ephemeral tokens). Falls back to NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY
};

export function useGeminiLiveNative(options: UseGeminiLiveNativeOptions = {}) {
  const model = options.model || 'models/gemini-2.5-flash-native-audio-preview-09-2025';
  const languageCode = options.languageCode; // explicit override (takes precedence)
  const language = options.language; // short code from UI
  const voiceName = options.voiceName || 'Orus';
  const onDisplayStateChange = options.onDisplayStateChange;
  const customBuildContext = options.buildContext;
  const apiKey = options.apiKey; // Optional API key override for ephemeral tokens

  const [status, setStatus] = useState<LiveNativeStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [responseText, setResponseText] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const sessionRef = useRef<Session | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Initialize output audio chain (24kHz)
  const ensureOutputContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!outputAudioContextRef.current) {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx({ sampleRate: 24000 });
      outputAudioContextRef.current = ctx;
      const gain = ctx.createGain();
      outputNodeRef.current = gain;
      gain.connect(ctx.destination);
      nextStartTimeRef.current = ctx.currentTime;
    }
    return outputAudioContextRef.current;
  }, []);

  const resumeAudio = useCallback(async () => {
    const ctx = ensureOutputContext();
    if (ctx && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (e) { logger.error('resumeAudio error', e); }
    }
  }, [ensureOutputContext]);

  const stopAllPlayback = useCallback(() => {
    if (sourcesRef.current.size > 0) {
      for (const src of sourcesRef.current.values()) {
        try { src.stop(); } catch {}
        sourcesRef.current.delete(src);
      }
    }
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
    // eslint-disable-next-line no-console
    logger.debug('Stopped all playback');
  }, []);

  // Base64 helpers
  function b64ToUint8(b64: string): Uint8Array {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function b64ToInt16(b64: string): Int16Array {
    const bytes = b64ToUint8(b64);
    return new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / Int16Array.BYTES_PER_ELEMENT));
  }

  const handleServerMessage = useCallback(async (message: LiveServerMessage) => {
    // Audio inlineData
    const parts = message.serverContent?.modelTurn?.parts || [];
    const inline = parts[0]?.inlineData;
    const wasInterrupted = !!message.serverContent?.interrupted;

    // Debug logging for incoming messages
    logger.debug('[handleServerMessage] Message received', {
      hasParts: parts.length > 0,
      hasAudio: !!inline?.data,
      hasText: parts.some((p: any) => p?.text),
      interrupted: wasInterrupted,
      audioDataLength: inline?.data?.length || 0,
      textParts: parts.filter((p: any) => p?.text).map((p: any) => p.text).join(' ').substring(0, 100),
    });

    // If interrupted, immediately stop any playing audio and reset scheduler
    if (wasInterrupted && sourcesRef.current.size > 0) {
      logger.debug('[handleServerMessage] Interrupted - stopping playback');
      for (const src of sourcesRef.current.values()) {
        try { src.stop(); } catch {}
        sourcesRef.current.delete(src);
      }
      nextStartTimeRef.current = 0;
      setIsSpeaking(false);
    }
    if (inline?.data) {
      const ctx = ensureOutputContext();
      if (!ctx || !outputNodeRef.current) {
        logger.warn('[handleServerMessage] Audio received but output context not available');
        return;
      }

      // Decode 16-bit PCM base64 to AudioBuffer at 24k
      const int16 = b64ToInt16(inline.data);
      const audioBuf = ctx.createBuffer(1, int16.length, 24000);
      const ch = audioBuf.getChannelData(0);
      for (let i = 0; i < int16.length; i++) ch[i] = int16[i] / 32768.0;

      logger.debug('[handleServerMessage] Playing audio chunk', {
        samples: int16.length,
        duration: audioBuf.duration.toFixed(3) + 's',
        scheduledAt: nextStartTimeRef.current.toFixed(3),
      });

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
          logger.debug('[handleServerMessage] All audio chunks finished playing');
          setIsSpeaking(false);
        }
      });
    }

    // Interrupted handling
    if (message.serverContent?.interrupted) {
      nextStartTimeRef.current = 0;
    }

    // Optional: accumulate any text content
    const textParts = parts.filter((p: any) => p?.text).map((p: any) => p.text).join('');
    if (textParts) {
      logger.debug('[handleServerMessage] Text response received', { text: textParts.substring(0, 200) });
      setResponseText(prev => (prev ? prev + '\n' : '') + textParts);
    }
  }, [ensureOutputContext]);

  // Tool: submit_user_email → POST /api/waitlist
  const postUserData = useCallback(async (email: string) => {
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok) {
        return {
          success: true,
          message: data.message || 'Successfully joined the waitlist!',
          id: data.id,
        };
      }
      return { success: false, error: data.error || 'Failed to join waitlist' };
    } catch (e) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const handleToolCalls = useCallback(async (message: LiveServerMessage) => {
    if ((message as any).toolCall) {
      const functionCalls = (message as any).toolCall.functionCalls || [];
      if (functionCalls.length > 0) {
        logger.debug('Tool call received', { count: functionCalls.length });
      }
      for (const fc of functionCalls) {
        logger.debug('Function call', { name: fc.name, id: fc.id, args: fc.args });
        if (fc.name === 'submit_user_email') {
          const email = fc.args?.email as string;
          logger.debug('submit_user_email args', { email });
          if (email && sessionRef.current) {
            try {
              onDisplayStateChange?.('Submitting email address...');
              logger.info('Posting user email to waitlist');
              const result = await postUserData(email);
              logger.info('postUserData result', result);
              await sessionRef.current.sendToolResponse({
                functionResponses: [{ id: fc.id, name: fc.name, response: result }],
              });
              logger.info('Tool response sent back to model', { id: fc.id });
              onDisplayStateChange?.('Done');
              setTimeout(() => {
                onDisplayStateChange?.('Speaking');
              }, 500);
              const confirmation = result.success
                ? `Perfect! I've successfully added ${email} to our waitlist. ${result.message} You'll be among the first to know when Askable is ready!`
                : `I encountered an issue adding your email to the waitlist: ${result.error}. Please try again or contact support.`;
              setResponseText((prev) => (prev ? prev + "\n" : '') + confirmation);
            } catch (e) {
              logger.error('Error handling submit_user_email', e);
              await sessionRef.current.sendToolResponse({
                functionResponses: [{
                  id: fc.id,
                  name: fc.name,
                  response: { success: false, error: 'Failed to process email submission due to a technical error' },
                }],
              });
              onDisplayStateChange?.('Speaking');
            }
          } else if (sessionRef.current) {
            logger.warn('submit_user_email called without email');
            await sessionRef.current.sendToolResponse({
              functionResponses: [{ id: fc.id, name: fc.name, response: { success: false, error: 'No email address provided' } }],
            });
          } else {
            logger.warn('Session not available while handling tool call');
          }
        }
      }
    }
  }, [postUserData]);

  // Build initial system prompt - use custom context builder if provided, otherwise use default
  const buildInitialSystemPrompt = useCallback((languageShort?: string) => {
    // If custom context builder is provided, use it
    if (customBuildContext) {
      const customContext = customBuildContext(languageShort);
      return `${ASKABLE_AGENT_SYSTEM_PROMPT}\n\n${customContext}`;
    }

    // Default Askable context
    const lang = (languageShort || '').trim().toLowerCase();
    const languageInstruction = lang === 'en' ? 'Speak in English (US)' :
                                 lang === 'hi' ? 'Speak in Hindi' :
                                 lang === 'mr' ? 'Speak in Marathi' :
                                 lang === 'ta' ? 'Speak in Tamil' :
                                 lang === 'te' ? 'Speak in Telugu' :
                                 lang === 'bn' ? 'Speak in Bengali' :
                                 lang === 'kn' ? 'Speak in Kannada' :
                                 lang === 'de' ? 'Speak in German' :
                                 lang === 'ml' ? 'Speak in Malayalam' : 'Speak in English (US)';

    const askableContext = `
    You are Askable, an AI-powered customer support and sales assistant. 
    You help businesses provide instant, intelligent responses to customer inquiries through voice and text interactions.

    Language Instructions: ${languageInstruction}. 
    - When English is the chosen language, speak in plain English. 
    - When an Indian Language is selected, speak in code-mixed Indian language using English words when appropiate and when necessary but keep the English words to a minimum. Choose words like 'internet' and 'artificial intelligence' for example as code-mixed English words and use others as required.
    - speak in casual language. 

Askable:
Askable (https://askable.gentic.in) is an intelligent voice AI agent platform that converts a standard website into a talking AI channel. It is positioned as more than just a chatbot, aiming to understand a business, speak multiple languages, and convert visitors into customers 24/7.
Here is a detailed breakdown of its functionality and features based on the webpage content:
Core Function and Benefits
Askable gives a website a voice AI channel that provides:
Multilingual Support: Communicates with a global audience in their native language, understanding context and cultural nuances.
Knowledgeable Answers: The AI understands the business context and learns from existing website content to provide accurate and personalized responses.
Instant Setup: Can transform an existing website into a knowledge source in minutes without complex integrations.
Always On Assistance: Provides round-the-clock support that scales with the business, ensuring no customer inquiry or lead is missed.

Key Features of Askable:
Natural Sounding Language
- Intelligent response generation using advanced AI
Knowledgeable Answering Engine
Multilingual
Voice-Based Data Collection (for emails, phone numbers etc).
- Easy integration into websites and applications

Three Powerful Solutions for Business
Askable is designed to solve challenges across three key areas:
1) Customer Support:
Goal: Provide instant, intelligent responses 24/7.
Key Benefits: 24/7 availability, instant response time, reduced support costs, and improved customer satisfaction.
2) FAQ Automation:
Goal: Transform static FAQ pages into dynamic, conversational experiences.
Key Benefits: Dynamic content delivery, personalized responses, reduced bounce rates, and better user engagement.
3) Sales Enablement:
Goal: Convert website visitors into leads and customers.
Key Benefits: Higher conversion rates, lead generation, personalized recommendations, and sales funnel optimization.
Powerful Features That Drive Results
The platform is built with enterprise-grade technology, including:
Advanced NLU (Natural Language Understanding): Goes beyond keywords to comprehend intent, context, and sentiment for highly relevant responses.
Instant Website Connection: Quickly transforms the existing website into the AI's knowledge base.
Detailed Analytics: Tracks conversations and trends to allow for performance optimization and data-driven business decisions.
Product Knowledge Base: Ensures a deep understanding of products and services to deliver accurate, up-to-date information.

Built for Industry Leaders (Industry-Specific Intelligence)
Askable is designed to provide relevant and effective solutions across specific verticals:
Industry Vertical
Primary Focus & Key Features
BFSI (Banking, Financial Services & Insurance)
Enhance customer service, automate compliance queries, and provide secure financial guidance. (Compliance-aware responses, reduced operational costs).
E-commerce (Online Retail & Marketplaces)
Boost sales with intelligent product recommendations and order support. (Product details QnA, order tracking, cart abandonment recovery).
Travel & Tourism (Hospitality & Travel Services)
Provide instant travel assistance, booking support, and destination information. (Booking assistance, real-time updates, multilingual support).
Real Estate (Property & Real Estate Services)
Qualify leads, provide property information, and schedule viewings automatically. (Lead qualification, market insights, viewing scheduling).

Specific Use Cases
Askable transforms business operations across multiple touchpoints, including:
Lead Form: Automatic lead capture through intelligent conversations.
Document Champion: Intelligent document processing and knowledge extraction.
Product Detailing: Boosting conversions with timely, detailed product information.
Sales Assistance: AI-powered support and customer guidance.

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

User Question: You're now connected with the user. Start by introducing yourself.

Please provide a helpful, engaging response that demonstrates Askable's capabilities while being informative and conversational.`;

    return `${ASKABLE_AGENT_SYSTEM_PROMPT}\n\n${askableContext}`;
  }, [customBuildContext]);

  const connect = useCallback(async () => {
    try {
      // Use provided apiKey or fall back to env var (backward compatible)
      const effectiveApiKey = apiKey || process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY;
      if (!effectiveApiKey) {
        throw new Error('Missing GEMINI_API_KEY');
      }
      logger.debug('Setting status to connecting', { language, languageCode });
      console.log('[useGeminiLiveNative] 🔌 Connecting with language config:', {
        language,
        languageCode,
        hasApiKey: !!effectiveApiKey,
        apiKeySource: apiKey ? 'provided' : 'env',
      });
      setStatus('connecting');
      setError(null);
      ensureOutputContext();

      const client = new GoogleGenAI({ apiKey: effectiveApiKey });

      // Map short language to BCP-47 like in useGeminiLive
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
      let selectedLanguageCode = 'en-US';
      if (typeof languageCode === 'string' && languageCode.trim()) {
        selectedLanguageCode = languageCode.trim();
      } else if (typeof language === 'string' && language.trim()) {
        const lang = language.trim().toLowerCase();
        if (languageMap[lang]) {
          selectedLanguageCode = languageMap[lang];
        } else if (/^[a-z]{2}$/.test(lang)) {
          selectedLanguageCode = `${lang}-${lang.toUpperCase()}`;
        } else if (/^[a-z]{2}-[a-z]{2}$/i.test(lang)) {
          const [l, r] = lang.split('-');
          selectedLanguageCode = `${l.toLowerCase()}-${r.toUpperCase()}`;
        }
      }

      // Choose voice based on language:
      // - Default: "Orus" for English
      // - Non-English (short code not starting with 'en'): use "Aoede" which
      //   works well for multilingual / Indian-language style speech.
      let effectiveVoiceName = voiceName;
      try {
        const langShort = (language || '').trim().toLowerCase();
        if (langShort && !langShort.startsWith('en')) {
          effectiveVoiceName = 'Aoede';
        }
      } catch {
        // Fallback to provided/default voiceName on any parsing issues
      }

      const cfg: any = {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: effectiveVoiceName } },
        },
      };
      // When using ephemeral tokens (passed via options.apiKey), we rely on the
      // server-side system prompt + client-side instructions for language
      // control and intentionally avoid setting speechConfig.languageCode,
      // because many models (e.g. native audio preview) do not support all
      // BCP-47 codes here and will close with 1007. For the demo flow using
      // NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY directly, we still set it.
      if (!apiKey && selectedLanguageCode) {
        cfg.speechConfig.languageCode = selectedLanguageCode;
      }
      // Improve turn detection to match live behavior
      cfg.inputAudioTranscription = {};
      cfg.realtimeInputConfig = {
        automaticActivityDetection: {
          startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
          endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
          silenceDurationMs: 200,
        },
      };
      cfg.tools = [{
        functionDeclarations: [{
          name: 'submit_user_email',
          description: 'Submit user email to the waitlist for early access to Askable',
          parameters: {
            type: Type.OBJECT,
            properties: {
              email: { type: Type.STRING, description: 'User email address to add to waitlist' },
            },
            required: ['email'],
          },
        }],
      }];

      try {
        logger.debug('Connecting with config', {
          model,
          languageCode: cfg?.speechConfig?.languageCode,
          tools: cfg?.tools?.[0]?.functionDeclarations?.map((d: any) => d?.name) || [],
          voiceName,
        });
      } catch {}

      const session = await client.live.connect({
        model,
        callbacks: {
          onopen: async () => {
            logger.debug('onopen - setting status to open');
            console.log('[useGeminiLiveNative] ✅ Connection opened with language:', {
              language,
              languageCode: cfg?.speechConfig?.languageCode,
              model,
            });
            setStatus('open');
          },
          onmessage: async (m: LiveServerMessage) => {
            try {
              if ((m as any).toolCall) {
                const functionCalls = (m as any).toolCall.functionCalls || [];
                const names = functionCalls.map((fc: any) => fc?.name);
                if (functionCalls.length > 0) {
                  logger.debug('toolCalls', { count: functionCalls.length, names });
                }
              }
              const sc: any = (m as any).serverContent;
              const parts: any[] = sc?.modelTurn?.parts || [];
              const execCodes = parts.filter((p: any) => p?.executableCode);
              const execKinds = execCodes.map((ec: any) => ({ language: ec?.executableCode?.language, hasCode: !!ec?.executableCode?.code }));
              if (execCodes.length > 0) {
                logger.debug('executableCode received', { count: execCodes.length, execKinds });
              }
            } catch {}
            await handleToolCalls(m);
            await handleServerMessage(m);
          },
          onerror: (e: ErrorEvent) => {
            logger.error('onerror - setting status to error', {
              message: (e as any)?.message,
              type: e.type,
              error: (e as any)?.error,
            });
            console.error('[useGeminiLiveNative] ❌ Live onerror', {
              message: (e as any)?.message,
              type: e.type,
              error: (e as any)?.error,
              language,
              model,
            });
            setError((e as any)?.message || 'Live error');
            setStatus('error');
            // Ensure we don't keep a stale session reference pointing at a
            // closed WebSocket.
            sessionRef.current = null;
          },
          onclose: (e: CloseEvent) => {
            logger.debug('onclose - setting status to closed', {
              code: e.code,
              reason: e.reason,
              wasClean: e.wasClean,
            });
            console.warn('[useGeminiLiveNative] 🔌 Live connection closed', {
              code: e.code,
              reason: e.reason,
              wasClean: e.wasClean,
              language,
              model,
            });
            setStatus('closed');
            // Clear session reference so sendRealtimeMedia/others no-op when
            // the socket has been closed by the server.
            sessionRef.current = null;
          },
        },
        config: cfg,
      });
      sessionRef.current = session;
      console.log('[useGeminiLiveNative] ✅ Session created and stored:', {
        hasSession: !!session,
        language,
        languageCode: cfg?.speechConfig?.languageCode,
      });
    } catch (e: any) {
      console.error('[useGeminiLiveNative] ❌ Connection failed:', {
        error: e?.message,
        language,
        languageCode,
      });
      setError(e?.message || 'Failed to open live session');
      setStatus('error');
    }
  }, [model, languageCode, voiceName, apiKey, ensureOutputContext, handleServerMessage, language]);

  const close = useCallback(async () => {
    console.log('[useGeminiLiveNative] 🔌 Closing session...', {
      hasSession: !!sessionRef.current,
      currentStatus: status,
      sessionExists: !!sessionRef.current,
    });
    
    // Check if session exists before attempting to close
    if (!sessionRef.current) {
      console.log('[useGeminiLiveNative] ⏭️ No session to close');
      setStatus('closed');
      return;
    }
    
    // Check if session is already closed/closing
    if (status === 'closed' || status === 'error') {
      console.log('[useGeminiLiveNative] ⏭️ Session already closed/error, clearing ref');
      sessionRef.current = null;
      return;
    }
    
    try {
      const session = sessionRef.current;
      // Double-check session exists and has close method
      if (session && typeof session.close === 'function') {
        console.log('[useGeminiLiveNative] 📞 Calling session.close()...');
        await session.close();
        console.log('[useGeminiLiveNative] ✅ Session.close() completed');
      } else {
        console.warn('[useGeminiLiveNative] ⚠️ Session exists but close() method not available');
      }
    } catch (error: any) {
      // Ignore errors if WebSocket is already closing/closed
      if (error?.message?.includes('CLOSING') || error?.message?.includes('CLOSED')) {
        console.log('[useGeminiLiveNative] ℹ️ Session already closing/closed (expected)');
      } else {
        console.error('[useGeminiLiveNative] ❌ Error closing session:', error);
      }
    } finally {
      // Always clear the session ref and update status
      sessionRef.current = null;
      setStatus('closed');
      console.log('[useGeminiLiveNative] ✅ Session closed and cleared');
    }
  }, [status]);

  const sendRealtimeMedia = useCallback(async (blob: Blob) => {
    // Be tolerant of status races: as long as we have a live session reference,
    // attempt to send the audio chunk and rely on try/catch to handle any
    // "CLOSING/CLOSED" WebSocket edge cases. onclose/onerror already clear
    // sessionRef, so we won't keep sending on a definitively closed socket.
    if (!sessionRef.current) {
      logger.debug('[sendRealtimeMedia] No session available');
      return;
    }
    try {
      const buf = await blob.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      logger.debug('[sendRealtimeMedia] Sending audio chunk', {
        blobSize: blob.size,
        bufferSize: buf.byteLength,
        base64Length: base64.length,
        status,
      });
      await sessionRef.current.sendRealtimeInput({
        media: { data: base64, mimeType: 'audio/pcm;rate=16000' },
      });
      logger.debug('[sendRealtimeMedia] Audio chunk sent successfully');
    } catch (e) {
      logger.error('[sendRealtimeMedia] Error sending audio', e);
    }
  }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    // Avoid sending on a closed / closing WebSocket which can trigger
    // "WebSocket is already in CLOSING or CLOSED state" errors in the browser.
    if (!sessionRef.current) {
      logger.debug('[sendAudioStreamEnd] No session available');
      return;
    }
    if (status !== 'open') {
      logger.debug('[sendAudioStreamEnd] Session not open', { status });
      return;
    }
    try {
      logger.debug('[sendAudioStreamEnd] Sending audioStreamEnd signal');
      await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
      logger.debug('[sendAudioStreamEnd] audioStreamEnd sent successfully');
    } catch (e) {
      logger.error('[sendAudioStreamEnd] Error sending audioStreamEnd', e);
    }
  }, [status]);

  const sendInitialPrompt = useCallback(async () => {
    // Avoid sending on a closed / closing WebSocket which can trigger
    // \"WebSocket is already in CLOSING or CLOSED state\" errors, especially
    // around reconnects or language changes.
    if (!sessionRef.current) return;
    if (status !== 'open') {
      logger.debug('sendInitialPrompt skipped because session is not open', { status });
      return;
    }
    try {
      const initialPrompt = buildInitialSystemPrompt(language);
      await sessionRef.current.sendClientContent({ turns: initialPrompt });
    } catch (e) {
      logger.error('sendInitialPrompt error', e);
    }
  }, [buildInitialSystemPrompt, language, status]);

  const sendTurns = useCallback(async (turns: string | string[]) => {
    if (!sessionRef.current) return;
    const payload = Array.isArray(turns) ? turns : [turns];
    await sessionRef.current.sendClientContent({ turns: payload });
  }, []);

  const waitForTurn = useCallback(async () => {
    // Dumb wait helper – in native flow we rely on audio callbacks rather than a queue
    await new Promise((r) => setTimeout(r, 300));
    return null;
  }, []);

  return {
    status,
    error,
    responseText,
    isSpeaking,
    connect,
    close,
    sendRealtimeMedia,
    sendAudioStreamEnd,
    sendTurns,
    waitForTurn,
    resumeAudio,
    sendInitialPrompt,
    stopAllPlayback,
    session: sessionRef.current,
  };
}


