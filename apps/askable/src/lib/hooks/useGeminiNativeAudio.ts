import { useCallback, useMemo, useRef, useState } from 'react';
import {
  GoogleGenAI,
  LiveServerMessage,
  MediaResolution,
  Modality,
  Session,
  StartSensitivity,
  EndSensitivity,
} from '@google/genai';
import { getNativeAudioLiveModelResource } from '@/lib/config/ai';
import { sendLiveTextInput } from '@/lib/gemini-live/live-audio';
// note: avoid Node-only imports; this hook runs in the browser

// NOTE: This hook is intended for server/Node.js environments.
// It uses fs.writeFile and Buffer, which are not available in the browser.

type NativeAudioStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

interface UseGeminiNativeAudioOptions {
  /** Optional override for output filename; defaults to 'audio.wav' */
  outputFileName?: string;
  /** Optional model id; defaults to native audio preview */
  model?: string;
}

/**
 * useGeminiNativeAudio
 * Client for Gemini Native Audio live API, preserving core sample functionality.
 * Modularized with debug logs; writes streamed audio to a wav file on disk.
 */
export function useGeminiNativeAudio(options?: UseGeminiNativeAudioOptions) {
  const outputFileName = options?.outputFileName || 'audio.wav';
  const defaultModel = options?.model || getNativeAudioLiveModelResource();

  const [status, setStatus] = useState<NativeAudioStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastTurn, setLastTurn] = useState<LiveServerMessage[] | null>(null);
  const [responseText, setResponseText] = useState<string>('');

  // Internal refs/state matching the sample core logic
  const responseQueueRef = useRef<LiveServerMessage[]>([]);
  const sessionRef = useRef<Session | undefined>(undefined);
  const audioPartsRef = useRef<string[]>([]);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const lastChunkAtRef = useRef<number>(0);
  const silenceTimerRef = useRef<number | null>(null);

  // ---------------------- Core sample code (modularized) ----------------------
  const handleModelTurn = useCallback((message: LiveServerMessage) => {
    if (message.serverContent?.modelTurn?.parts) {
      const parts = message.serverContent?.modelTurn?.parts || [];
      console.debug('[useGeminiNativeAudio] Model turn parts received', { count: parts.length, keys: parts.map((p: any) => Object.keys(p)) });
      const part = parts?.[0];

      if (part?.fileData) {
        console.debug('[useGeminiNativeAudio] File:', part?.fileData.fileUri);
      }

      if (part?.inlineData) {
        const fileName = outputFileName;
        const inlineData = part?.inlineData;

        audioPartsRef.current.push(inlineData?.data ?? '');

        const buffer = convertToWav(audioPartsRef.current, inlineData.mimeType ?? '');
        if (typeof window === 'undefined') {
          saveBinaryFile(fileName, buffer);
        } else {
          try {
            const outputContext = ensureOutputContext();
            if (!outputContext || !outputNodeRef.current) return;

            const pcm = base64ToInt16(audioPartsRef.current);
            console.debug('[useGeminiNativeAudio] Decoded PCM samples for playback', { sampleCount: pcm.length });
            const audioBuffer = outputContext.createBuffer(1, pcm.length, 24000);
            const channelData = audioBuffer.getChannelData(0);
            for (let i = 0; i < pcm.length; i++) {
              channelData[i] = pcm[i] / 32768.0;
            }
            const source = outputContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputNodeRef.current);
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputContext.currentTime);
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
            console.debug('[useGeminiNativeAudio] Scheduled audio for playback', { startAt: nextStartTimeRef.current });
          } catch (e) {
            console.error('[useGeminiNativeAudio] Playback error', e);
          }
        }
      }

      if (part?.text) {
        console.debug('[useGeminiNativeAudio] Text:', part?.text);
        setResponseText((prev) => (prev ? prev + "\n" : '') + part.text!);
      }
    }
  }, [outputFileName]);

  const waitMessage = useCallback(async (): Promise<LiveServerMessage> => {
    let done = false;
    let message: LiveServerMessage | undefined = undefined;
    while (!done) {
      message = responseQueueRef.current.shift();
      if (message) {
        console.debug('[useGeminiNativeAudio] Dequeued server message', {
          hasServerContent: !!(message as any).serverContent,
          hasData: !!(message as any).data,
          serverKeys: (message as any).serverContent ? Object.keys((message as any).serverContent) : [],
        });
        handleModelTurn(message);
        done = true;
      } else {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    return message!;
  }, [handleModelTurn]);

  const handleTurn = useCallback(async (): Promise<LiveServerMessage[]> => {
    const turn: LiveServerMessage[] = [];
    let done = false;
    while (!done) {
      const message = await waitMessage();
      turn.push(message);
      console.debug('[useGeminiNativeAudio] Turn message received', { turnLength: turn.length, turnComplete: !!message.serverContent?.turnComplete });
      if (message.serverContent && message.serverContent.turnComplete) {
        done = true;
      }
    }
    return turn;
  }, [waitMessage]);

  function saveBinaryFile(_fileName: string, _content: Buffer) {
    // No-op in browser; file writing disabled to avoid bundling fs
    return;
  }

  interface WavConversionOptions {
    numChannels: number;
    sampleRate: number;
    bitsPerSample: number;
  }

  function convertToWav(rawData: string[], mimeType: string) {
    const options = parseMimeType(mimeType);
    const dataLength = rawData.reduce((a, b) => a + b.length, 0);
    const wavHeader = createWavHeader(dataLength, options);

    // In Node, use Buffer; in browser, synthesize a Uint8Array and return as any
    if (typeof window === 'undefined') {
      const buffer = Buffer.concat(rawData.map((data) => Buffer.from(data, 'base64')));
      return Buffer.concat([wavHeader, buffer]);
    } else {
      try {
        const byteArrays: Uint8Array[] = rawData.map(base64ToUint8);
        const totalLen = byteArrays.reduce((a, b) => a + b.length, 0) + wavHeader.length;
        const out = new Uint8Array(totalLen);
        out.set(wavHeader, 0);
        let offset = wavHeader.length;
        for (const arr of byteArrays) {
          out.set(arr, offset);
          offset += arr.length;
        }
        // Cast to Buffer type to satisfy typing, although it's a Uint8Array in browser
        return out as unknown as Buffer;
      } catch (e) {
        console.error('[useGeminiNativeAudio] Failed base64 decode on browser', e);
        return new Uint8Array(0) as unknown as Buffer;
      }
    }
  }

  function base64ToUint8(base64: string) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function base64ToInt16(chunks: string[]) {
    const bytes = chunks.map(base64ToUint8);
    const totalLen = bytes.reduce((a, b) => a + b.length, 0);
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const b of bytes) { merged.set(b, offset); offset += b.length; }
    return new Int16Array(merged.buffer, merged.byteOffset, Math.floor(merged.byteLength / Int16Array.BYTES_PER_ELEMENT));
  }

  function ensureOutputContext() {
    if (typeof window === 'undefined') return null;
    if (!outputAudioContextRef.current) {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      outputAudioContextRef.current = new Ctx({ sampleRate: 24000 });
      outputNodeRef.current = outputAudioContextRef.current.createGain();
      outputNodeRef.current.connect(outputAudioContextRef.current.destination);
      nextStartTimeRef.current = outputAudioContextRef.current.currentTime;
    }
    return outputAudioContextRef.current;
  }

  const resumeAudio = useCallback(async () => {
    const ctx = ensureOutputContext();
    if (ctx && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (e) { console.error('[useGeminiNativeAudio] Failed to resume AudioContext', e); }
    }
  }, []);

  function parseMimeType(mimeType: string) {
    const [fileType, ...params] = mimeType.split(';').map((s) => s.trim());
    const [, format] = fileType.split('/');

    const options: Partial<WavConversionOptions> = {
      numChannels: 1,
      bitsPerSample: 16,
    };

    if (format && format.startsWith('L')) {
      const bits = parseInt(format.slice(1), 10);
      if (!isNaN(bits)) {
        options.bitsPerSample = bits;
      }
    }

    for (const param of params) {
      const [key, value] = param.split('=').map((s) => s.trim());
      if (key === 'rate') {
        options.sampleRate = parseInt(value, 10);
      }
    }

    return options as WavConversionOptions;
  }

  function createWavHeader(dataLength: number, options: WavConversionOptions) {
    const { numChannels, sampleRate, bitsPerSample } = options;

    // http://soundfile.sapp.org/doc/WaveFormat
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const buffer = Buffer.alloc(44);

    buffer.write('RIFF', 0); // ChunkID
    buffer.writeUInt32LE(36 + dataLength, 4); // ChunkSize
    buffer.write('WAVE', 8); // Format
    buffer.write('fmt ', 12); // Subchunk1ID
    buffer.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
    buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
    buffer.writeUInt16LE(numChannels, 22); // NumChannels
    buffer.writeUInt32LE(sampleRate, 24); // SampleRate
    buffer.writeUInt32LE(byteRate, 28); // ByteRate
    buffer.writeUInt16LE(blockAlign, 32); // BlockAlign
    buffer.writeUInt16LE(bitsPerSample, 34); // BitsPerSample
    buffer.write('data', 36); // Subchunk2ID
    buffer.writeUInt32LE(dataLength, 40); // Subchunk2Size

    return buffer;
  }

  // ---------------------- Session lifecycle ----------------------
  const connect = useCallback(
    async (turns?: string | string[], modelOverride?: string) => {
      try {
        if (!process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY) {
          throw new Error('Missing GEMINI_API_KEY');
        }

        setStatus('connecting');
        setError(null);
        audioPartsRef.current = [];
        responseQueueRef.current = [];

        const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY });
        const model = modelOverride || defaultModel;

        const config = {
          responseModalities: [Modality.AUDIO],
          thinkingConfig: { thinkingLevel: 'MINIMAL', includeThoughts: false },
          mediaResolution: MediaResolution.MEDIA_RESOLUTION_MEDIUM,
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Zephyr',
              },
            },
            languageCode: 'en-US',
          },
          inputAudioTranscription: {},
          /*
          realtimeInputConfig: {
            automaticActivityDetection: {
              startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
              silenceDurationMs: 100,
            },
          },
          */
          contextWindowCompression: {
            triggerTokens: '25600',
            slidingWindow: { targetTokens: '12800' },
          },
        } as any;

        console.debug('[useGeminiNativeAudio] Connecting live session...', { model });
        const session = await ai.live.connect({
          model,
          callbacks: {
            onopen: function () {
              console.debug('[useGeminiNativeAudio] Opened');
              setStatus('open');
            },
            onmessage: (message: LiveServerMessage) => {
              const sc = (message as any).serverContent;
              console.debug('[useGeminiNativeAudio] onmessage', {
                hasServerContent: !!sc,
                keys: sc ? Object.keys(sc) : [],
                hasData: !!(message as any).data,
                dataLength: (message as any).data ? (message as any).data.length : 0,
                modelTurnParts: sc?.modelTurn?.parts ? sc.modelTurn.parts.length : 0,
                interrupted: sc?.interrupted || false,
                turnComplete: sc?.turnComplete || false,
              });
              responseQueueRef.current.push(message);
            },
            onerror: function (e: ErrorEvent) {
              console.debug('[useGeminiNativeAudio] Error:', (e as any)?.message);
              setError((e as any)?.message || 'Live error');
              setStatus('error');
            },
            onclose: function (e: CloseEvent) {
              console.debug('[useGeminiNativeAudio] Close:', (e as any)?.reason);
              setStatus('closed');
            },
          },
          config,
        });

        sessionRef.current = session;

        if (turns && sessionRef.current) {
          const inputText = Array.isArray(turns) ? turns.join(' ') : turns;
          console.debug('[useGeminiNativeAudio] Sending initial greeting via sendRealtimeInput');
          await sendLiveTextInput(sessionRef.current, inputText);
        }
      } catch (e: any) {
        console.error('[useGeminiNativeAudio] Failed to connect', e);
        setError(e?.message || 'Failed to open live session');
        setStatus('error');
      }
    },
    [defaultModel]
  );

  const waitForTurn = useCallback(async () => {
    if (!sessionRef.current) return null;
    console.debug('[useGeminiNativeAudio] Waiting for turn to complete...');
    const turn = await handleTurn();
    setLastTurn(turn);
    return turn;
  }, [handleTurn]);

  const sendTurns = useCallback(async (turns: string | string[]) => {
    if (!sessionRef.current) return;
    const inputText = Array.isArray(turns) ? turns.join(' ') : turns;
    console.debug('[useGeminiNativeAudio] Sending turns via sendRealtimeInput');
    await sendLiveTextInput(sessionRef.current, inputText);
  }, []);

  const sendRealtimeMedia = useCallback(async (blob: Blob) => {
    if (!sessionRef.current) {
      console.warn('[useGeminiNativeAudio] No session available, cannot send media');
      return;
    }
    if (status !== 'open') {
      console.warn('[useGeminiNativeAudio] Session not open, cannot send media', { status });
      return;
    }
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const base64Audio = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      console.debug('[useGeminiNativeAudio] Sending media chunk', { bytes: (arrayBuffer as ArrayBuffer).byteLength, base64Len: base64Audio.length });
      await sessionRef.current.sendRealtimeInput({
        media: {
          data: base64Audio,
          mimeType: 'audio/pcm;rate=16000',
        },
      });

      // Start/reset silence timer to auto-end the stream shortly after last chunk
      lastChunkAtRef.current = Date.now();
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
      }
      silenceTimerRef.current = window.setTimeout(async () => {
        const msSince = Date.now() - lastChunkAtRef.current;
        console.debug('[useGeminiNativeAudio] Silence detected, ending stream', { msSince });
        try { await sessionRef.current?.sendRealtimeInput({ audioStreamEnd: true }); } catch {}
      }, 750);
    } catch (e) {
      console.error('[useGeminiNativeAudio] Error sending media', e);
    }
  }, [status]);

  const sendAudioStreamEnd = useCallback(async () => {
    if (!sessionRef.current) return;
    console.debug('[useGeminiNativeAudio] Sending audioStreamEnd');
    await sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
  }, []);

  const close = useCallback(async () => {
    try {
      if (sessionRef.current) {
        console.debug('[useGeminiNativeAudio] Closing session...');
        await sessionRef.current.close();
      }
    } catch (e) {
      console.error('[useGeminiNativeAudio] Error while closing session', e);
    } finally {
      sessionRef.current = undefined;
      setStatus('closed');
    }
  }, []);

  const api = useMemo(
    () => ({
      connect,
      close,
      sendTurns,
      waitForTurn,
      sendRealtimeMedia,
      sendAudioStreamEnd,
      resumeAudio,
    }),
    [connect, close, sendTurns, waitForTurn, sendRealtimeMedia, sendAudioStreamEnd, resumeAudio]
  );

  return {
    status,
    error,
    responseText,
    lastTurn,
    session: sessionRef.current,
    ...api,
  };
}


