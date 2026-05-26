/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/hubspot
 *
 * HubSpot CRM L7 adapter (Plan §4.6 — reference implementation).
 */

import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
import type { CrmContactsReadInput } from '../ops/crm/contacts-read.js';
import type { CrmContactsUpdateInput } from '../ops/crm/contacts-update.js';
import { crmContactsUpdateMutatingRetryPolicy } from '../ops/crm/contacts-update.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type {
  CrmContactsReadResult,
  CrmContactsUpdateResult,
  Phase1AdapterHandlers,
} from './contracts.js';
import {
  mapCanonicalFieldsToVendor,
  mapHubSpotContactToCanonical,
} from '../ops/shared/field-map.js';
import {
  optionalFilterString,
  readProfileFilters,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR_HUBSPOT = `hubspot`;
const HUBSPOT_API_BASE = `https://api.hubapi.com`;
const DEFAULT_LIST_LIMIT = 100;
/** HubSpot-defined association: call → contact */
const HUBSPOT_CALL_TO_CONTACT_ASSOCIATION_TYPE_ID = 194;
const HUBSPOT_LOG_MODE_CALL = `call`;
const HUBSPOT_LOG_MODE_CONTACT = `contact`;

/**
 * Builds HubSpot CRM handlers; non-CRM ops remain stubbed.
 */
export function createHubspotHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR_HUBSPOT);
  return {
    listContactsRaw: listHubspotContactsRaw,
    patchContactRaw: patchHubspotContactRaw,
    sendEmailRaw: stub.sendEmailRaw,
    createMeetingRaw: createHubspotMeetingRaw,
    cancelMeetingRaw: cancelHubspotMeetingRaw,
    triggerCallRaw: stub.triggerCallRaw,
    acceptTranscriptionRaw: stub.acceptTranscriptionRaw,
  };

}

/**
 * Lists CRM contacts via HubSpot v3 objects API.
 *
 * @param ctx - Hydrated run context.
 * @param input - Op input (`limit`, `cursor`).
 */
async function listHubspotContactsRaw(
  ctx: IntegrationRunContext<CrmContactsReadInput>,
  input: CrmContactsReadInput,
): Promise<CrmContactsReadResult> {

  const limit = input.limit ?? DEFAULT_LIST_LIMIT;
  let url =
    `${HUBSPOT_API_BASE}/crm/v3/objects/contacts?limit=${limit}`;
  if (input.cursor) {
    url += `&after=${encodeURIComponent(input.cursor)}`;
  }
  const response = await authenticatedOutboundFetch(ctx, {
    method: `GET`,
    url,
  });
  const body = await readJsonBody(response);
  const paging = body.paging as { next?: { after?: string } } | undefined;
  const results = body.results;
  const raw = Array.isArray(results) ? results : [];
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const contacts = raw.map((row) => {
    if (!row || typeof row !== `object`) {
      return row;
    }
    return mapHubSpotContactToCanonical(
      row as { id?: string; properties?: Record<string, unknown> },
      fieldMap,
    );
  });
  return {
    contacts,
    nextCursor: paging?.next?.after,
  };

}

/**
 * Partial-updates one HubSpot contact with allowlisted fields in op layer.
 *
 * @param ctx - Hydrated run context.
 * @param input - External id + canonical field patch.
 */
async function patchHubspotContactRaw(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
): Promise<CrmContactsUpdateResult> {

  const filters = readProfileFilters(ctx.binding);
  const logMode =
    optionalFilterString(filters, `logMode`) ?? HUBSPOT_LOG_MODE_CALL;

  if (logMode === HUBSPOT_LOG_MODE_CONTACT) {
    return patchHubspotContactProperties(ctx, input);
  }
  return logHubspotCallOnContact(ctx, input, filters);

}

async function patchHubspotContactProperties(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
): Promise<CrmContactsUpdateResult> {

  const allowlist = ctx.binding.writeAllowlist ?? [];
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const properties = mapCanonicalFieldsToVendor(
    input.fields as Record<string, unknown>,
    fieldMap,
    allowlist,
  );
  if (Object.keys(properties).length === 0) {
    return { externalId: input.externalId, updated: false };
  }
  const url =
    `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/${input.externalId}`;
  await authenticatedOutboundFetch(ctx, {
    method: `PATCH`,
    url,
    body: JSON.stringify({ properties }),
    mutatingRetryPolicy: crmContactsUpdateMutatingRetryPolicy,
  });
  return { externalId: input.externalId, updated: true };

}

