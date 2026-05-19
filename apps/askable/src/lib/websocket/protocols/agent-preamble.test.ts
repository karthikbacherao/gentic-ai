import {
  prepareAgentPreamblePcm,
  resolveBusinessLinePhone,
  resolvePreambleVariant,
  variantFromPhoneNumber,
} from './agent-preamble';

describe('agent-preamble', () => {
  const env = process.env;

  beforeEach(() => {
    process.env = { ...env };
    delete process.env.TELEPHONY_PREAMBLE_VARIANT;
    delete process.env.TELEPHONY_PREAMBLE_PHONE_RULES;
    delete process.env.TELEPHONY_PREAMBLE_EXOTEL_DEFAULT;
    delete process.env.TELEPHONY_PREAMBLE_TWILIO_DEFAULT;
  });

  afterAll(() => {
    process.env = env;
  });

  it('defaults exotel to indian-english and twilio to us-english', () => {
    expect(resolvePreambleVariant({ provider: 'exotel' })).toBe('indian-english');
    expect(resolvePreambleVariant({ provider: 'twilio' })).toBe('us-english');
  });

  it('maps +91 business line to indian-english for twilio', () => {
    expect(
      resolvePreambleVariant({
        provider: 'twilio',
        businessPhone: '+919876543210',
      })
    ).toBe('indian-english');
  });

  it('maps +1 business line to us-english for exotel', () => {
    expect(
      resolvePreambleVariant({
        provider: 'exotel',
        businessPhone: '+14155551212',
      })
    ).toBe('us-english');
  });

  it('respects session override over phone and provider', () => {
    expect(
      resolvePreambleVariant({
        provider: 'twilio',
        businessPhone: '+919876543210',
        sessionVariant: 'us-english',
      })
    ).toBe('us-english');
  });

  it('uses TELEPHONY_PREAMBLE_PHONE_RULES when set', () => {
    process.env.TELEPHONY_PREAMBLE_PHONE_RULES = '44:us-english';
    expect(variantFromPhoneNumber('+442071234567')).toBe('us-english');
  });

  it('uses provider env defaults when set', () => {
    process.env.TELEPHONY_PREAMBLE_TWILIO_DEFAULT = 'indian-english';
    expect(resolvePreambleVariant({ provider: 'twilio' })).toBe('indian-english');
  });

  it('prefers From for twilio outbound when From is Indian and To is US', () => {
    expect(
      resolveBusinessLinePhone({
        provider: 'twilio',
        from: '+919876543210',
        to: '+14155551212',
      })
    ).toBe('+919876543210');
  });

  it('prefers To for twilio inbound when To is the business line', () => {
    expect(
      resolveBusinessLinePhone({
        provider: 'twilio',
        from: '+14155551212',
        to: '+919876543210',
      })
    ).toBe('+919876543210');
  });

  it('loads native 24 kHz PCM without resampling when target is 24000', () => {
    const result = prepareAgentPreamblePcm({
      provider: 'exotel',
      targetSampleRate: 24000,
    });
    expect(result).not.toBeNull();
    expect(result!.nativeSampleRate).toBe(24000);
    expect(result!.targetSampleRate).toBe(24000);
    expect(result!.pcm.length).toBeGreaterThan(0);
  });
});
