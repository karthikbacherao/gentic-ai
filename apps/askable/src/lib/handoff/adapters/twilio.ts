import { createLogger } from '@/lib/utils/logger';
import { formatPhoneToE164 } from '@/lib/phone';
import { resolveAskablePublicBaseUrlForTwilio } from '../public-base-url';
import type {
  HandoffExecuteCallbackInput,
  HandoffExecuteResult,
  HandoffExecuteWarmTransferInput,
  HandoffTelephonyAdapter,
} from '../types';

const logger = createLogger('handoff-twilio-adapter');

function getTwilioCreds():
  | { accountSid: string; authToken: string; fromNumber: string }
  | { error: string } {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!accountSid || !authToken || !fromNumber) {
    return {
      error:
        'Twilio integration not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)',
    };
  }
  return { accountSid, authToken, fromNumber };
}

async function twilioFormPost(
  accountSid: string,
  authToken: string,
  path: string,
  params: URLSearchParams,
): Promise<{ ok: boolean; status: number; payload: Record<string, unknown>; raw: string }> {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  const raw = await res.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = { raw };
  }
  return { ok: res.ok, status: res.status, payload, raw };
}

function resolveTwimlBase(): { base: string } {
  const resolved = resolveAskablePublicBaseUrlForTwilio();
  if (resolved.skippedLocalhost) {
    logger.warn('Twilio TwiML base skipped localhost/private API_URL; using public base', {
      base: resolved.base,
      source: resolved.source,
      hint: 'Set HANDOFF_PUBLIC_BASE_URL to your public HTTPS origin (ngrok or https://askable.gentic.in)',
    });
  }
  return { base: resolved.base };
}

export const twilioHandoffAdapter: HandoffTelephonyAdapter = {
  provider: 'twilio',

  async initiateSalesCallback(input: HandoffExecuteCallbackInput): Promise<HandoffExecuteResult> {
    const creds = getTwilioCreds();
    if ('error' in creds) {
      return { ok: false, provider: 'twilio', error: creds.error };
    }

    const { base } = resolveTwimlBase();
    const customerPhone = formatPhoneToE164(input.customerPhoneE164) || input.customerPhoneE164;
    const salesPhone = formatPhoneToE164(input.salesPhoneE164) || input.salesPhoneE164;
    const twimlUrl = new URL(`${base}/api/twilio/sales-callback-twiml`);
    twimlUrl.searchParams.set('customer', customerPhone);
    if (input.sessionId) twimlUrl.searchParams.set('sessionId', input.sessionId);
    if (input.siteId) twimlUrl.searchParams.set('siteId', input.siteId);
    if (input.whisperText) twimlUrl.searchParams.set('whisper', input.whisperText.slice(0, 400));
    if (input.name) twimlUrl.searchParams.set('name', input.name.slice(0, 80));

    const params = new URLSearchParams();
    params.set('To', salesPhone);
    params.set('From', creds.fromNumber);
    params.set('Url', twimlUrl.toString());
    params.set('Method', 'POST');

    try {
      const result = await twilioFormPost(creds.accountSid, creds.authToken, 'Calls.json', params);
      const sid = typeof result.payload.sid === 'string' ? result.payload.sid : undefined;
      if (!result.ok) {
        logger.error('Twilio sales callback create failed', {
          status: result.status,
          payload: result.payload,
          twimlUrl: twimlUrl.toString(),
        });
        return {
          ok: false,
          provider: 'twilio',
          providerRef: sid,
          error:
            (typeof result.payload.message === 'string' && result.payload.message) ||
            `Twilio API error HTTP ${result.status}`,
        };
      }
      logger.info('Twilio sales callback initiated', {
        callSid: sid,
        salesPhone: salesPhone.slice(0, 6) + '…',
        customerPhone: customerPhone.slice(0, 6) + '…',
        twimlBase: base,
      });
      return { ok: true, provider: 'twilio', providerRef: sid };
    } catch (error) {
      return {
        ok: false,
        provider: 'twilio',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },

  async executeWarmTransfer(input: HandoffExecuteWarmTransferInput): Promise<HandoffExecuteResult> {
    const creds = getTwilioCreds();
    if ('error' in creds) {
      return { ok: false, provider: 'twilio', error: creds.error };
    }

    const { base } = resolveTwimlBase();
    const twimlUrl = new URL(`${base}/api/twilio/handoff-twiml`);
    twimlUrl.searchParams.set('sessionId', input.sessionId);
    twimlUrl.searchParams.set('siteId', input.siteId);

    const params = new URLSearchParams();
    params.set('Url', twimlUrl.toString());
    params.set('Method', 'POST');

    try {
      const result = await twilioFormPost(
        creds.accountSid,
        creds.authToken,
        `Calls/${encodeURIComponent(input.callSid)}.json`,
        params,
      );
      if (!result.ok) {
        logger.error('Twilio warm transfer Call Update failed', {
          status: result.status,
          callSid: input.callSid,
          payload: result.payload,
          twimlUrl: twimlUrl.toString(),
        });
        return {
          ok: false,
          provider: 'twilio',
          providerRef: input.callSid,
          error:
            (typeof result.payload.message === 'string' && result.payload.message) ||
            `Twilio Call Update failed HTTP ${result.status}`,
        };
      }
      logger.info('Twilio warm transfer Call Update succeeded', {
        callSid: input.callSid,
        siteId: input.siteId,
        sessionId: input.sessionId,
        twimlBase: base,
      });
      return { ok: true, provider: 'twilio', providerRef: input.callSid };
    } catch (error) {
      return {
        ok: false,
        provider: 'twilio',
        providerRef: input.callSid,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
