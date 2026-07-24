/**
 * GET|POST /api/twilio/whisper-twiml (AS-W-2-6-C)
 *
 * Callee-only whisper before bridging Dial (Number url=...).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getSession } from '@/lib/websocket/session-storage';
import { buildWhisperText, escapeXml } from '@/lib/handoff/whisper';

export const runtime = 'nodejs';

const logger = createLogger('twilio-whisper-twiml');

function collectParams(request: NextRequest, form?: FormData): URLSearchParams {
  const params = new URLSearchParams(new URL(request.url).searchParams);
  if (form) {
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') params.set(key, value);
    }
  }
  return params;
}

async function buildTwiml(params: URLSearchParams): Promise<NextResponse> {
  const sessionId = params.get('sessionId') ?? params.get('session_id');
  const siteId = params.get('siteId') ?? params.get('agentId');
  let whisper = params.get('whisper')?.trim();

  if (!whisper && sessionId) {
    const session = await getSession(sessionId);
    whisper = buildWhisperText(
      session?.handoffData?.handoffSummary,
      session?.handoffData?.qualifyingResults,
    );
  }

  if (!whisper) whisper = 'Incoming transfer from the Askable voice agent.';

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">${escapeXml(whisper.slice(0, 400))}</Say>
</Response>`;

  logger.info('whisper-twiml generated', { sessionId, siteId: siteId ?? null });

  return new NextResponse(twiml, {
    status: 200,
    headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: NextRequest) {
  return buildTwiml(collectParams(request));
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    return buildTwiml(collectParams(request, form));
  } catch {
    return buildTwiml(collectParams(request));
  }
}
