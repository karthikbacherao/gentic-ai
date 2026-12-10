/**
 * Google Ads + GA4 conversion helpers for LaunchOS (Askable-style).
 * Safe no-ops when measurement IDs / conversion labels are unset.
 */

'use client';

import { getLaunchOsAdsConfig } from './ads-config';
import {
  campaignAttributionAsMetadata,
  getStoredCampaignAttribution,
} from './campaign-attribution';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    gtag_report_conversion?: (url?: string) => boolean;
  }
}

/** GA4 / DebugView event names (also pushed to dataLayer). */
export const LAUNCHOS_ADS_EVENTS = {
  leadForm: 'ads_conversion_submit_lead_form',
  surveyComplete: 'ads_conversion_qualifier_complete',
  signup: 'ads_conversion_signup',
} as const;

type ConversionKind = 'leadForm' | 'survey' | 'signup';

function pushDataLayer(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

function conversionSendTo(kind: ConversionKind): string | undefined {
  const config = getLaunchOsAdsConfig();
  if (kind === 'leadForm') return config.leadFormConversion;
  if (kind === 'survey') return config.surveyConversion;
  return config.signupConversion;
}

function eventNameFor(kind: ConversionKind): string {
  if (kind === 'leadForm') return LAUNCHOS_ADS_EVENTS.leadForm;
  if (kind === 'survey') return LAUNCHOS_ADS_EVENTS.surveyComplete;
  return LAUNCHOS_ADS_EVENTS.signup;
}

function baseEventParams(extra?: Record<string, unknown>): Record<string, unknown> {
  const attribution = campaignAttributionAsMetadata(getStoredCampaignAttribution());
  return {
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
    ...attribution,
    ...(extra ?? {}),
  };
}

function fireConversion(kind: ConversionKind, extra?: Record<string, unknown>, onComplete?: () => void): void {
  if (typeof window === 'undefined') {
    onComplete?.();
    return;
  }

  const sendTo = conversionSendTo(kind);
  const gaEvent = eventNameFor(kind);
  const params = baseEventParams(extra);

  const fire = (): boolean => {
    if (!window.gtag) return false;

    window.gtag('event', gaEvent, params);

    if (sendTo) {
      window.gtag('event', 'conversion', {
        send_to: sendTo,
        event_callback: onComplete,
      });
    } else {
      onComplete?.();
    }

    pushDataLayer({
      event: gaEvent,
      ...params,
      ...(sendTo ? { send_to: sendTo } : {}),
    });

    if (process.env.NODE_ENV !== 'production') {
      console.info('[LaunchOS Ads]', gaEvent, { sendTo: sendTo ?? null, params });
    }
    return true;
  };

  if (fire()) return;

  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (fire() || attempts >= 20) {
      window.clearInterval(timer);
      if (attempts >= 20) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[LaunchOS Ads] gtag not available for', gaEvent);
        }
        onComplete?.();
      }
    }
  }, 100);
}

/** Waitlist email capture — primary Google Ads lead-form conversion (Askable parity). */
export function reportLeadFormConversion(
  extra?: Record<string, unknown>,
  onComplete?: () => void,
): void {
  if (typeof window !== 'undefined') {
    window.gtag_report_conversion = (url?: string) => {
      reportLeadFormConversion(extra, () => {
        if (url) window.location.href = url;
      });
      return false;
    };
  }
  fireConversion('leadForm', extra, onComplete);
}

/** Qualifier survey complete — optional secondary Ads conversion + GA4 event. */
export function reportSurveyConversion(
  extra?: Record<string, unknown>,
  onComplete?: () => void,
): void {
  fireConversion('survey', extra, onComplete);
}

/** Dashboard account signup — optional Ads conversion + GA4 event. */
export function reportSignupConversion(
  extra?: Record<string, unknown>,
  onComplete?: () => void,
): void {
  fireConversion('signup', extra, onComplete);
}
