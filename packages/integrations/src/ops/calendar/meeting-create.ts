/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/calendar/meeting-create
 *
 * `calendar.meeting.create` — meeting lifecycle only (Design Spec §7).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import {
  CONNECTOR_PIN_CAL_COM,
  CONNECTOR_PIN_CALENDLY,
  CONNECTOR_PIN_GOOGLE_CALENDAR,
  CONNECTOR_PIN_HUBSPOT_CRM,
  CONNECTOR_PIN_SALESFORCE_REST,
  CONNECTOR_PIN_ZOHO_CALENDAR,
} from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const CALENDAR_MEETING_CREATE_OP_ID = `calendar.meeting.create`;

const CALENDAR_VENDORS = [
  `calendly`,
  `cal_com`,
  `google`,
  `zoho`,
  `hubspot`,
  `salesforce`,
] as const;

export const calendarMeetingCreateInputSchema = z.object({
  title: z.string().min(1),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  attendeeEmails: z.array(z.string().email()).optional(),
  timeZone: z.string().default(`UTC`),
});

export type CalendarMeetingCreateInput = z.infer<
  typeof calendarMeetingCreateInputSchema
>;

export const calendarMeetingCreateAccess = {
  maxCapabilityTier: 3 as const,
  allowedVendors: CALENDAR_VENDORS,
};

export const calendarMeetingCreateMutatingRetryPolicy = NO_MUTATING_RETRY;

export const calendarMeetingCreateConnectorPins: Record<string, string> = {
  calendly: CONNECTOR_PIN_CALENDLY,
  cal_com: CONNECTOR_PIN_CAL_COM,
  google: CONNECTOR_PIN_GOOGLE_CALENDAR,
  zoho: CONNECTOR_PIN_ZOHO_CALENDAR,
  hubspot: CONNECTOR_PIN_HUBSPOT_CRM,
  salesforce: CONNECTOR_PIN_SALESFORCE_REST,
};

const ADAPTER_KEY = `createMeetingRaw`;

/**
 * Creates a meeting via calendar or CRM-native adapter (H7).
 *
 * @param ctx - Hydrated run context.
 */
export async function runCalendarMeetingCreate(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = calendarMeetingCreateInputSchema.parse(ctx.input);
  return runViaAdapter(
    ctx,
    CALENDAR_MEETING_CREATE_OP_ID,
    ADAPTER_KEY,
    input,
  );

}

export const calendarMeetingCreateOperation: IntegrationOperation<
  CalendarMeetingCreateInput,
  unknown
> = {
  opId: CALENDAR_MEETING_CREATE_OP_ID,
  access: calendarMeetingCreateAccess,
  run: runCalendarMeetingCreate,
};
