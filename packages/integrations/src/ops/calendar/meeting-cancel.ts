/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/calendar/meeting-cancel
 *
 * `calendar.meeting.cancel` — meeting lifecycle only (Design Spec §7).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import { calendarMeetingCreateConnectorPins } from './meeting-create.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const CALENDAR_MEETING_CANCEL_OP_ID = `calendar.meeting.cancel`;

const CALENDAR_VENDORS = [
  `calendly`,
  `cal_com`,
  `google`,
  `zoho`,
  `hubspot`,
  `salesforce`,
] as const;

export const calendarMeetingCancelInputSchema = z.object({
  externalMeetingId: z.string().min(1),
  reason: z.string().optional(),
});

export type CalendarMeetingCancelInput = z.infer<
  typeof calendarMeetingCancelInputSchema
>;

export const calendarMeetingCancelAccess = {
  maxCapabilityTier: 3 as const,
  allowedVendors: CALENDAR_VENDORS,
};

export const calendarMeetingCancelMutatingRetryPolicy = NO_MUTATING_RETRY;

export { calendarMeetingCreateConnectorPins as calendarMeetingCancelConnectorPins };

const ADAPTER_KEY = `cancelMeetingRaw`;

/**
 * Cancels a meeting via calendar or CRM-native adapter (H7).
 *
 * @param ctx - Hydrated run context.
 */
export async function runCalendarMeetingCancel(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = calendarMeetingCancelInputSchema.parse(ctx.input);
  return runViaAdapter(
    ctx,
    CALENDAR_MEETING_CANCEL_OP_ID,
    ADAPTER_KEY,
    input,
  );

}

export const calendarMeetingCancelOperation: IntegrationOperation<
  CalendarMeetingCancelInput,
  unknown
> = {
  opId: CALENDAR_MEETING_CANCEL_OP_ID,
  access: calendarMeetingCancelAccess,
  run: runCalendarMeetingCancel,
};
