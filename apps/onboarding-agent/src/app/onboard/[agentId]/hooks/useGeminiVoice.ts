"use client";
import { useCallback, useEffect, useRef, useState } from 'react';

type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'stopped' | 'error';

export type UseGeminiVoiceOptions = {
  onChunk?: (chunk: Blob) => void;
};

export function useGeminiVoice(options: UseGeminiVoiceOptions = {}) {
  const { onChunk } = options;

  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const isRecordingRef = useRef<boolean>(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputNodeRef = useRef<GainNode | null>(null);

  function createBlob(pcmData: Float32Array): Blob {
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

      isRecordingRef.current = true;
      setIsRecording(true);
      setStatus('recording');

      processor.onaudioprocess = (evt) => {
        if (!isRecordingRef.current) return;
        const inputBuffer = evt.inputBuffer;
        const pcmData = inputBuffer.getChannelData(0);
        const blob = createBlob(pcmData);
        onChunk?.(blob);
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      console.debug('[useGeminiVoice] Recording started');
    } catch (e: any) {
      console.error('[useGeminiVoice] start error', e);
      setError(e?.message || 'Microphone error');
      setStatus('error');
      isRecordingRef.current = false;
      setIsRecording(false);
    }
  }, [onChunk]);

  const stop = useCallback(() => {
    console.debug('[useGeminiVoice] Stopping');
    isRecordingRef.current = false;
    setIsRecording(false);
    setStatus('stopped');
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
    console.debug('[useGeminiVoice] Stopped');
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


