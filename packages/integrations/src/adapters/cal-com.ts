/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/cal-com
 *
 * Cal.com scheduling adapter (H24 — `calendar.meeting.*`).
 */

import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import { createStubVendorHandlers } from './stub-vendor.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterNumber,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';

const VENDOR_CAL_COM = `cal_com`;
const CAL_COM_API_BASE = `https://api.cal.com/v2`;
const CAL_API_VERSION = `2024-08-13`;

/**
 * Cal.com handlers; non-calendar ops remain stubbed.
 */
export function createCalComHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR_CAL_COM);
  return {
    ...stub,
    createMeetingRaw: createCalComMeetingRaw,
    cancelMeetingRaw: cancelCalComMeetingRaw,
  };

}

/**
 * Creates a booking via Cal.com API v2.
 */
async function createCalComMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const filters = readProfileFilters(ctx.binding);
  const eventTypeId = requireFilterNumber(filters, `eventTypeId`);
  const attendeeEmail =
    input.attendeeEmails?.[0] ??
    requireFilterString(filters, `defaultAttendeeEmail`);
  const attendeeName =
    optionalFilterString(filters, `defaultAttendeeName`) ?? `Guest`;

  const payload = {
    start: input.startAt,
    eventTypeId,
    attendee: {
      name: attendeeName,
      email: attendeeEmail,
      timeZone: input.timeZone,
    },
    metadata: {
      title: input.title,
    },
  };

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${CAL_COM_API_BASE}/bookings`,
    body: JSON.stringify(payload),
    headers: {
      'cal-api-version': CAL_API_VERSION,
    },
  });

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Cal.com create booking failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const data = body.data as Record<string, unknown> | undefined;
  const uid =
    (typeof data?.uid === `string` && data.uid) ||
    (typeof body.uid === `string` && body.uid) ||
    (typeof data?.id === `string` && data.id) ||
    (typeof data?.id === `number` && String(data.id));
  if (!uid) {
    throw new Error(`Cal.com create booking response missing booking uid`);
  }

  return {
    externalMeetingId: uid,
    status: typeof data?.status === `string` ? data.status : `created`,
  };

}

/**
 * Cancels a booking via Cal.com API v2.
 */
async function cancelCalComMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const payload: Record<string, string> = {};
  if (input.reason) {
    payload.cancellationReason = input.reason;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url:
      `${CAL_COM_API_BASE}/bookings/${encodeURIComponent(input.externalMeetingId)}/cancel`,
    body: JSON.stringify(payload),
    headers: {
      'cal-api-version': CAL_API_VERSION,
    },
  });

  if (!response.ok) {
    const body = await readJsonBody(response);
    throw new Error(
      `Cal.com cancel booking failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  return {
    externalMeetingId: input.externalMeetingId,
    cancelled: true,
  };

}
