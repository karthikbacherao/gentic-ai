import { createLogger } from '@/lib/utils/logger';
import { formatPhoneToE164 } from '@/lib/phone';
import type { HandoffExecuteCallbackInput, HandoffExecuteResult, HandoffTelephonyAdapter } from '../types';

const logger = createLogger('handoff-exotel-adapter');

async function callExotelConnect(
  customerPhone: string,
  salesPhone: string,
): Promise<HandoffExecuteResult> {
  const subdomain = process.env.EXOTEL_SUBDOMAIN;
  const accountSid = process.env.EXOTEL_ACCOUNT_SID;
  const apiKey = process.env.EXOTEL_API_KEY;
  const apiToken = process.env.EXOTEL_API_TOKEN;
  const callerId = process.env.EXOTEL_CALLER_ID;

  if (!subdomain || !accountSid || !apiKey || !apiToken || !callerId) {
    return {
      ok: false,
      provider: 'exotel',
      error:
        'Exotel integration not configured (EXOTEL_SUBDOMAIN, EXOTEL_ACCOUNT_SID, EXOTEL_API_KEY, EXOTEL_API_TOKEN, EXOTEL_CALLER_ID)',
    };
  }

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
  let data: { CallSid?: string; RestResponse?: { CallSid?: string }; ErrorMessage?: string; message?: string } =
    {};
  try {
    data = JSON.parse(text);
  } catch {
    logger.warn('Exotel connect non-JSON response', { status: res.status, text: text.slice(0, 200) });
  }

  const callSid = data.CallSid ?? data.RestResponse?.CallSid;
  if (!res.ok) {
    return {
      ok: false,
      provider: 'exotel',
      providerRef: callSid,
      error: data.ErrorMessage ?? data.message ?? `Exotel API error HTTP ${res.status}`,
    };
  }

  return { ok: true, provider: 'exotel', providerRef: callSid };
}

export const exotelHandoffAdapter: HandoffTelephonyAdapter = {
  provider: 'exotel',
  async initiateSalesCallback(input: HandoffExecuteCallbackInput): Promise<HandoffExecuteResult> {
    const customerPhone = formatPhoneToE164(input.customerPhoneE164) || input.customerPhoneE164;
    const salesPhone = formatPhoneToE164(input.salesPhoneE164) || input.salesPhoneE164;
    try {
      return await callExotelConnect(customerPhone, salesPhone);
    } catch (error) {
      return {
        ok: false,
        provider: 'exotel',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
  // Warm transfer is Exotel-flow driven via GET /api/exotel/handoff-config (no Call Update).
};
