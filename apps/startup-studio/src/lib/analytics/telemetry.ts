'use client';

import { trackEvent } from './client';
import type { EventPayload } from '@/lib/waitlist/schemas';

/** Experimentation event names for LaunchOS conversion funnel. */
export const TELEMETRY_EVENTS = {
  pageViewed: 'page_viewed',
  heroEmailSubmitted: 'hero_email_submitted',
  qualificationSurveyCompleted: 'qualification_survey_completed',
  personaSelected: 'persona_selected',
} as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENTS)[keyof typeof TELEMETRY_EVENTS];

const EVENT_TYPE_BY_NAME: Record<TelemetryEventName, EventPayload['eventType']> = {
  page_viewed: 'page_view',
  hero_email_submitted: 'email_submit',
  qualification_survey_completed: 'survey_complete',
  persona_selected: 'survey_step',
};

/**
 * Console + API telemetry logger for data-driven landing experiments.
 * Never throws — analytics must not break the conversion funnel.
 */
export async function logTelemetry(
  eventName: TelemetryEventName,
  properties?: Record<string, unknown>,
): Promise<void> {
  // eslint-disable-next-line no-console
  console.info('[LaunchOS telemetry]', eventName, properties ?? {});

  await trackEvent(EVENT_TYPE_BY_NAME[eventName], eventName, properties);
}