/**
 * Logs a completed call on the contact timeline (CRM → Calls) instead of custom contact fields.
 *
 * @see https://developers.hubspot.com/docs/api-reference/crm-calls-v3/guide
 */
async function logHubspotCallOnContact(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
  filters: Record<string, unknown>,
): Promise<CrmContactsUpdateResult> {

  const allowlist = ctx.binding.writeAllowlist ?? [];
  const fields = input.fields as Record<string, unknown>;
  const allowed = new Set(allowlist);
  const sections: string[] = [];
  let title = `Askable call`;

  if (allowed.has(`callSummary`) && fields.callSummary != null) {
    title = String(fields.callSummary).slice(0, 200);
    sections.push(`Summary:\n${String(fields.callSummary)}`);
  }
  if (allowed.has(`callNotes`) && fields.callNotes != null) {
    sections.push(`Notes:\n${String(fields.callNotes)}`);
  }
  if (allowed.has(`disposition`) && fields.disposition != null) {
    sections.push(`Disposition:\n${String(fields.disposition)}`);
  }

  let recordingUrl: string | undefined;
  if (allowed.has(`transcriptRef`) && fields.transcriptRef != null) {
    const ref = String(fields.transcriptRef).trim();
    if (/^https?:\/\//i.test(ref)) {
      recordingUrl = ref;
    } else {
      sections.push(`Transcript:\n${ref}`);
    }
  }

  if (sections.length === 0 && !recordingUrl) {
    return { externalId: input.externalId, updated: false };
  }

  const properties: Record<string, string> = {
    hs_timestamp: new Date().toISOString(),
    hs_call_status: `COMPLETED`,
    hs_call_direction:
      optionalFilterString(filters, `callDirection`) ?? `OUTBOUND`,
    hs_call_title: title,
    hs_call_body: sections.join(`\n\n`) || title,
  };
  if (recordingUrl) {
    properties.hs_call_recording_url = recordingUrl;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${HUBSPOT_API_BASE}/crm/v3/objects/calls`,
    body: JSON.stringify({
      properties,
      associations: [
        {
          to: { id: input.externalId },
          types: [
            {
              associationCategory: `HUBSPOT_DEFINED`,
              associationTypeId: HUBSPOT_CALL_TO_CONTACT_ASSOCIATION_TYPE_ID,
            },
          ],
        },
      ],
    }),
    mutatingRetryPolicy: crmContactsUpdateMutatingRetryPolicy,
  });

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `HubSpot call log failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  return { externalId: input.externalId, updated: true };

}

/**
 * Creates a HubSpot CRM meeting object (H25).
 */
async function createHubspotMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const properties: Record<string, string> = {
    hs_meeting_title: input.title,
    hs_meeting_start_time: input.startAt,
    hs_meeting_end_time: input.endAt,
    hs_timestamp: input.startAt,
    hs_meeting_outcome: `SCHEDULED`,
  };
  if (input.attendeeEmails?.[0]) {
    properties.hs_meeting_body =
      `Attendee: ${input.attendeeEmails.join(`, `)}`;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${HUBSPOT_API_BASE}/crm/v3/objects/meetings`,
    body: JSON.stringify({ properties }),
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `HubSpot meeting create failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  const id = typeof body.id === `string` ? body.id : undefined;
  if (!id) {
    throw new Error(`HubSpot meeting response missing id`);
  }
  return { externalMeetingId: id, status: `scheduled` };

}

/**
 * Cancels a HubSpot meeting by setting outcome to CANCELED (H25).
 */
async function cancelHubspotMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const note = input.reason ?? `Cancelled via Askable integration`;
  await authenticatedOutboundFetch(ctx, {
    method: `PATCH`,
    url:
      `${HUBSPOT_API_BASE}/crm/v3/objects/meetings/${encodeURIComponent(input.externalMeetingId)}`,
    body: JSON.stringify({
      properties: {
        hs_meeting_outcome: `CANCELED`,
        hs_internal_meeting_notes: note,
      },
    }),
  });
  return { externalMeetingId: input.externalMeetingId, cancelled: true };

}
