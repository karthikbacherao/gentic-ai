"use client";
import { useCallback, useEffect, useRef, useState } from 'react';

type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'stopped' | 'error';

export type UseLocalGeminiVoiceOptions = {
  onChunk?: (chunk: Blob) => void; // consumer can forward to Gemini Live session
};

export function useLocalGeminiVoice(options: UseLocalGeminiVoiceOptions = {}) {
  const { onChunk } = options;

  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const isRecordingRef = useRef<boolean>(false); // Track recording state immediately
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputNodeRef = useRef<GainNode | null>(null);

  function createBlob(pcmData: Float32Array): Blob {
    // Convert float32 PCM to 16-bit PCM as per working example
    const buffer = new Int16Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i += 1) {
      const s = Math.max(-1, Math.min(1, pcmData[i]));
      buffer[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return new Blob([buffer.buffer], { type: 'audio/pcm' });
  }

  const start = useCallback(async () => {
    try {
      setStatus('requesting');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // WebAudio ScriptProcessor path - exactly like working example
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = ctx as AudioContext;
      const inputNode = ctx.createGain();
      inputNodeRef.current = inputNode;
      
      const source = ctx.createMediaStreamSource(stream);
      sourceRef.current = source;
      source.connect(inputNode);

      const bufferSize = 256;
      const processor = ctx.createScriptProcessor(bufferSize, 1, 1);
      processorRef.current = processor;

      // Set recording state BEFORE setting up the processor
      isRecordingRef.current = true;
      setIsRecording(true);
      setStatus('recording');

      processor.onaudioprocess = (audioProcessingEvent) => {
        if (!isRecordingRef.current) {
          console.debug('[useLocalGeminiVoice] Audio process called but not recording');
          return;
        }
        const inputBuffer = audioProcessingEvent.inputBuffer;
        const pcmData = inputBuffer.getChannelData(0);
        const blob = createBlob(pcmData);
        onChunk?.(blob);
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      console.debug('[useLocalGeminiVoice] PCM recording started', { 
        isRecording: true, 
        hasOnChunk: !!onChunk,
        bufferSize: 256 
      });
    } catch (e: any) {
      console.error('[useLocalGeminiVoice] start error', e);
      setError(e?.message || 'Microphone error');
      setStatus('error');
      isRecordingRef.current = false;
      setIsRecording(false);
    }
  }, [onChunk]);

  const stop = useCallback(() => {
    console.debug('[useLocalGeminiVoice] Stopping recording');
    
    isRecordingRef.current = false; // Set ref immediately
    setIsRecording(false);
    setStatus('stopped');
    
    // Clean up WebAudio nodes
    try { processorRef.current?.disconnect(); } catch (_) {}
    processorRef.current = null;
    try { sourceRef.current?.disconnect(); } catch (_) {}
    sourceRef.current = null;
    try { inputNodeRef.current?.disconnect(); } catch (_) {}
    inputNodeRef.current = null;
    try { audioContextRef.current?.close(); } catch (_) {}
    audioContextRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    
    console.debug('[useLocalGeminiVoice] Recording stopped');
  }, []);

  const toggle = useCallback(() => {
    if (isRecording) stop(); else start();
  }, [isRecording, start, stop]);

  useEffect(() => () => {
    try { processorRef.current?.disconnect(); } catch (_) {}
    processorRef.current = null;
    try { sourceRef.current?.disconnect(); } catch (_) {}
    sourceRef.current = null;
    try { inputNodeRef.current?.disconnect(); } catch (_) {}
    inputNodeRef.current = null;
    try { audioContextRef.current?.close(); } catch (_) {}
    audioContextRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }, []);

  return { status, error, isRecording, start, stop, toggle };
}
