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
const AVAILABILITY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000 - 60_000;

const LOCATION_KINDS_NEEDING_DETAIL = new Set([
  `ask_invitee`,
  `outbound_call`,
  `inbound_call`,
  `custom`,
  `physical`,
]);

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
  const inviteeTimezone =
    input.timeZone ||
    optionalFilterString(filters, `defaultInviteeTimezone`) ||
    `UTC`;

  const eventType = await fetchCalendlyEventType(ctx, eventTypeUri);
  const location = resolveCalendlyLocation(filters, eventType);
  const startTime = await resolveBookableStartTime(
    ctx,
    eventTypeUri,
    input.startAt,
  );

  const payload: Record<string, unknown> = {
    event_type: eventTypeUri,
    start_time: startTime,
    invitee: {
      email: attendeeEmail,
      name: attendeeName,
      timezone: inviteeTimezone,
    },
  };
  if (location) {
    payload.location = location;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${CALENDLY_API}/invitees`,
    body: JSON.stringify(payload),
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

async function fetchCalendlyEventType(
  ctx: IntegrationRunContext,
  eventTypeUri: string,
): Promise<Record<string, unknown>> {

  const response = await authenticatedOutboundFetch(ctx, {
    method: `GET`,
    url: eventTypeUri,
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Calendly event type fetch failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 400),
    );
  }
  const resource = body.resource;
  if (!resource || typeof resource !== `object`) {
    return {};
  }
  return resource as Record<string, unknown>;

}

function resolveCalendlyLocation(
  filters: Record<string, unknown>,
  eventType: Record<string, unknown>,
): Record<string, unknown> | undefined {

  const kindOverride = optionalFilterString(filters, `locationKind`);
  if (kindOverride) {
    const detail = optionalFilterString(filters, `locationDetail`);
    if (detail) {
      return { kind: kindOverride, location: detail };
    }
    return { kind: kindOverride };
  }

  const locations = Array.isArray(eventType.locations)
    ? eventType.locations
    : [];
  if (locations.length === 0) {
    return undefined;
  }

  const first = locations[0];
  if (!first || typeof first !== `object`) {
    return undefined;
  }
  const loc = first as Record<string, unknown>;
  const kind = typeof loc.kind === `string` ? loc.kind : undefined;
  if (!kind) {
    return undefined;
  }

  if (LOCATION_KINDS_NEEDING_DETAIL.has(kind)) {
    const detail = optionalFilterString(filters, `locationDetail`);
    if (!detail) {
      throw new Error(
        `Calendly event type location "${kind}" needs profile filters.locationDetail ` +
          `(e.g. phone number or address). Optionally set locationKind to override.`,
      );
    }
    return { kind, location: detail };
  }

  return { kind };

}

async function resolveBookableStartTime(
  ctx: IntegrationRunContext,
  eventTypeUri: string,
  requestedStartIso: string,
): Promise<string> {

  const requested = new Date(requestedStartIso);
  const minStart = new Date(Date.now() + 60_000);
  const windowStart = requested > minStart ? requested : minStart;

  let slot = await queryFirstAvailableSlot(ctx, eventTypeUri, windowStart);
  if (!slot && windowStart > minStart) {
    slot = await queryFirstAvailableSlot(ctx, eventTypeUri, minStart);
  }
  if (!slot) {
    throw new Error(
      `No Calendly availability in the next 7 days for this event type. ` +
        `Add host availability in Calendly or pass a startAt that has an open slot.`,
    );
  }
  return slot;

}

async function queryFirstAvailableSlot(
  ctx: IntegrationRunContext,
  eventTypeUri: string,
  windowStart: Date,
): Promise<string | undefined> {

  const windowEnd = new Date(windowStart.getTime() + AVAILABILITY_WINDOW_MS);
  const params = new URLSearchParams({
    event_type: eventTypeUri,
    start_time: windowStart.toISOString(),
    end_time: windowEnd.toISOString(),
  });

  const response = await authenticatedOutboundFetch(ctx, {
    method: `GET`,
    url: `${CALENDLY_API}/event_type_available_times?${params.toString()}`,
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Calendly availability lookup failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 400),
    );
  }

  const collection = Array.isArray(body.collection) ? body.collection : [];
  const startTimes = collection
    .map((item) => {
      if (!item || typeof item !== `object`) {
        return undefined;
      }
      const record = item as Record<string, unknown>;
      const value = record.start_time ?? record.startTime;
      return typeof value === `string` ? value : undefined;
    })
    .filter((value): value is string => Boolean(value));

  return startTimes[0];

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
    url:
      `${CALENDLY_API}/scheduled_events/${encodeURIComponent(eventUuid)}/cancellation`,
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
