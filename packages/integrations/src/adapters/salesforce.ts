/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/salesforce
 *
 * Salesforce REST CRM adapter (H15).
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
  mapVendorRecordToCanonical,
} from '../ops/shared/field-map.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `salesforce`;
const DEFAULT_API_VERSION = `v59.0`;
const DEFAULT_LIMIT = 100;

export function createSalesforceHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    listContactsRaw: listSalesforceContactsRaw,
    patchContactRaw: patchSalesforceContactRaw,
    sendEmailRaw: stub.sendEmailRaw,
    createMeetingRaw: createSalesforceEventRaw,
    cancelMeetingRaw: cancelSalesforceEventRaw,
    triggerCallRaw: stub.triggerCallRaw,
    acceptTranscriptionRaw: stub.acceptTranscriptionRaw,
  };

}

function salesforceApiBase(ctx: IntegrationRunContext): string {

  const filters = readProfileFilters(ctx.binding);
  const instanceUrl = requireFilterString(filters, `instanceUrl`).replace(
    /\/$/,
    ``,
  );
  const apiVersion =
    optionalFilterString(filters, `apiVersion`) ?? DEFAULT_API_VERSION;
  return `${instanceUrl}/services/data/${apiVersion}`;

}

async function listSalesforceContactsRaw(
  ctx: IntegrationRunContext<CrmContactsReadInput>,
  input: CrmContactsReadInput,
): Promise<CrmContactsReadResult> {

  const limit = input.limit ?? DEFAULT_LIMIT;
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const selectFields = new Set<string>([`Id`]);
  for (const vendorField of Object.values(fieldMap)) {
    selectFields.add(vendorField);
  }

  if (input.cursor) {
    const response = await authenticatedOutboundFetch(ctx, {
      method: `GET`,
      url: input.cursor,
    });
    return parseSalesforceQueryPage(response, fieldMap);
  }

  const soql =
    `SELECT ${[...selectFields].join(`, `)} FROM Contact ` +
    `ORDER BY LastModifiedDate DESC LIMIT ${limit}`;
  const url =
    `${salesforceApiBase(ctx)}/query?q=${encodeURIComponent(soql)}`;
  const response = await authenticatedOutboundFetch(ctx, { method: `GET`, url });
  return parseSalesforceQueryPage(response, fieldMap);

}

async function parseSalesforceQueryPage(
  response: Response,
  fieldMap: Record<string, string>,
): Promise<CrmContactsReadResult> {

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Salesforce query failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  const records = Array.isArray(body.records) ? body.records : [];
  const contacts = records.map((row) => {
    if (!row || typeof row !== `object`) {
      return row;
    }
    const rec = row as Record<string, unknown>;
    const { Id, attributes: _attributes, ...fields } = rec;
    return mapVendorRecordToCanonical(
      typeof Id === `string` ? Id : undefined,
      fields,
      fieldMap,
    );
  });
  const nextRecordsUrl =
    typeof body.nextRecordsUrl === `string` ? body.nextRecordsUrl : undefined;
  return { contacts, nextCursor: nextRecordsUrl };

}

async function patchSalesforceContactRaw(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
): Promise<CrmContactsUpdateResult> {

  const allowlist = ctx.binding.writeAllowlist ?? [];
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const payload = mapCanonicalFieldsToVendor(
    input.fields as Record<string, unknown>,
    fieldMap,
    allowlist,
  );
  if (Object.keys(payload).length === 0) {
    return { externalId: input.externalId, updated: false };
  }

  const url =
    `${salesforceApiBase(ctx)}/sobjects/Contact/${encodeURIComponent(input.externalId)}`;
  await authenticatedOutboundFetch(ctx, {
    method: `PATCH`,
    url,
    body: JSON.stringify(payload),
    mutatingRetryPolicy: crmContactsUpdateMutatingRetryPolicy,
  });
  return { externalId: input.externalId, updated: true };

}

async function createSalesforceEventRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const payload: Record<string, unknown> = {
    Subject: input.title,
    StartDateTime: input.startAt,
    EndDateTime: input.endAt,
    Description: input.attendeeEmails?.length
      ? `Attendees: ${input.attendeeEmails.join(`, `)}`
      : undefined,
  };
  const url = `${salesforceApiBase(ctx)}/sobjects/Event`;
  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url,
    body: JSON.stringify(payload),
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Salesforce Event create failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  const id = typeof body.id === `string` ? body.id : undefined;
  if (!id) {
    throw new Error(`Salesforce Event response missing id`);
  }
  return { externalMeetingId: id, status: `scheduled` };

}

async function cancelSalesforceEventRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const url =
    `${salesforceApiBase(ctx)}/sobjects/Event/${encodeURIComponent(input.externalMeetingId)}`;
  const response = await authenticatedOutboundFetch(ctx, {
    method: `DELETE`,
    url,
  });
  if (!response.ok && response.status !== 404) {
    const body = await readJsonBody(response);
    throw new Error(
      `Salesforce Event cancel failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  return { externalMeetingId: input.externalMeetingId, cancelled: true };

}
