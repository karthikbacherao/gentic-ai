/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Shared mic capture resampler for askable-ws and askable-ws-multi voice modes.
 */

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('AskableAudioResampler');

export type AskableAudioResamplerOptions = {
  scriptMarkers?: string[];
  versionBaseGlobal?: string;
  fallbackProcessorUrl?: string;
};

/**
 * Audio resampling with AudioWorklet (primary) and ScriptProcessorNode (fallback).
 * Converts browser audio to 16 kHz mono PCM chunks (base64).
 */
export class AskableAudioResampler {
  private audioContext: AudioContext;
  private workletNode: AudioWorkletNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private onChunk: (data: string) => void;
  private stream: MediaStream | null = null;
  private buffer: number[] = [];
  private readonly targetSampleRate = 16000;
  private readonly sourceSampleRate: number;
  private readonly ratio: number;
  private counter = 0;
  private useAudioWorklet = false;
  private readonly options: AskableAudioResamplerOptions;

  constructor(
    audioContext: AudioContext,
    onChunk: (base64Data: string) => void,
    options: AskableAudioResamplerOptions = {},
  ) {
    this.audioContext = audioContext;
    this.onChunk = onChunk;
    this.options = options;
    this.sourceSampleRate = audioContext.sampleRate;
    this.ratio = this.sourceSampleRate / this.targetSampleRate;
  }

  private getProcessorUrl(): string {
    if (typeof window !== 'undefined') {
      const globalKey = this.options.versionBaseGlobal;
      if (globalKey) {
        const base = (window as unknown as Record<string, string | undefined>)[globalKey];
        if (typeof base === 'string' && base.trim().startsWith('/versions/')) {
          return `${window.location.origin}${base.replace(/\/$/, '')}/audio-processor.js`;
        }
      }
      const wsBase = (window as unknown as { __ASKABLE_WS_VERSION_BASE__?: string })
        .__ASKABLE_WS_VERSION_BASE__;
      if (typeof wsBase === 'string' && wsBase.trim().startsWith('/versions/')) {
        return `${window.location.origin}${wsBase.replace(/\/$/, '')}/audio-processor.js`;
      }
    }

    const markers = this.options.scriptMarkers ?? [
      'askable-ws-multi.js',
      'askable-ws-multi',
      'askable-ws.js',
      'askable-ws',
    ];
    const scripts = document.getElementsByTagName('script');
    for (let i = scripts.length - 1; i >= 0; i -= 1) {
      const script = scripts[i];
      const src = script.src || script.getAttribute('src') || '';
      if (!src || !markers.some((marker) => src.includes(marker))) {
        continue;
      }
      try {
        const url = new URL(src, window.location.href);
        const basePath = url.pathname.substring(0, url.pathname.lastIndexOf('/'));
        return `${url.origin}${basePath}/audio-processor.js`;
      } catch (error) {
        logger.warn('[AskableAudioResampler] Failed to parse script URL', error);
      }
    }

    return this.options.fallbackProcessorUrl ?? '/audio-processor.js';
  }

  async start(stream: MediaStream): Promise<void> {
    this.stream = stream;

    if (this.audioContext.audioWorklet) {
      try {
        const processorUrl = this.getProcessorUrl();
        await this.audioContext.audioWorklet.addModule(processorUrl);
        this.sourceNode = this.audioContext.createMediaStreamSource(stream);
        this.workletNode = new AudioWorkletNode(this.audioContext, 'resample-processor');
        this.workletNode.port.onmessage = (event) => {
          if (!event.data?.audio) {
            return;
          }
          this.onChunk(int16ToBase64(event.data.audio as Int16Array));
        };
        this.sourceNode.connect(this.workletNode);
        this.useAudioWorklet = true;
        return;
      } catch (error) {
        logger.warn('[AskableAudioResampler] AudioWorklet failed; using ScriptProcessorNode', error);
        this.workletNode?.disconnect();
        this.workletNode = null;
        this.sourceNode?.disconnect();
        this.sourceNode = null;
      }
    }

    this.useAudioWorklet = false;
    this.sourceNode = this.audioContext.createMediaStreamSource(stream);
    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.value = 3.0;
    this.sourceNode.connect(this.gainNode);
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
    this.gainNode.connect(this.processor);

    this.processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      for (let i = 0; i < input.length; i += 1) {
        this.counter += this.ratio;
        if (this.counter >= 1) {
          const clamped = Math.max(-1, Math.min(1, input[i]));
          const int16 = Math.max(-32768, Math.min(32767, Math.floor(clamped * 32768)));
          this.buffer.push(int16);
          this.counter -= 1;
        }
      }
      if (this.buffer.length >= 1600) {
        const chunk = new Int16Array(this.buffer.splice(0, 1600));
        this.onChunk(int16ToBase64(chunk));
      }
    };

    this.processor.connect(this.audioContext.destination);
  }

  stop(): void {
    if (this.useAudioWorklet) {
      this.workletNode?.disconnect();
      this.workletNode = null;
    } else {
      this.processor?.disconnect();
      this.processor = null;
      this.gainNode?.disconnect();
      this.gainNode = null;
      this.buffer = [];
      this.counter = 0;
    }
    this.sourceNode?.disconnect();
    this.sourceNode = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}

function int16ToBase64(int16Array: Int16Array): string {
  const bytes = new Uint8Array(int16Array.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
