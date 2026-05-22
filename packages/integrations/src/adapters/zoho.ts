/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/zoho
 *
 * Zoho CRM + Mail + Calendar adapter (H17, H22).
 */

import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
import type { CrmContactsReadInput } from '../ops/crm/contacts-read.js';
import type { CrmContactsUpdateInput } from '../ops/crm/contacts-update.js';
import { crmContactsUpdateMutatingRetryPolicy } from '../ops/crm/contacts-update.js';
import type { EmailSendInput } from '../ops/email/send.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type {
  CrmContactsReadResult,
  CrmContactsUpdateResult,
  Phase1AdapterHandlers,
} from './contracts.js';
import {
  mapCanonicalFieldsToVendor,
  mapVendorRecordToCanonical,
} from '../ops/shared/field-map.js';
import { readConnectionSecretPlaintext } from './connection-secret.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `zoho`;
const DEFAULT_LIMIT = 100;

export function createZohoHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    listContactsRaw: listZohoContactsRaw,
    patchContactRaw: patchZohoContactRaw,
    sendEmailRaw: sendZohoEmailRaw,
    createMeetingRaw: createZohoMeetingRaw,
    cancelMeetingRaw: cancelZohoMeetingRaw,
    triggerCallRaw: stub.triggerCallRaw,
    acceptTranscriptionRaw: stub.acceptTranscriptionRaw,
  };

}

async function zohoToken(ctx: IntegrationRunContext): Promise<string> {
  return readConnectionSecretPlaintext(ctx);
}

async function zohoAuthHeaders(
  ctx: IntegrationRunContext,
  extra?: Record<string, string>,
): Promise<Record<string, string>> {

  const token = await zohoToken(ctx);
  return {
    Authorization: `Zoho-oauthtoken ${token}`,
    ...extra,
  };

}

function zohoCrmBase(ctx: IntegrationRunContext): string {

  const filters = readProfileFilters(ctx.binding);
  const domain =
    optionalFilterString(filters, `apiDomain`) ?? `https://www.zohoapis.com`;
  return `${domain.replace(/\/$/, ``)}/crm/v3`;

}

async function zohoFetch(
  ctx: IntegrationRunContext,
  init: {
    method: string;
    url: string;
    body?: string;
    mutatingRetryPolicy?: Parameters<
      typeof authenticatedOutboundFetch
    >[1][`mutatingRetryPolicy`];
  },
): Promise<Response> {

  const headers = await zohoAuthHeaders(
    ctx,
    init.body ? { 'Content-Type': `application/json` } : {},
  );
  return ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: VENDOR,
    method: init.method,
    url: init.url,
    headers,
    body: init.body,
    idempotent: init.method.toUpperCase() === `GET`,
    mutatingRetryPolicy: init.mutatingRetryPolicy,
  });

}

async function listZohoContactsRaw(
  ctx: IntegrationRunContext<CrmContactsReadInput>,
  input: CrmContactsReadInput,
): Promise<CrmContactsReadResult> {

  const limit = input.limit ?? DEFAULT_LIMIT;
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const fields = [`id`, ...new Set(Object.values(fieldMap))].join(`,`);

  let url =
    `${zohoCrmBase(ctx)}/Contacts?fields=${encodeURIComponent(fields)}` +
    `&per_page=${limit}`;
  if (input.cursor) {
    url += `&page_token=${encodeURIComponent(input.cursor)}`;
  }

  const response = await zohoFetch(ctx, { method: `GET`, url });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Zoho CRM list contacts failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const data = Array.isArray(body.data) ? body.data : [];
  const contacts = data.map((row) => {
    if (!row || typeof row !== `object`) {
      return row;
    }
    const rec = row as Record<string, unknown>;
    const id = typeof rec.id === `string` ? rec.id : undefined;
    return mapVendorRecordToCanonical(id, rec, fieldMap);
  });

  const info = body.info as { next_page_token?: string } | undefined;
  return {
    contacts,
    nextCursor: info?.next_page_token,
  };

}

async function patchZohoContactRaw(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
): Promise<CrmContactsUpdateResult> {

  const allowlist = ctx.binding.writeAllowlist ?? [];
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const mapped = mapCanonicalFieldsToVendor(
    input.fields as Record<string, unknown>,
    fieldMap,
    allowlist,
  );
  if (Object.keys(mapped).length === 0) {
    return { externalId: input.externalId, updated: false };
  }

  const url = `${zohoCrmBase(ctx)}/Contacts/${encodeURIComponent(input.externalId)}`;
  await zohoFetch(ctx, {
    method: `PUT`,
    url,
    body: JSON.stringify({
      data: [{ id: input.externalId, ...mapped }],
    }),
    mutatingRetryPolicy: crmContactsUpdateMutatingRetryPolicy,
  });
  return { externalId: input.externalId, updated: true };

}

async function sendZohoEmailRaw(
  ctx: IntegrationRunContext<EmailSendInput>,
  input: EmailSendInput,
): Promise<{ accepted: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const fromEmail = requireFilterString(filters, `fromEmail`);
  const accountId = requireFilterString(filters, `mailAccountId`);

  const payload = {
    fromAddress: fromEmail,
    toAddress: input.to.join(`,`),
    subject: input.subject,
    content: input.bodyHtml ?? input.bodyText ?? input.subject,
    mailFormat: input.bodyHtml ? `html` : `plaintext`,
  };

  const domain =
    optionalFilterString(filters, `mailApiDomain`) ??
    `https://mail.zoho.com`;
  const url =
    `${domain.replace(/\/$/, ``)}/api/accounts/${encodeURIComponent(accountId)}/messages`;
  const response = await zohoFetch(ctx, {
    method: `POST`,
    url,
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await readJsonBody(response);
    throw new Error(
      `Zoho Mail send failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  return { accepted: true };

}

async function createZohoMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const filters = readProfileFilters(ctx.binding);
  const calendarUid = requireFilterString(filters, `calendarUid`);
  const attendeeEmail =
    input.attendeeEmails?.[0] ??
    requireFilterString(filters, `defaultAttendeeEmail`);

  const payload = {
    title: input.title,
    dateandtime: {
      start: input.startAt,
      end: input.endAt,
      timezone: input.timeZone,
    },
    attendees: [{ email: attendeeEmail }],
  };

  const domain =
    optionalFilterString(filters, `calendarApiDomain`) ??
    `https://calendar.zoho.com`;
  const url =
    `${domain.replace(/\/$/, ``)}/api/v1/calendars/${encodeURIComponent(calendarUid)}/events`;
  const response = await zohoFetch(ctx, {
    method: `POST`,
    url,
    body: JSON.stringify(payload),
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Zoho Calendar create failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const events = body.events as Array<{ uid?: string }> | undefined;
  const uid = events?.[0]?.uid ?? (body.uid as string | undefined);
  if (!uid) {
    throw new Error(`Zoho Calendar response missing event uid`);
  }
  return { externalMeetingId: uid, status: `created` };

}

async function cancelZohoMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const calendarUid = requireFilterString(filters, `calendarUid`);

  const domain =
    optionalFilterString(filters, `calendarApiDomain`) ??
    `https://calendar.zoho.com`;
  const url =
    `${domain.replace(/\/$/, ``)}/api/v1/calendars/${encodeURIComponent(calendarUid)}/events/${encodeURIComponent(input.externalMeetingId)}`;
  const response = await zohoFetch(ctx, { method: `DELETE`, url });
  if (!response.ok && response.status !== 404) {
    const body = await readJsonBody(response);
    throw new Error(
      `Zoho Calendar cancel failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  return { externalMeetingId: input.externalMeetingId, cancelled: true };

}
