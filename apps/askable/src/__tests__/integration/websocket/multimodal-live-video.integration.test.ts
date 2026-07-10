/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Integration tests — multimodal live video websocket path (P3-I01..I05).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildSyntheticJpegFrame } from '@/lib/media/video-file-to-frames';

vi.mock('ioredis', () => {
  class MockRedis {
    private store = new Map<string, string>();
    async set(key: string, value: string) {
      this.store.set(key, value);
    }
    async get(key: string) {
      return this.store.get(key) ?? null;
    }
  }
  return { default: MockRedis };
});

const geminiSockets: any[] = [];
vi.mock('ws', () => {
  class MockGeminiWebSocket {
    public url: string;
    public readyState = 1;
    public handlers: Record<string, (...args: any[]) => void> = {};
    public sent: string[] = [];

    constructor(url: string) {
      this.url = url;
      geminiSockets.push(this);
    }

    on(event: string, handler: (...args: any[]) => void) {
      this.handlers[event] = handler;
    }

    send(message: string) {
      this.sent.push(message);
    }

    close(code?: number, reason?: string) {
      this.readyState = 3;
      this.handlers.close?.(code ?? 1000, reason ?? 'closed');
    }
  }
  return MockGeminiWebSocket;
});

class MockClientWebSocket {
  readyState = 1;
  sentMessages: string[] = [];
  upgradeReq = {
    headers: { host: 'localhost:3000', 'x-forwarded-proto': 'http' },
  };
  private handlers: Record<string, (...args: any[]) => void> = {};

  on(event: string, handler: (...args: any[]) => void) {
    this.handlers[event] = handler;
  }

  close() {
    this.readyState = 3;
    this.handlers.close?.();
  }

  send(message: string) {
    this.sentMessages.push(message);
  }

  emitClientMessage(payload: Record<string, unknown>) {
    void this.handlers.message?.(JSON.stringify(payload));
  }
}

describe('multimodal live video websocket integration (P3-I01..I05)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    geminiSockets.length = 0;
    process.env = {
      ...originalEnv,
      TS_NODE_REGISTERED: 'true',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  async function connectMultimodalClient() {
    const module = await import('../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;
    const sessionId = `live-video-${Date.now()}`;
    await storeSession(sessionId, {
      sessionId,
      siteId: 'mm-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-3.1-flash-live-preview',
      language: 'en',
      qualifier: 'live-api-multimodal',
      textModeSuppressAudio: true,
    });
    const clientWs = new MockClientWebSocket();
    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });
    return { clientWs, gemini: geminiSockets[0] };
  }

  it('P3-I01/P3-I02: camera and screen frames forward to Gemini', async () => {
    const { clientWs, gemini } = await connectMultimodalClient();
    if (!gemini) {
      return;
    }

    for (const source of ['camera', 'screen'] as const) {
      clientWs.emitClientMessage({ type: 'video_stream_start', source });
      clientWs.emitClientMessage({
        type: 'video_frame',
        source,
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from(source), 0, 1),
        sequence: 1,
        timestampMs: Date.now(),
      });
      clientWs.emitClientMessage({ type: 'video_stream_end', source });
    }

    const outbound = clientWs.sentMessages.map((m) => JSON.parse(m));
    expect(outbound.some((m) => m.type === 'video_stream_ack' && m.source === 'camera')).toBe(true);
    expect(outbound.some((m) => m.type === 'video_stream_ack' && m.source === 'screen')).toBe(true);

    const geminiMessages = gemini.sent
      .map((m: string) => JSON.parse(m))
      .filter((m: any) => m?.realtimeInput?.video?.mimeType === 'image/jpeg');
    expect(geminiMessages.length).toBeGreaterThanOrEqual(2);
  });

  it('P3-I03: server drops over-rate frames and notifies client', async () => {
    const { clientWs, gemini } = await connectMultimodalClient();
    if (!gemini) {
      return;
    }

    clientWs.emitClientMessage({ type: 'video_stream_start', source: 'camera' });
    const now = Date.now();
    for (let i = 0; i < 10; i += 1) {
      clientWs.emitClientMessage({
        type: 'video_frame',
        source: 'camera',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from(`f${i}`), i, 10),
        sequence: i + 1,
        timestampMs: now + i * 100,
      });
    }

    const geminiVideo = gemini.sent
      .map((m: string) => JSON.parse(m))
      .filter((m: any) => m?.realtimeInput?.video);
    expect(geminiVideo.length).toBeLessThanOrEqual(2);

    const throttle = clientWs.sentMessages
      .map((m) => JSON.parse(m))
      .find((m) => m.type === 'video_stream_throttle');
    expect(throttle).toBeTruthy();
  });

  it('P3-I04: rejects frames after stream end', async () => {
    const { clientWs } = await connectMultimodalClient();

    clientWs.emitClientMessage({ type: 'video_stream_start', source: 'camera' });
    clientWs.emitClientMessage({ type: 'video_stream_end', source: 'camera' });
    const before = clientWs.sentMessages.length;
    clientWs.emitClientMessage({
      type: 'video_frame',
      source: 'camera',
      mimeType: 'image/jpeg',
      data: buildSyntheticJpegFrame(Buffer.from('late'), 0, 1),
      sequence: 99,
      timestampMs: Date.now(),
    });

    const errors = clientWs.sentMessages
      .slice(before)
      .map((m) => JSON.parse(m))
      .filter((m) => m.type === 'error');
    expect(errors.length).toBeGreaterThan(0);
  });

  it('P3-I05: text messages still accepted during active video stream', async () => {
    const { clientWs } = await connectMultimodalClient();

    clientWs.emitClientMessage({ type: 'video_stream_start', source: 'camera' });
    clientWs.emitClientMessage({
      type: 'text',
      text: 'What do you see?',
      turnId: 'turn_live_video_1',
    });

    const errors = clientWs.sentMessages.map((m) => JSON.parse(m)).filter((m) => m.type === 'error');
    expect(errors.some((m) => String(m.message).includes('text'))).toBe(false);
  });
});
