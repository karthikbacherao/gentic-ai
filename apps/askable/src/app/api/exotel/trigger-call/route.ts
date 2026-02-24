/**
 * POST /api/exotel/trigger-call (AS-W-2-6)
 *
 * Initiates an Exotel call that connects the sales agent (From) to the customer (To).
 * Called by the sales-handoff workflow when a website visitor requests a callback.
 *
 * Env: EXOTEL_SUBDOMAIN, EXOTEL_ACCOUNT_SID, EXOTEL_API_KEY, EXOTEL_API_TOKEN, EXOTEL_CALLER_ID (virtual number).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { formatPhoneToE164 } from '@/lib/phone';

export const runtime = 'nodejs';

const logger = createLogger('exotel-trigger-call');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerPhone: rawCustomerPhone, salesPhone: rawSalesPhone, tenantId, userId, context } = body;

    if (!rawCustomerPhone || !rawSalesPhone) {
      return NextResponse.json(
        { error: 'customerPhone and salesPhone are required' },
        { status: 400 }
      );
    }

    const customerPhone = formatPhoneToE164(rawCustomerPhone) || rawCustomerPhone;
    const salesPhone = formatPhoneToE164(rawSalesPhone) || rawSalesPhone;

    const subdomain = process.env.EXOTEL_SUBDOMAIN;
    const accountSid = process.env.EXOTEL_ACCOUNT_SID;
    const apiKey = process.env.EXOTEL_API_KEY;
    const apiToken = process.env.EXOTEL_API_TOKEN;
    const callerId = process.env.EXOTEL_CALLER_ID;

    if (!subdomain || !accountSid || !apiKey || !apiToken || !callerId) {
      logger.warn('Exotel trigger-call: missing env config', {
        hasSubdomain: !!subdomain,
        hasAccountSid: !!accountSid,
        hasApiKey: !!apiKey,
        hasApiToken: !!apiToken,
        hasCallerId: !!callerId,
      });
      return NextResponse.json(
        {
          error: 'Exotel integration not configured',
          message: 'Set EXOTEL_SUBDOMAIN, EXOTEL_ACCOUNT_SID, EXOTEL_API_KEY, EXOTEL_API_TOKEN, EXOTEL_CALLER_ID',
        },
        { status: 501 }
      );
    }

    // Exotel Connect: call From (agent) first, then connect To (customer). So From = sales, To = customer.
    const baseUrl = subdomain.startsWith('http') ? subdomain : `https://${subdomain}`;
    const connectUrl = `${baseUrl.replace(/\/$/, '')}/v1/Accounts/${accountSid}/Calls/connect`;
    const auth = Buffer.from(`${apiKey}:${apiToken}`).toString('base64');

    const params = new URLSearchParams();
    params.set('From', salesPhone);
    params.set('To', customerPhone);
    params.set('CallerId', callerId);
    params.set('CallType', 'trans');

    const res = await fetch(connectUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const text = await res.text();
    let data: { CallSid?: string; RestResponse?: { CallSid?: string }; [key: string]: unknown } = {};
    try {
      data = JSON.parse(text);
    } catch {
      logger.warn('Exotel trigger-call: non-JSON response', { status: res.status, text: text.slice(0, 200) });
    }

    const callSid = data.CallSid ?? data.RestResponse?.CallSid;

    if (!res.ok) {
      logger.error('Exotel trigger-call failed', {
        status: res.status,
        customerPhone,
        salesPhone,
        response: text.slice(0, 500),
      });
      return NextResponse.json(
        { error: data.ErrorMessage ?? data.message ?? 'Exotel API error', callId: callSid },
        { status: res.status >= 400 && res.status < 600 ? res.status : 502 }
      );
    }

    logger.info('Exotel trigger-call succeeded', {
      callSid,
      customerPhone,
      salesPhone,
      tenantId,
    });
    return NextResponse.json({ callId: callSid, call_sid: callSid });
  } catch (error) {
    logger.error('Exotel trigger-call error', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
