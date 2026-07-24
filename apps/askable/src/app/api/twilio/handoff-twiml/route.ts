/**
 * GET|POST /api/twilio/handoff-twiml (AS-W-2-6-C)
 *
 * Session-outcome TwiML after Media Stream Call Update (Twilio analog of Exotel handoff-config).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import { getSession } from '@/lib/websocket/session-storage';
import { isHandoffEnabledForAgent, resolveHandoffConfigFromAgent } from '@/lib/handoff/enable';
import { escapeXml } from '@/lib/handoff/whisper';
import { getAskablePublicBaseUrl } from '@/lib/handoff/public-base-url';
import { formatPhoneToE164 } from '@/lib/phone';

export const runtime = 'nodejs';

const logger = createLogger('twilio-handoff-twiml');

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

  const xml = (body: string) =>
    new NextResponse(body, {
      status: 200,
      headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' },
    });

  if (!siteId) {
    logger.warn('handoff-twiml missing siteId');
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">Transfer is not configured. Goodbye.</Say>
  <Hangup/>
</Response>`);
  }

  const agentConfig = await getAgentConfigBySiteId(siteId);
  if (!agentConfig || !isHandoffEnabledForAgent(agentConfig)) {
    logger.warn('handoff-twiml handoff not enabled', { siteId });
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Hangup/>
</Response>`);
  }

  const handoffConfig = resolveHandoffConfigFromAgent(agentConfig);
  const phoneRaw = handoffConfig?.handoffPhoneNumbers?.[0];
  if (!phoneRaw) {
    logger.warn('handoff-twiml no phone numbers', { siteId });
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Hangup/>
</Response>`);
  }
  const handoffNumber = formatPhoneToE164(phoneRaw) || phoneRaw;

  let outcome: 'handoff' | 'no_handoff' | undefined;
  if (sessionId) {
    const session = await getSession(sessionId);
    outcome = session?.handoffData?.outcome;
  }

  if (outcome === 'no_handoff') {
    logger.info('handoff-twiml no_handoff', { siteId, sessionId });
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Hangup/>
</Response>`);
  }

  const base = getAskablePublicBaseUrl();
  const whisperUrl = new URL(`${base}/api/twilio/whisper-twiml`);
  if (sessionId) whisperUrl.searchParams.set('sessionId', sessionId);
  whisperUrl.searchParams.set('siteId', siteId);

  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  const dialAttrs = fromNumber ? ` callerId="${escapeXml(fromNumber)}"` : '';

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial${dialAttrs}>
    <Number url="${escapeXml(whisperUrl.toString())}">${escapeXml(handoffNumber)}</Number>
  </Dial>
</Response>`;

  logger.info('handoff-twiml dial', {
    siteId,
    sessionId: sessionId ?? null,
    handoffNumber: handoffNumber.slice(0, 6) + '…',
  });

  return xml(twiml);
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
