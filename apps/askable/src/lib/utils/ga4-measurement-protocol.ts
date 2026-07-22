/**
 * GA4 Measurement Protocol (server-side) for telephony conversions.
 * Requires GA4_API_SECRET (Admin → Data streams → Measurement Protocol API secrets).
 */

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('ga4-mp');

const DEFAULT_MEASUREMENT_ID = 'G-VERXP2E4Q5';

export type Ga4MpEventParams = Record<string, string | number | boolean | undefined>;

/**
 * Send a GA4 event from the server (no browser).
 * No-ops when GA4_API_SECRET is unset.
 */
export async function sendGa4MeasurementProtocolEvent(options: {
  eventName: string;
  clientId: string;
  params?: Ga4MpEventParams;
}): Promise<boolean> {
  const apiSecret = process.env.GA4_API_SECRET?.trim();
  const measurementId =
    process.env.GA4_MEASUREMENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ||
    DEFAULT_MEASUREMENT_ID;

  if (!apiSecret) {
    logger.debug('GA4 MP skipped — GA4_API_SECRET not set', {
      eventName: options.eventName,
    });
    return false;
  }

  const params: Record<string, string | number | boolean> = {
    engagement_time_msec: 1,
  };
  if (options.params) {
    for (const [key, value] of Object.entries(options.params)) {
      if (value !== undefined) {
        params[key] = value;
      }
    }
  }

  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
    measurementId,
  )}&api_secret=${encodeURIComponent(apiSecret)}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: options.clientId,
        events: [
          {
            name: options.eventName,
            params,
          },
        ],
      }),
    });

    if (!response.ok) {
      logger.warn('GA4 MP request failed', {
        status: response.status,
        eventName: options.eventName,
      });
      return false;
    }

    logger.info('GA4 MP event sent', {
      eventName: options.eventName,
      measurementId,
      clientId: options.clientId,
    });
    return true;
  } catch (error) {
    logger.warn('GA4 MP request error', {
      eventName: options.eventName,
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

const reportedTwilioCallSids = new Set<string>();

/**
 * Fire ads_conversion_phone_call_lead when a Twilio Media Stream connects (WS start).
 * Dedupes by CallSid within the process.
 */
export function reportTwilioWsPhoneCallLead(input: {
  callSid?: string | null;
  streamSid?: string | null;
  from?: string | null;
  to?: string | null;
  sessionId?: string | null;
}): void {
  const callSid = (input.callSid || '').trim();
  const dedupeKey = callSid || input.streamSid || '';
  if (!dedupeKey) {
    return;
  }
  if (reportedTwilioCallSids.has(dedupeKey)) {
    return;
  }
  reportedTwilioCallSids.add(dedupeKey);
  if (reportedTwilioCallSids.size > 5000) {
    reportedTwilioCallSids.clear();
  }

  const clientId = `twilio.${dedupeKey}`.slice(0, 64);

  void sendGa4MeasurementProtocolEvent({
    eventName: 'ads_conversion_phone_call_lead',
    clientId,
    params: {
      phone_call_source: 'twilio_ws',
      method: 'twilio_media_stream',
      call_sid: callSid || undefined,
      stream_sid: input.streamSid || undefined,
      session_id: input.sessionId || undefined,
      // Avoid sending raw phone numbers to GA by default — only region-ish length signal.
      has_from: Boolean(input.from),
      has_to: Boolean(input.to),
    },
  });
}
