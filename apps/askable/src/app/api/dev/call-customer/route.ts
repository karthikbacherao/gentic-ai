/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/api/dev/call-customer
 *
 * Dev-only: bridge a two-party Twilio call (agent phone first, then Dial customer).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { formatPhoneToE164 } from '@/lib/phone';
import { twilioHandoffAdapter } from '@/lib/handoff/adapters/twilio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('dev-call-customer');

/** Fixed agent/dev phone for this debug page. */
const DEV_AGENT_PHONE_E164 = '+918197991999';

function isDevCallEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.ENABLE_DEV_CALL_CUSTOMER === 'true'
  );
}

export async function POST(request: NextRequest) {
  if (!isDevCallEnabled()) {
    return NextResponse.json({ error: 'Dev call-customer is not enabled' }, { status: 404 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      customerPhone?: unknown;
      whisper?: unknown;
    };

    const customerRaw =
      typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    if (!customerRaw) {
      return NextResponse.json({ error: 'customerPhone is required' }, { status: 400 });
    }

    const customerPhoneE164 = formatPhoneToE164(customerRaw) || customerRaw;
    if (!customerPhoneE164.startsWith('+') || customerPhoneE164.replace(/\D/g, '').length < 10) {
      return NextResponse.json(
        { error: 'customerPhone must be a valid E.164 phone number' },
        { status: 400 },
      );
    }

    const whisperText =
      (typeof body.whisper === 'string' && body.whisper.trim()) ||
      'Dev call-customer test. Connecting you to the customer now.';

    const result = await twilioHandoffAdapter.initiateSalesCallback({
      salesPhoneE164: DEV_AGENT_PHONE_E164,
      customerPhoneE164,
      whisperText,
    });

    if (!result.ok) {
      logger.error('Dev call-customer failed', {
        error: result.error,
        customerPhone: customerPhoneE164.slice(0, 6) + '…',
      });
      return NextResponse.json(
        { error: result.error || 'Failed to initiate call', provider: result.provider },
        { status: 502 },
      );
    }

    logger.info('Dev call-customer initiated', {
      callSid: result.providerRef,
      agentPhone: DEV_AGENT_PHONE_E164.slice(0, 6) + '…',
      customerPhone: customerPhoneE164.slice(0, 6) + '…',
    });

    return NextResponse.json({
      ok: true,
      provider: result.provider,
      callSid: result.providerRef,
      agentPhone: DEV_AGENT_PHONE_E164,
      customerPhone: customerPhoneE164,
    });
  } catch (error) {
    logger.error('Dev call-customer exception', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' },
      { status: 500 },
    );
  }
}
