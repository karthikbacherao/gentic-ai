import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const gtag = vi.fn();

describe('ads-conversions', () => {
  beforeEach(() => {
    vi.resetModules();
    gtag.mockReset();
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', 'AW-111');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION', 'AW-111/lead');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION', 'AW-111/survey');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION', 'AW-111/signup');

    Object.defineProperty(window, 'gtag', {
      configurable: true,
      writable: true,
      value: gtag,
    });
    Object.defineProperty(window, 'dataLayer', {
      configurable: true,
      writable: true,
      value: [],
    });
    sessionStorage.clear();
    sessionStorage.setItem(
      'launchos_campaign_attribution',
      JSON.stringify({ utm_source: 'google', gclid: 'click-xyz' }),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  it('fires lead-form GA4 event + Ads conversion with attribution', async () => {
    const { reportLeadFormConversion, LAUNCHOS_ADS_EVENTS } = await import(
      '@/lib/analytics/ads-conversions'
    );

    reportLeadFormConversion({ utm_icp: 'tech_founder' });

    expect(gtag).toHaveBeenCalledWith(
      'event',
      LAUNCHOS_ADS_EVENTS.leadForm,
      expect.objectContaining({
        utm_source: 'google',
        gclid: 'click-xyz',
        utm_icp: 'tech_founder',
      }),
    );
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'conversion',
      expect.objectContaining({ send_to: 'AW-111/lead' }),
    );
  });

  it('fires survey and signup conversions when labels are configured', async () => {
    const {
      reportSurveyConversion,
      reportSignupConversion,
      LAUNCHOS_ADS_EVENTS,
    } = await import('@/lib/analytics/ads-conversions');

    reportSurveyConversion({ stage: 'idea' });
    reportSignupConversion({ email_domain: 'example.com' });

    expect(gtag).toHaveBeenCalledWith(
      'event',
      LAUNCHOS_ADS_EVENTS.surveyComplete,
      expect.objectContaining({ stage: 'idea', gclid: 'click-xyz' }),
    );
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'conversion',
      expect.objectContaining({ send_to: 'AW-111/survey' }),
    );
    expect(gtag).toHaveBeenCalledWith(
      'event',
      LAUNCHOS_ADS_EVENTS.signup,
      expect.objectContaining({ email_domain: 'example.com' }),
    );
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'conversion',
      expect.objectContaining({ send_to: 'AW-111/signup' }),
    );
  });

  it('still emits GA4 events when Ads conversion labels are disabled', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION', 'off');
    vi.resetModules();

    const { reportLeadFormConversion, LAUNCHOS_ADS_EVENTS } = await import(
      '@/lib/analytics/ads-conversions'
    );

    const onComplete = vi.fn();
    reportLeadFormConversion({}, onComplete);

    expect(gtag).toHaveBeenCalledWith(
      'event',
      LAUNCHOS_ADS_EVENTS.leadForm,
      expect.any(Object),
    );
    expect(gtag).not.toHaveBeenCalledWith(
      'event',
      'conversion',
      expect.anything(),
    );
    expect(onComplete).toHaveBeenCalled();
  });
});
