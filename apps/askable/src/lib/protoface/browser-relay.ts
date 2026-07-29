'use client';

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/protoface/browser-relay
 *
 * Browser client that streams Askable agent PCM to Protoface and renders video frames.
 */

import {
  decodeBase64Bytes,
  decodeProtofaceMediaRecord,
  encodeProtofaceMediaRecord,
  ProtofaceMediaMessageType,
  resamplePcm16Mono,
} from './media-protocol';

export type ProtofaceRelayCredentials = {
  sessionId: string;
  mediaUrl: string;
  mediaToken: string;
  protocol: string;
  audioSampleRate: number;
  videoEncoding: 'jpeg' | 'rgb24';
  supportsAudioOutput: boolean;
};

export type ProtofaceRelayStatus =
  | 'idle'
  | 'connecting'
  | 'ready'
  | 'closed'
  | 'error';

type RelayOptions = {
  canvas: HTMLCanvasElement;
  playAudio?: boolean;
  onStatus?: (status: ProtofaceRelayStatus) => void;
  onError?: (message: string) => void;
};

const READY_TIMEOUT_MS = 30_000;
const ASKABLE_OUTPUT_SAMPLE_RATE = 24_000;

export class ProtofaceBrowserRelay {
  private socket: WebSocket | null = null;
  private audioContext: AudioContext | null = null;
  private nextAudioTime = 0;
  private audioSources = new Set<AudioBufferSourceNode>();
  private status: ProtofaceRelayStatus = 'idle';
  private drawSequence = 0;

  constructor(
    private readonly credentials: ProtofaceRelayCredentials,
    private readonly options: RelayOptions,
  ) {}

  async connect(): Promise<void> {
    if (this.socket) {
      throw new Error('Protoface relay is already connected');
    }

    this.setStatus('connecting');
    if (this.credentials.supportsAudioOutput && this.options.playAudio !== false) {
      const AudioContextConstructor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextConstructor) {
        this.audioContext = new AudioContextConstructor();
        if (this.audioContext.state === 'suspended') {
          await this.audioContext.resume();
        }
      }
    }

    const socket = new WebSocket(this.credentials.mediaUrl, [
      this.credentials.protocol,
      this.credentials.mediaToken,
    ]);
    socket.binaryType = 'arraybuffer';
    this.socket = socket;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Protoface avatar did not become ready in time'));
        socket.close();
      }, READY_TIMEOUT_MS);

      socket.onmessage = (event) => {
        void this.handleMessage(event.data)
          .then((recordType) => {
            if (recordType === ProtofaceMediaMessageType.Ready && !settled) {
              settled = true;
              window.clearTimeout(timeout);
              this.setStatus('ready');
              resolve();
            }
          })
          .catch((error) => {
            const message = error instanceof Error ? error.message : 'Invalid Protoface media frame';
            this.reportError(message);
          });
      };
      socket.onerror = () => {
        const error = new Error('Protoface media WebSocket failed');
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          reject(error);
        }
        this.reportError(error.message);
      };
      socket.onclose = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeout);
          reject(new Error('Protoface media WebSocket closed before becoming ready'));
        }
        this.socket = null;
        if (this.status !== 'error') {
          this.setStatus('closed');
        }
      };
    });
  }

  sendAskableAudio(base64Pcm: string, sourceSampleRate = ASKABLE_OUTPUT_SAMPLE_RATE): void {
    if (this.socket?.readyState !== WebSocket.OPEN || this.status !== 'ready') {
      return;
    }

    const sourceBytes = decodeBase64Bytes(base64Pcm);
    const pcm = resamplePcm16Mono(
      sourceBytes,
      sourceSampleRate,
      this.credentials.audioSampleRate,
    );
    this.socket.send(
      encodeProtofaceMediaRecord(
        ProtofaceMediaMessageType.Audio,
        {
          sample_rate: this.credentials.audioSampleRate,
          num_channels: 1,
          source: 'askable',
        },
        pcm,
      ),
    );
  }

  flush(): void {
    this.sendControl(ProtofaceMediaMessageType.Flush);
  }

  interrupt(): void {
    this.stopAudioPlayback();
    this.sendControl(ProtofaceMediaMessageType.Interrupt);
  }

  close(): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(encodeProtofaceMediaRecord(ProtofaceMediaMessageType.Close));
    }
    this.socket?.close();
    this.socket = null;
    this.stopAudioPlayback();
    void this.audioContext?.close();
    this.audioContext = null;
    this.setStatus('closed');
  }

  private sendControl(type: ProtofaceMediaMessageType): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(encodeProtofaceMediaRecord(type));
    }
  }

  private async handleMessage(data: unknown): Promise<ProtofaceMediaMessageType> {
    const buffer =
      data instanceof ArrayBuffer
        ? data
        : data instanceof Blob
          ? await data.arrayBuffer()
          : null;
    if (!buffer) {
      throw new Error('Protoface sent a non-binary media frame');
    }

    const record = decodeProtofaceMediaRecord(buffer);
    if (record.type === ProtofaceMediaMessageType.Video) {
      await this.drawVideoFrame(record.header, record.blob);
    } else if (record.type === ProtofaceMediaMessageType.Audio) {
      this.playAudioFrame(record.header, record.blob);
    } else if (record.type === ProtofaceMediaMessageType.Error) {
      const message =
        typeof record.header.message === 'string'
          ? record.header.message
          : 'Protoface media relay returned an error';
      throw new Error(message);
    }
    return record.type;
  }

  private async drawVideoFrame(
    header: Record<string, unknown>,
    bytes: Uint8Array,
  ): Promise<void> {
    if ((header.encoding ?? this.credentials.videoEncoding) !== 'jpeg') {
      throw new Error('The browser demo currently supports JPEG avatar frames only');
    }

    const sequence = ++this.drawSequence;
    const image = await createImageBitmap(new Blob([bytes.slice()], { type: 'image/jpeg' }));
    if (sequence !== this.drawSequence) {
      image.close();
      return;
    }

    const canvas = this.options.canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      image.close();
      return;
    }

    const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    image.close();
  }

  private playAudioFrame(header: Record<string, unknown>, bytes: Uint8Array): void {
    const context = this.audioContext;
    if (!context || this.options.playAudio === false || bytes.byteLength % 2 !== 0) {
      return;
    }

    const sampleRate =
      typeof header.sample_rate === 'number'
        ? header.sample_rate
        : this.credentials.audioSampleRate;
    const samples = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const buffer = context.createBuffer(1, bytes.byteLength / 2, sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) {
      channel[index] = samples.getInt16(index * 2, true) / 32768;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    this.nextAudioTime = Math.max(this.nextAudioTime, context.currentTime);
    source.start(this.nextAudioTime);
    this.nextAudioTime += buffer.duration;
    this.audioSources.add(source);
    source.addEventListener('ended', () => this.audioSources.delete(source));
  }

  private stopAudioPlayback(): void {
    for (const source of this.audioSources) {
      try {
        source.stop();
      } catch {
        // Source may already have ended.
      }
    }
    this.audioSources.clear();
    this.nextAudioTime = 0;
  }

  private setStatus(status: ProtofaceRelayStatus): void {
    this.status = status;
    this.options.onStatus?.(status);
  }

  private reportError(message: string): void {
    this.setStatus('error');
    this.options.onError?.(message);
  }
}
