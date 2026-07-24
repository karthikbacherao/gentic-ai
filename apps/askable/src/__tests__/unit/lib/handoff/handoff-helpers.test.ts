import { describe, expect, it } from 'vitest';
import { buildWhisperText } from '@/lib/handoff/whisper';
import { isHandoffEnabled, resolveCallbackTelephonyProvider, resolveHandoffConfig } from '@/lib/handoff/enable';
import { buildHandoffPromptBlock } from '@/lib/handoff/prompt';
import { parseAndNormalizeHandoffConfig } from '@/lib/handoff/persist-config';

describe('handoff enable helpers', () => {
  it('enables from top-level flag + phones', () => {
    expect(
      isHandoffEnabled({
        enableHandoff: true,
        handoffConfig: { handoffPhoneNumbers: ['+918197991999'] },
      }),
    ).toBe(true);
  });

  it('enables from PreSales transferConfig alone', () => {
    expect(
      isHandoffEnabled({
        enableHandoff: false,
        preSalesConfig: {
          outcomes: ['transfer_to_agent'],
          transferConfig: { handoffPhoneNumbers: ['+918197991999'] },
        },
      }),
    ).toBe(true);
  });

  it('resolves handoffConfig from PreSales when top-level missing phones', () => {
    const cfg = resolveHandoffConfig({
      enableHandoff: false,
      preSalesConfig: {
        outcomes: ['transfer_to_agent'],
        transferConfig: { handoffPhoneNumbers: ['+19197609669'], qualificationConfig: { guidelines: 'x' } },
      },
    });
    expect(cfg?.handoffPhoneNumbers?.[0]).toBe('+19197609669');
  });

  it('defaults callback provider to twilio when Twilio creds exist or neither exists', () => {
    const prevDefault = process.env.HANDOFF_DEFAULT_PROVIDER;
    const prevTwilio = {
      sid: process.env.TWILIO_ACCOUNT_SID,
      token: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_FROM_NUMBER,
    };
    const prevExotel = {
      sub: process.env.EXOTEL_SUBDOMAIN,
      sid: process.env.EXOTEL_ACCOUNT_SID,
      key: process.env.EXOTEL_API_KEY,
      token: process.env.EXOTEL_API_TOKEN,
      caller: process.env.EXOTEL_CALLER_ID,
    };

    delete process.env.HANDOFF_DEFAULT_PROVIDER;
    delete process.env.EXOTEL_SUBDOMAIN;
    delete process.env.EXOTEL_ACCOUNT_SID;
    delete process.env.EXOTEL_API_KEY;
    delete process.env.EXOTEL_API_TOKEN;
    delete process.env.EXOTEL_CALLER_ID;
    process.env.TWILIO_ACCOUNT_SID = 'ACtest';
    process.env.TWILIO_AUTH_TOKEN = 'token';
    process.env.TWILIO_FROM_NUMBER = '+15551234567';

    expect(resolveCallbackTelephonyProvider({ telephonyProvider: 'auto' })).toBe('twilio');
    expect(resolveCallbackTelephonyProvider(undefined)).toBe('twilio');
    expect(resolveCallbackTelephonyProvider({ telephonyProvider: 'exotel' })).toBe('exotel');

    if (prevDefault !== undefined) process.env.HANDOFF_DEFAULT_PROVIDER = prevDefault;
    else delete process.env.HANDOFF_DEFAULT_PROVIDER;
    for (const [k, v] of Object.entries({
      TWILIO_ACCOUNT_SID: prevTwilio.sid,
      TWILIO_AUTH_TOKEN: prevTwilio.token,
      TWILIO_FROM_NUMBER: prevTwilio.from,
      EXOTEL_SUBDOMAIN: prevExotel.sub,
      EXOTEL_ACCOUNT_SID: prevExotel.sid,
      EXOTEL_API_KEY: prevExotel.key,
      EXOTEL_API_TOKEN: prevExotel.token,
      EXOTEL_CALLER_ID: prevExotel.caller,
    })) {
      if (v !== undefined) process.env[k] = v;
      else delete process.env[k];
    }
  });
});

describe('whisper + prompt', () => {
  it('builds whisper from summary and qualifying results', () => {
    const text = buildWhisperText('Interested in demo', { budget: '10k', timeline: 'asap' });
    expect(text).toContain('Interested in demo');
    expect(text).toContain('budget: 10k');
  });

  it('includes [HANDOFF] block', () => {
    const block = buildHandoffPromptBlock({
      handoffPhoneNumbers: ['+918197991999'],
      qualificationConfig: { guidelines: 'Escalate when frustrated.', questions: ['Need?'] },
    });
    expect(block).toContain('[HANDOFF]');
    expect(block).toContain('Escalate when frustrated');
    expect(block).toContain('Need?');
  });
});

describe('persist-config', () => {
  it('maps agentUx.handoffEnabled to enableHandoff and defaults provider to twilio', () => {
    const parsed = parseAndNormalizeHandoffConfig({
      agentUx: { handoffEnabled: true, handoffPhoneNumbers: ['8197991999'] },
    });
    expect(parsed.enableHandoff).toBe(true);
    expect(parsed.handoffConfig?.telephonyProvider).toBe('twilio');
    expect((parsed.handoffConfig?.handoffPhoneNumbers as string[])[0]).toMatch(/^\+91/);
  });
});
