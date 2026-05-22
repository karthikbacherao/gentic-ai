/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/calendly
 *
 * Calendly scheduling adapter (H23).
 */

import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `calendly`;
const CALENDLY_API = `https://api.calendly.com`;

export function createCalendlyHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    ...stub,
    createMeetingRaw: createCalendlyMeetingRaw,
    cancelMeetingRaw: cancelCalendlyMeetingRaw,
  };

}

async function createCalendlyMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const filters = readProfileFilters(ctx.binding);
  const eventTypeUri = requireFilterString(filters, `eventTypeUri`);
  const attendeeEmail =
    input.attendeeEmails?.[0] ??
    requireFilterString(filters, `defaultAttendeeEmail`);
  const attendeeName =
    optionalFilterString(filters, `defaultAttendeeName`) ?? `Guest`;

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${CALENDLY_API}/invitees`,
    body: JSON.stringify({
      event_type: eventTypeUri,
      start_time: input.startAt,
      invitee: {
        email: attendeeEmail,
        name: attendeeName,
      },
    }),
  });

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Calendly create invitee failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const resource = body.resource as Record<string, unknown> | undefined;
  const eventUri =
    (typeof resource?.event === `string` && resource.event) ||
    (typeof resource?.uri === `string` && resource.uri);
  if (!eventUri) {
    throw new Error(`Calendly response missing event uri`);
  }

  const eventId = eventUri.split(`/`).pop() ?? eventUri;
  return { externalMeetingId: eventId, status: `active` };

}

async function cancelCalendlyMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const eventUuid = input.externalMeetingId.includes(`/`)
    ? input.externalMeetingId.split(`/`).pop()!
    : input.externalMeetingId;

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${CALENDLY_API}/scheduled_events/${encodeURIComponent(eventUuid)}/cancellation`,
    body: JSON.stringify({
      reason: input.reason ?? `Cancelled via Askable integration`,
    }),
  });

  if (!response.ok) {
    const body = await readJsonBody(response);
    throw new Error(
      `Calendly cancel failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  return { externalMeetingId: input.externalMeetingId, cancelled: true };

}
