/**
 * Google Analytics event tracking utilities for customer demos
 *
 * Tracks events with customer_demo and session_id for filtering
 */

import { sendGTMEvent, sendGAEvent } from '@next/third-parties/google';

// Using gtag directly instead of sendGAEvent
declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'set' | 'js',
      targetId: string | Date,
      config?: Record<string, unknown>
    ) => void;
    /** Google Ads lead-form conversion helper (email / waitlist signup). */
    gtag_report_conversion?: (url?: string) => boolean;
  }
}

/** Google Ads "Submit lead form" conversion for customer email signups. */
const GOOGLE_ADS_LEAD_FORM_CONVERSION = 'AW-18270508663/7v8TCJfftskcEPesh4hE';

/**
 * Google Ads snippet-compatible helper. Optional `url` navigates after the conversion fires.
 */
export function gtagReportConversion(url?: string): boolean {
  reportLeadFormConversion(() => {
    if (typeof url !== 'undefined' && url) {
      window.location.href = url;
    }
  });
  return false;
}

/**
 * Fire Google Ads "Submit lead form" conversion when a lead/email form is successfully submitted.
 * Matches the Ads snippet: gtag('event', 'conversion', { send_to: 'AW-…/…' }).
 */
export function reportLeadFormConversion(onComplete?: () => void): void {
  if (typeof window === 'undefined') {
    onComplete?.();
    return;
  }

  window.gtag_report_conversion = gtagReportConversion;

  const fire = (): boolean => {
    if (!window.gtag) {
      return false;
    }
    window.gtag('event', 'conversion', {
      send_to: GOOGLE_ADS_LEAD_FORM_CONVERSION,
      event_callback: onComplete,
    });
    return true;
  };

  if (fire()) {
    return;
  }

  // gtag may still be loading; retry briefly so signup conversions are not dropped.
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (fire() || attempts >= 20) {
      window.clearInterval(timer);
      if (attempts >= 20) {
        console.warn('[Analytics] gtag not available for lead form conversion');
        onComplete?.();
      }
    }
  }, 100);
}

/**
 * Get or create a session ID for the current demo session
 */
export function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  
  const sessionKey = 'askable_demo_session_id';
  let sessionId = sessionStorage.getItem(sessionKey);
  
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem(sessionKey, sessionId);
  }
  
  return sessionId;
}

/**
 * Extract customer demo name from URL path
 * - /customer/buywow -> 'buywow'
 * - /industries/ecommerce -> 'industries/ecommerce'
 * - /industries/bfsi -> 'industries/bfsi'
 * - / -> 'homepage'
 * - /other -> 'homepage' (fallback)
 */
export function getCustomerDemoFromPath(): string {
  if (typeof window === 'undefined') return 'unknown';
  
  const path = window.location.pathname;
  
  // Handle homepage
  if (path === '/' || path === '') {
    return 'homepage';
  }
  
  // Handle customer paths: /customer/buywow -> 'buywow'
  const customerMatch = path.match(/\/customer\/([^\/]+)/);
  if (customerMatch) {
    return customerMatch[1];
  }
  
  // Handle industry paths: /industries/ecommerce -> 'industries/ecommerce'
  const industryMatch = path.match(/\/industries\/([^\/]+)/);
  if (industryMatch) {
    return `industries/${industryMatch[1]}`;
  }
  
  // Fallback to homepage for any other path
  return 'homepage';
}

/**
 * Track a Google Analytics event
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, any>
): void {
  if (typeof window === 'undefined') {
    console.warn('Window not available', { eventName, params });
    return;
  }

  const customerDemo = getCustomerDemoFromPath();
  const sessionId = getSessionId();

  const eventData = {
    event: eventName,
    customer_demo: customerDemo,
    session_id: sessionId,
    page_location: window.location.href,
    page_path: window.location.pathname,
    ...params,
    debug_mode: true // Keep this for DebugView visibility
  };

  console.log('[Analytics] Tracking event:', eventName, eventData);
  
  // Use gtag directly
  /*
  if (window.gtag) {
    window.gtag('event', eventName, eventData);
  } else {
    console.warn('[Analytics] gtag not available');
  }*/
  
  // Alternative: Use sendGAEvent (commented out for now)
  // sendGAEvent('event', eventName, eventData);
  sendGTMEvent(eventData);
}

/**
 * Track demo floating button click
 */
export function trackDemoButtonClick(mode?: 'half' | 'full'): void {
  trackEvent('demo_button_click', {
    demo_mode: mode || 'half',
  });
}

/**
 * Track mic click in demo drawer
 */
export function trackMicClick(isRecording: boolean): void {
  trackEvent('mic_click', {
    mic_action: isRecording ? 'stop' : 'start',
  });
}

/**
 * Track demo drawer open
 */
export function trackDemoOpen(mode: 'half' | 'full'): void {
  // Set session start time
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('demo_session_start_time', Date.now().toString());
  }
  
  trackEvent('demo_open', {
    demo_mode: mode,
  });
}

/**
 * Track demo drawer close with session duration
 */
export function trackDemoClose(): void {
  let sessionDuration = 0;
  
  if (typeof window !== 'undefined') {
    const startTimeStr = sessionStorage.getItem('demo_session_start_time');
    if (startTimeStr) {
      const startTime = parseInt(startTimeStr, 10);
      const endTime = Date.now();
      sessionDuration = Math.round((endTime - startTime) / 1000); // Duration in seconds
      sessionStorage.removeItem('demo_session_start_time');
    }
  }
  
  trackEvent('demo_close', {
    session_duration_seconds: sessionDuration,
  });
}

export type BookDemoClickSource =
  | 'navbar'
  | 'hero'
  | 'final_cta'
  | 'header'
  | 'immediate_engagement'
  | 'book_demo_page'
  | 'unknown';

/** CTA click before navigating to /book-founder-demo. */
export function trackBookDemoClick(source: BookDemoClickSource = 'unknown'): void {
  trackEvent('book_demo_click', {
    book_demo_source: source,
  });
}

/** Fired when the on-domain book-demo page mounts. */
export function trackBookDemoPageView(): void {
  trackEvent('book_demo_page_view', {
    booking_provider: 'calendly',
  });
}

/**
 * Fired when Calendly posts calendly.event_scheduled.
 * GA / Ads conversion event: ads_conversion_book_appointment
 * Optional Ads send_to via NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION.
 */
export function trackBookDemoScheduled(payload?: Record<string, unknown>): void {
  trackEvent('ads_conversion_book_appointment', {
    booking_provider: 'calendly',
    ...payload,
  });

  const adsSendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION?.trim();
  if (!adsSendTo || typeof window === 'undefined' || !window.gtag) {
    return;
  }
  window.gtag('event', 'conversion', { send_to: adsSendTo });
}

export type PhoneCallLeadSource =
  | 'instant_callback'
  | 'tel_link'
  | 'agent_template'
  | 'agents_page'
  | 'immediate_engagement'
  | 'unknown';

/**
 * GA / Ads conversion when a visitor requests a callback or initiates a phone call lead.
 * Event name: ads_conversion_phone_call_lead
 */
export function trackPhoneCallLead(
  source: PhoneCallLeadSource = 'unknown',
  payload?: Record<string, unknown>,
): void {
  trackEvent('ads_conversion_phone_call_lead', {
    phone_call_source: source,
    ...payload,
  });
}

