/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/leadsquared
 *
 * LeadSquared CRM adapter (H16).
 */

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
  readConnectionSecretPlaintext,
  parseJsonConnectionSecret,
} from './connection-secret.js';
import {
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `leadsquared`;
const DEFAULT_LIMIT = 100;

interface LeadSquaredKeys {
  accessKey: string;
  secretKey: string;
  apiHost?: string;
}

export function createLeadsquaredHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    listContactsRaw: listLeadsquaredContactsRaw,
    patchContactRaw: patchLeadsquaredContactRaw,
    sendEmailRaw: stub.sendEmailRaw,
    createMeetingRaw: stub.createMeetingRaw,
    cancelMeetingRaw: stub.cancelMeetingRaw,
    triggerCallRaw: stub.triggerCallRaw,
    acceptTranscriptionRaw: stub.acceptTranscriptionRaw,
  };

}

async function resolveLeadSquaredKeys(
  ctx: IntegrationRunContext,
): Promise<LeadSquaredKeys> {

  const plaintext = await readConnectionSecretPlaintext(ctx);
  const parsed = parseJsonConnectionSecret<LeadSquaredKeys>(plaintext);
  if (parsed?.accessKey && parsed?.secretKey) {
    return parsed;
  }
  throw new Error(
    `LeadSquared connection secret must be JSON with accessKey and secretKey`,
  );

}

async function leadsquaredBase(ctx: IntegrationRunContext): Promise<string> {

  const filters = readProfileFilters(ctx.binding);
  const fromProfile = filters.apiHost;
  if (typeof fromProfile === `string` && fromProfile.trim()) {
    return fromProfile.trim().replace(/\/$/, ``);
  }
  const keys = await resolveLeadSquaredKeys(ctx);
  if (keys.apiHost) {
    return keys.apiHost.replace(/\/$/, ``);
  }
  throw new Error(
    `Profile filters.apiHost or secret apiHost is required for LeadSquared`,
  );

}

function authQuery(keys: LeadSquaredKeys): string {

  return (
    `accessKey=${encodeURIComponent(keys.accessKey)}` +
    `&secretKey=${encodeURIComponent(keys.secretKey)}`
  );

}

async function listLeadsquaredContactsRaw(
  ctx: IntegrationRunContext<CrmContactsReadInput>,
  input: CrmContactsReadInput,
): Promise<CrmContactsReadResult> {

  const keys = await resolveLeadSquaredKeys(ctx);
  const limit = input.limit ?? DEFAULT_LIMIT;
  const pageIndex = input.cursor ? Number(input.cursor) : 1;
  const fieldMap = ctx.binding.effectiveFieldMap ?? {};
  const includeCsv = [
    `ProspectID`,
    ...new Set(Object.values(fieldMap)),
  ].join(`,`);

  const base = await leadsquaredBase(ctx);
  const url = `${base}/v2/LeadManagement.svc/Leads.Get?${authQuery(keys)}`;
  const response = await ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: VENDOR,
    method: `POST`,
    url,
    headers: { 'Content-Type': `application/json` },
    body: JSON.stringify({
      Parameter: {
        LookupName: `CreatedOn`,
        LookupValue: `2000-01-01`,
        SqlOperator: `>`,
      },
      Columns: { Include_CSV: includeCsv },
      Paging: { PageIndex: pageIndex, PageSize: limit },
    }),
    idempotent: false,
  });

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `LeadSquared Leads.Get failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  const rows = Array.isArray(body) ? body : [];
  const contacts = rows.map((row) => {
    if (!row || typeof row !== `object`) {
      return row;
    }
    const rec = row as Record<string, unknown>;
    const id =
      typeof rec.ProspectID === `string`
        ? rec.ProspectID
        : typeof rec.LeadId === `string`
          ? rec.LeadId
          : undefined;
    return mapVendorRecordToCanonical(id, rec, fieldMap);
  });

  const nextCursor =
    rows.length >= limit ? String(pageIndex + 1) : undefined;
  return { contacts, nextCursor };

}

async function patchLeadsquaredContactRaw(
  ctx: IntegrationRunContext<CrmContactsUpdateInput>,
  input: CrmContactsUpdateInput,
): Promise<CrmContactsUpdateResult> {

  const keys = await resolveLeadSquaredKeys(ctx);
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

  const attributes = Object.entries(mapped).map(([Attribute, Value]) => ({
    Attribute,
    Value,
  }));

  const base = await leadsquaredBase(ctx);
  const url =
    `${base}/v2/LeadManagement.svc/Lead.Update?` +
    `${authQuery(keys)}&leadId=${encodeURIComponent(input.externalId)}`;
  await ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: VENDOR,
    method: `POST`,
    url,
    headers: { 'Content-Type': `application/json` },
    body: JSON.stringify(attributes),
    idempotent: false,
    mutatingRetryPolicy: crmContactsUpdateMutatingRetryPolicy,
  });
  return { externalId: input.externalId, updated: true };

}
