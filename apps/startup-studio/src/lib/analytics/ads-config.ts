/**
 * Google Ads / GA4 measurement config for LaunchOS.
 *
 * Askable-style: Ads container + primary conversion labels are hardcoded so
 * statically prerendered pages always fire the right send_to values. Env can
 * override; set NEXT_PUBLIC_GOOGLE_ADS_ID=off to disable the base tag.
 */

/** Public Google Ads container for LaunchOS / Gentic campaigns. */
export const LAUNCHOS_DEFAULT_GOOGLE_ADS_ID = 'AW-18270508663';

/** Waitlist email capture (Google Ads “Submit lead form”). */
export const LAUNCHOS_DEFAULT_LEAD_FORM_CONVERSION =
  'AW-18270508663/bgaJCP7b9sYdEPesh4hE';

/** Qualifier survey complete. */
export const LAUNCHOS_DEFAULT_SURVEY_CONVERSION =
  'AW-18270508663/OzffCIHc9sYdEPesh4hE';

function readPublicEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

function readGoogleAdsId(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  if (raw === '0' || raw === 'off' || raw === 'false' || raw === 'disabled') {
    return undefined;
  }
  if (raw) return raw;
  return LAUNCHOS_DEFAULT_GOOGLE_ADS_ID;
}

function readConversion(
  envName: string,
  fallback: string | undefined,
): string | undefined {
  const raw = process.env[envName]?.trim();
  if (raw === '0' || raw === 'off' || raw === 'false' || raw === 'disabled') {
    return undefined;
  }
  if (raw) return raw;
  return fallback;
}

export type LaunchOsAdsConfig = {
  gaMeasurementId?: string;
  googleAdsId?: string;
  gtmId?: string;
  /** Full Ads send_to, e.g. AW-XXXXXXXXX/YYYYY */
  leadFormConversion?: string;
  surveyConversion?: string;
  signupConversion?: string;
};

export function getLaunchOsAdsConfig(): LaunchOsAdsConfig {
  return {
    gaMeasurementId: readPublicEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID'),
    googleAdsId: readGoogleAdsId(),
    gtmId: readPublicEnv('NEXT_PUBLIC_GTM_ID'),
    leadFormConversion: readConversion(
      'NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION',
      LAUNCHOS_DEFAULT_LEAD_FORM_CONVERSION,
    ),
    surveyConversion: readConversion(
      'NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION',
      LAUNCHOS_DEFAULT_SURVEY_CONVERSION,
    ),
    signupConversion: readPublicEnv('NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION'),
  };
}

export function hasGoogleMeasurementTags(config: LaunchOsAdsConfig = getLaunchOsAdsConfig()): boolean {
  return Boolean(config.gaMeasurementId || config.googleAdsId || config.gtmId);
}
