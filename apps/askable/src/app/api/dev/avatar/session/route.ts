/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/api/dev/avatar/session
 *
 * Dev-only Protoface Pipecat session mint/end for Askable Avatars preview.
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PROTOFACE_API_URL = 'https://api.protoface.com';
const DEFAULT_MAX_DURATION_SECONDS = 300;
const AVATAR_ID_PATTERN = /^av_[A-Za-z0-9_-]+$/;
const SESSION_ID_PATTERN = /^sess_[A-Za-z0-9_-]+$/;

type ProtofaceErrorEnvelope = {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
  };
};

function isDemoEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.ENABLE_PROTOFACE_DEV_DEMO === 'true'
  );
}

function unavailableResponse() {
  return NextResponse.json({ error: 'Protoface dev demo is not enabled' }, { status: 404 });
}

function getApiKey(): string | null {
  return process.env.PROTOFACE_API_KEY?.trim() || null;
}

async function readResponse(response: Response): Promise<Record<string, unknown>> {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

function upstreamError(response: Response, payload: Record<string, unknown>) {
  const envelope = payload as ProtofaceErrorEnvelope;
  return NextResponse.json(
    {
      error: envelope.error?.message || 'Protoface request failed',
      code: envelope.error?.code,
      requestId: envelope.error?.request_id,
    },
    { status: response.status },
  );
}

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return unavailableResponse();

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: 'PROTOFACE_API_KEY is not configured' }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    avatarId?: unknown;
    agentId?: unknown;
    maxDurationSeconds?: unknown;
  };
  // Phase A: always prefer the shared default avatar; agent-level avatar config comes later.
  const defaultAvatarId = process.env.PROTOFACE_DEFAULT_AVATAR_ID?.trim() || '';
  const requestedAvatarId = typeof body.avatarId === 'string' ? body.avatarId.trim() : '';
  const avatarId = AVATAR_ID_PATTERN.test(defaultAvatarId)
    ? defaultAvatarId
    : requestedAvatarId;
  if (!AVATAR_ID_PATTERN.test(avatarId)) {
    return NextResponse.json(
      { error: 'PROTOFACE_DEFAULT_AVATAR_ID is missing or invalid' },
      { status: 503 },
    );
  }

  const agentId =
    typeof body.agentId === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/.test(body.agentId.trim())
      ? body.agentId.trim()
      : 'askable-sales';

  const requestedDuration =
    typeof body.maxDurationSeconds === 'number' && Number.isFinite(body.maxDurationSeconds)
      ? Math.round(body.maxDurationSeconds)
      : DEFAULT_MAX_DURATION_SECONDS;
  const maxDurationSeconds = Math.max(30, Math.min(600, requestedDuration));

  const response = await fetch(`${PROTOFACE_API_URL}/v1/pipecat/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      avatar_id: avatarId,
      relay_mode: 'websocket',
      max_duration_seconds: maxDurationSeconds,
      metadata: {
        integration: 'askable-dev-avatar',
        agent_id: agentId,
      },
    }),
    cache: 'no-store',
  });
  const payload = await readResponse(response);
  if (!response.ok) {
    return upstreamError(response, payload);
  }

  const session = payload.session as Record<string, unknown> | undefined;
  const relay = payload.relay as Record<string, unknown> | undefined;
  if (
    !session ||
    !relay ||
    typeof session.id !== 'string' ||
    typeof relay.media_url !== 'string' ||
    typeof relay.media_token !== 'string'
  ) {
    return NextResponse.json({ error: 'Protoface returned an invalid relay response' }, { status: 502 });
  }

  return NextResponse.json(
    {
      sessionId: session.id,
      mediaUrl: relay.media_url,
      mediaToken: relay.media_token,
      protocol:
        typeof relay.protocol === 'string' ? relay.protocol : 'protoface.pipecat.media.v1',
      audioSampleRate:
        typeof relay.audio_sample_rate === 'number' ? relay.audio_sample_rate : 16_000,
      videoEncoding: relay.video_encoding === 'rgb24' ? 'rgb24' : 'jpeg',
      supportsAudioOutput: relay.supports_audio_output === true,
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function DELETE(request: NextRequest) {
  if (!isDemoEnabled()) return unavailableResponse();

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: 'PROTOFACE_API_KEY is not configured' }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as { sessionId?: unknown };
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
  if (!SESSION_ID_PATTERN.test(sessionId)) {
    return NextResponse.json({ error: 'A valid Protoface sessionId is required' }, { status: 400 });
  }

  const response = await fetch(
    `${PROTOFACE_API_URL}/v1/sessions/${encodeURIComponent(sessionId)}/end`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    },
  );
  const payload = await readResponse(response);
  if (!response.ok) {
    return upstreamError(response, payload);
  }

  return NextResponse.json({ sessionId, status: payload.status ?? 'ending' });
}
