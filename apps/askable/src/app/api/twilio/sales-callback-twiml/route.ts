/**
 * GET|POST /api/twilio/sales-callback-twiml (AS-W-2-6-C)
 *
 * TwiML for website callback: whisper to sales agent, then Dial customer.
 * Invoked when Twilio answers the outbound call to the handoff (sales) number.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { formatPhoneToE164 } from '@/lib/phone';
import { escapeXml } from '@/lib/handoff/whisper';

export const runtime = 'nodejs';

const logger = createLogger('twilio-sales-callback-twiml');

function collectParams(request: NextRequest, form?: FormData): URLSearchParams {
  const params = new URLSearchParams(new URL(request.url).searchParams);
  if (form) {
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') params.set(key, value);
    }
  }
  return params;
}

function buildTwiml(params: URLSearchParams): NextResponse {
  const customerRaw = params.get('customer') ?? params.get('Customer');
  const customer = customerRaw ? formatPhoneToE164(customerRaw) || customerRaw : '';
  const whisper =
    params.get('whisper')?.trim() ||
    'New Askable lead requesting a callback. Connecting you to the visitor now.';
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();

  if (!customer) {
    logger.warn('sales-callback-twiml missing customer');
    const empty = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">Sorry, the visitor phone number is missing. Goodbye.</Say>
  <Hangup/>
</Response>`;
    return new NextResponse(empty, {
      status: 200,
      headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const dialAttrs = fromNumber ? ` callerId="${escapeXml(fromNumber)}"` : '';
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">${escapeXml(whisper.slice(0, 400))}</Say>
  <Dial${dialAttrs}>
    <Number>${escapeXml(customer)}</Number>
  </Dial>
</Response>`;

  logger.info('sales-callback-twiml generated', {
    customer: customer.slice(0, 6) + '…',
    sessionId: params.get('sessionId'),
    siteId: params.get('siteId'),
  });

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
