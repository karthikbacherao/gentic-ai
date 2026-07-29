/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DELETE, POST } from '@/app/api/dev/avatar/session/route';

function request(body: unknown) {
  return {
    json: vi.fn().mockResolvedValue(body),
  } as any;
}

describe('Protoface dev avatar session route', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      PROTOFACE_API_KEY: 'sk_live_test',
      PROTOFACE_DEFAULT_AVATAR_ID: 'av_stock_001',
    };
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects when the default avatar env is missing', async () => {
    delete process.env.PROTOFACE_DEFAULT_AVATAR_ID;

    const response = await POST(request({ agentId: 'askable-sales' }));

    expect(response.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('creates a short-lived Pipecat websocket relay session with the default avatar', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          session: { id: 'sess_123' },
          relay: {
            media_url: 'wss://api.protoface.com/media',
            media_token: 'short-token',
            protocol: 'protoface.pipecat.media.v1',
            audio_sample_rate: 16_000,
            video_encoding: 'jpeg',
            supports_audio_output: true,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const response = await POST(request({ agentId: 'askable-sales' }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      sessionId: 'sess_123',
      mediaToken: 'short-token',
      audioSampleRate: 16_000,
      videoEncoding: 'jpeg',
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.protoface.com/v1/pipecat/sessions',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"avatar_id":"av_stock_001"'),
      }),
    );
    expect(fetch).toHaveBeenCalledWith(
      'https://api.protoface.com/v1/pipecat/sessions',
      expect.objectContaining({
        body: expect.stringContaining('"agent_id":"askable-sales"'),
      }),
    );
  });

  it('ends the underlying Protoface session', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ status: 'ending' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const response = await DELETE(request({ sessionId: 'sess_123' }));

    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(
      'https://api.protoface.com/v1/sessions/sess_123/end',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
