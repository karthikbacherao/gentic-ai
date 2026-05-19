import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import {
  buildConferencePinPlayDigits,
  CONFERENCE_PIN_INITIAL_PAUSE_SEC,
  CONFERENCE_PIN_POST_DTMF_PAUSE_SEC,
  normalizeConferencePinInput,
} from '@/lib/twilio/conference-dtmf';

export const runtime = 'nodejs';

const logger = createLogger('twilio-ws-url');

function escapeXmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;');
}

function appendTwilioProtocolMarker(wsUrl: string): string {
  try {
    const parsed = new URL(wsUrl);
    parsed.searchParams.set('twilio', 'true');
    return parsed.toString();
  } catch {
    return wsUrl.includes('?') ? `${wsUrl}&twilio=true` : `${wsUrl}?twilio=true`;
  }
}

async function resolveWsUrl(request: NextRequest, input: URLSearchParams): Promise<{ url: string; sessionId?: string }> {
  const internalUrl = new URL(`${process.env.NEXT_PUBLIC_TWILIO_API_URL || 'https://askable.gentic.in'}/api/exotel/get-vapi-url`, request.url);
  internalUrl.searchParams.set('telephony', 'twilio');
  for (const [key, value] of input.entries()) {
    internalUrl.searchParams.set(key, value);
  }

  const response = await fetch(internalUrl.toString(), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || 'Failed to resolve websocket URL');
  }

  return payload;
}

function paramsForSessionResolution(params: URLSearchParams): URLSearchParams {
  const copy = new URLSearchParams(params);
  copy.delete('pin');
  return copy;
}

async function twimlResponse(request: NextRequest, params: URLSearchParams) {
  const callSid = params.get('CallSid');
  const from = params.get('From');

  if (!callSid || !from) {
    return NextResponse.json({ error: 'CallSid and From are required' }, { status: 400 });
  }

  const rawPin = params.get('pin');
  const normalizedPin = rawPin != null && rawPin !== '' ? normalizeConferencePinInput(rawPin) : null;

  const payload = await resolveWsUrl(request, paramsForSessionResolution(params));
  const wsUrl = appendTwilioProtocolMarker(payload.url);
  const escapedWsUrl = escapeXmlAttribute(wsUrl);

  const pinPrefix =
    normalizedPin != null
      ? `  <Pause length="${CONFERENCE_PIN_INITIAL_PAUSE_SEC}"/>
  <Play digits="${escapeXmlAttribute(buildConferencePinPlayDigits(normalizedPin))}"/>
  <Pause length="${CONFERENCE_PIN_POST_DTMF_PAUSE_SEC}"/>
`
      : '';

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
${pinPrefix}  <Connect>
    <Stream url="${escapedWsUrl}" />
  </Connect>
</Response>`;

  logger.info('Twilio stream URL generated', {
    callSid,
    from,
    sessionId: payload.sessionId,
    conferencePin: normalizedPin != null,
  });

  return new NextResponse(twiml, {
    status: 200,
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    return await twimlResponse(request, url.searchParams);
  } catch (error) {
    logger.error('Failed to serve Twilio ws URL (GET)', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const params = new URLSearchParams(new URL(request.url).searchParams);
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') {
        params.set(key, value);
      }
    }
    return await twimlResponse(request, params);
  } catch (error) {
    logger.error('Failed to serve Twilio ws URL (POST)', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
