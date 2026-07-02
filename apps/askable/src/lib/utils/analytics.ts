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
      targetId: string,
      config?: Record<string, unknown>
    ) => void;
  }
}

const GOOGLE_ADS_LEAD_FORM_CONVERSION = 'AW-18270508663/7v8TCJfftskcEPesh4hE';

/**
 * Fire Google Ads "Submit lead form" conversion when a lead form is successfully submitted.
 */
export function reportLeadFormConversion(onComplete?: () => void): void {
  if (typeof window === 'undefined') {
    onComplete?.();
    return;
  }

  if (window.gtag) {
    window.gtag('event', 'conversion', {
      send_to: GOOGLE_ADS_LEAD_FORM_CONVERSION,
      event_callback: onComplete,
    });
    return;
  }

  console.warn('[Analytics] gtag not available for lead form conversion');
  onComplete?.();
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

