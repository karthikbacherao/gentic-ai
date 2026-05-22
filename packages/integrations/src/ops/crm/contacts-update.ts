/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/crm/contacts-update
 *
 * `crm.contacts.update` — allowlisted partial writes (Plan §4.6.1).
 */

import { z } from 'zod';

import type { MutatingRetryPolicy } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import { CRM_CONNECTOR_PIN_BY_VENDOR } from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const CRM_CONTACTS_UPDATE_OP_ID = `crm.contacts.update`;

const CRM_VENDORS = [
  `hubspot`,
  `salesforce`,
  `leadsquared`,
  `zoho`,
] as const;

const DEFAULT_WRITABLE_FIELDS = [
  `callSummary`,
  `callNotes`,
  `transcriptRef`,
  `disposition`,
] as const;

export const crmContactsUpdateInputSchema = z.object({
  externalId: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

export type CrmContactsUpdateInput = z.infer<typeof crmContactsUpdateInputSchema>;

export const crmContactsUpdateWriteAllowlistSchema = z.array(z.string());

export const crmContactsUpdateDefaultWriteAllowlist = [...DEFAULT_WRITABLE_FIELDS];

/** Canonical → HubSpot property names for allowlisted transcription fields (H14). */
export const crmContactsUpdateDefaultFieldMapByVendor: Record<
  string,
  Record<string, string>
> = {
  hubspot: {
    callSummary: `call_summary`,
    callNotes: `call_notes`,
    transcriptRef: `transcript_ref`,
    disposition: `disposition`,
  },
  salesforce: {
    callSummary: `Call_Summary__c`,
    callNotes: `Call_Notes__c`,
    transcriptRef: `Transcript_Ref__c`,
    disposition: `Disposition__c`,
  },
  leadsquared: {
    callSummary: `mx_Call_Summary`,
    callNotes: `mx_Call_Notes`,
    transcriptRef: `mx_Transcript_Ref`,
    disposition: `mx_Disposition`,
  },
  zoho: {
    callSummary: `Call_Summary`,
    callNotes: `Call_Notes`,
    transcriptRef: `Transcript_Ref`,
    disposition: `Disposition`,
  },
};

export const crmContactsUpdateAccess = {
  maxCapabilityTier: 3 as const,
  allowedVendors: CRM_VENDORS,
};

/**
 * Bounded retries for allowlisted PATCH when vendor supports idempotency.
 */
export const crmContactsUpdateMutatingRetryPolicy: MutatingRetryPolicy = {
  allowRetry: true,
  maxAttempts: 3,
  retryableHttpStatuses: [408, 409, 425, 429, 502, 503, 504],
  backoff: { baseMs: 250, maxMs: 4000, jitterMs: 100 },
};

export { CRM_CONNECTOR_PIN_BY_VENDOR as crmContactsUpdateConnectorPins };

const ADAPTER_KEY = `patchContactRaw`;

/**
 * Applies allowlisted CRM field updates via adapter (H7).
 *
 * @param ctx - Hydrated run context; `binding.writeAllowlist` enforced in L7.
 */
export async function runCrmContactsUpdate(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = crmContactsUpdateInputSchema.parse(ctx.input);
  return runViaAdapter(ctx, CRM_CONTACTS_UPDATE_OP_ID, ADAPTER_KEY, input);

}

export const crmContactsUpdateOperation: IntegrationOperation<
  CrmContactsUpdateInput,
  unknown
> = {
  opId: CRM_CONTACTS_UPDATE_OP_ID,
  access: crmContactsUpdateAccess,
  run: runCrmContactsUpdate,
};
