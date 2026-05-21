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

import type { CrmContactsReadInput } from '../ops/crm/contacts-read.js';
import type { CrmContactsUpdateInput } from '../ops/crm/contacts-update.js';
import { crmContactsUpdateMutatingRetryPolicy } from '../ops/crm/contacts-update.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type {
  CrmContactsReadResult,
  CrmContactsUpdateResult,
  Phase1AdapterHandlers,
} from './contracts.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR_HUBSPOT = `hubspot`;
const HUBSPOT_API_BASE = `https://api.hubapi.com`;
const DEFAULT_LIST_LIMIT = 100;

/**
 * Builds HubSpot CRM handlers; non-CRM ops remain stubbed.
 */
export function createHubspotHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR_HUBSPOT);
  return {
    listContactsRaw: listHubspotContactsRaw,
    patchContactRaw: patchHubspotContactRaw,
    sendEmailRaw: stub.sendEmailRaw,
    createMeetingRaw: stub.createMeetingRaw,
    cancelMeetingRaw: stub.cancelMeetingRaw,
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
  const contacts = Array.isArray(results) ? results : [];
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

  const allowlist = new Set(ctx.binding.writeAllowlist ?? []);
  const properties: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input.fields)) {
    if (allowlist.size === 0 || allowlist.has(key)) {
      properties[key] = value;
    }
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
