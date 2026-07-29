/**
 * Unit tests: Twilio handoff adapter (mocked Twilio REST).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const fetchMock = vi.fn();

describe('twilioHandoffAdapter', () => {
  const prev = {
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
    TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER,
    HANDOFF_PUBLIC_BASE_URL: process.env.HANDOFF_PUBLIC_BASE_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    API_URL: process.env.API_URL,
  };

  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    process.env.TWILIO_ACCOUNT_SID = 'ACtestsid';
    process.env.TWILIO_AUTH_TOKEN = 'testtoken';
    process.env.TWILIO_FROM_NUMBER = '+15551234567';
    process.env.HANDOFF_PUBLIC_BASE_URL = 'https://askable.gentic.in';
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.API_URL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const [k, v] of Object.entries(prev)) {
      if (v !== undefined) process.env[k] = v;
      else delete process.env[k];
    }
  });

  it('initiateSalesCallback POSTs Calls.json with public TwiML Url', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      text: async () => JSON.stringify({ sid: 'CAcallback1' }),
    });

    const { twilioHandoffAdapter } = await import('@/lib/handoff/adapters/twilio');
    const result = await twilioHandoffAdapter.initiateSalesCallback({
      customerPhoneE164: '+917259683557',
      salesPhoneE164: '+918197991999',
      sessionId: 'sess-1',
      siteId: 'askable-homepage',
      whisperText: 'New lead',
      name: 'Karthik',
    });

    expect(result.ok).toBe(true);
    expect(result.providerRef).toBe('CAcallback1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/Accounts/ACtestsid/Calls.json');
    expect(init.method).toBe('POST');
    const body = new URLSearchParams(init.body as string);
    expect(body.get('To')).toBe('+918197991999');
    expect(body.get('From')).toBe('+15551234567');
    const twimlUrl = body.get('Url') || '';
    expect(twimlUrl).toContain('https://askable.gentic.in/api/twilio/sales-callback-twiml');
    expect(twimlUrl).toContain('customer=%2B917259683557');
    expect(twimlUrl).not.toContain('localhost');
  });

  it('executeWarmTransfer updates Call with handoff-twiml Url', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ sid: 'CAcall1', status: 'in-progress' }),
    });

    const { twilioHandoffAdapter } = await import('@/lib/handoff/adapters/twilio');
    const result = await twilioHandoffAdapter.executeWarmTransfer!({
      callSid: 'CAcall1',
      sessionId: 'sess-2',
      siteId: 'askable-homepage',
      salesPhoneE164: '+918197991999',
      whisperText: 'Transfer',
    });

    expect(result.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/Calls/CAcall1.json');
    const body = new URLSearchParams(init.body as string);
    expect(body.get('Url')).toContain('/api/twilio/handoff-twiml');
    expect(body.get('Url')).toContain('sessionId=sess-2');
  });

  it('returns error when Twilio credentials missing', async () => {
    delete process.env.TWILIO_ACCOUNT_SID;
    const { twilioHandoffAdapter } = await import('@/lib/handoff/adapters/twilio');
    const result = await twilioHandoffAdapter.initiateSalesCallback({
      customerPhoneE164: '+917259683557',
      salesPhoneE164: '+918197991999',
    });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not configured/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns Twilio API error message on failure', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      text: async () =>
        JSON.stringify({
          code: 21205,
          message: 'Url is not a valid URL: http://localhost:3000/...',
        }),
    });

    const { twilioHandoffAdapter } = await import('@/lib/handoff/adapters/twilio');
    const result = await twilioHandoffAdapter.initiateSalesCallback({
      customerPhoneE164: '+917259683557',
      salesPhoneE164: '+918197991999',
    });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/Url is not a valid URL/);
  });
});
