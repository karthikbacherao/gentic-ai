import { afterEach, describe, expect, it, vi } from 'vitest';

describe('ads-config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('defaults to the LaunchOS Google Ads container when env is unset', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', '');
    vi.stubEnv('NEXT_PUBLIC_GTM_ID', '');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION', '');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION', '');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION', '');

    const {
      getLaunchOsAdsConfig,
      hasGoogleMeasurementTags,
      LAUNCHOS_DEFAULT_GOOGLE_ADS_ID,
      LAUNCHOS_DEFAULT_LEAD_FORM_CONVERSION,
      LAUNCHOS_DEFAULT_SURVEY_CONVERSION,
    } = await import('@/lib/analytics/ads-config');

    expect(getLaunchOsAdsConfig()).toEqual({
      gaMeasurementId: undefined,
      googleAdsId: LAUNCHOS_DEFAULT_GOOGLE_ADS_ID,
      gtmId: undefined,
      leadFormConversion: LAUNCHOS_DEFAULT_LEAD_FORM_CONVERSION,
      surveyConversion: LAUNCHOS_DEFAULT_SURVEY_CONVERSION,
      signupConversion: undefined,
    });
    expect(hasGoogleMeasurementTags()).toBe(true);
  });

  it('can disable Ads tags with NEXT_PUBLIC_GOOGLE_ADS_ID=off', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', 'off');
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_GTM_ID', '');

    const { getLaunchOsAdsConfig, hasGoogleMeasurementTags } = await import(
      '@/lib/analytics/ads-config'
    );

    expect(getLaunchOsAdsConfig().googleAdsId).toBeUndefined();
    expect(hasGoogleMeasurementTags()).toBe(false);
  });

  it('reads pluggable GA4 / Ads / conversion IDs from env', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST123');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_ID', 'AW-999');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION', 'AW-999/lead');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION', 'AW-999/survey');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION', 'AW-999/signup');

    const { getLaunchOsAdsConfig, hasGoogleMeasurementTags } = await import(
      '@/lib/analytics/ads-config'
    );

    expect(getLaunchOsAdsConfig()).toEqual({
      gaMeasurementId: 'G-TEST123',
      googleAdsId: 'AW-999',
      gtmId: undefined,
      leadFormConversion: 'AW-999/lead',
      surveyConversion: 'AW-999/survey',
      signupConversion: 'AW-999/signup',
    });
    expect(hasGoogleMeasurementTags()).toBe(true);
  });
});
