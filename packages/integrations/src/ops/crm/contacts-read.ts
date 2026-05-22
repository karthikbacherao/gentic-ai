/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/crm/contacts-read
 *
 * `crm.contacts.read` — pull contacts with cursor (Plan §4.6).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import type { CadenceContract } from '../shared/cadence.js';
import { CRM_CONNECTOR_PIN_BY_VENDOR } from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const CRM_CONTACTS_READ_OP_ID = `crm.contacts.read`;

const CRM_VENDORS = [
  `hubspot`,
  `salesforce`,
  `leadsquared`,
  `zoho`,
] as const;

export const crmContactsReadInputSchema = z.object({
  limit: z.number().int().positive().max(500).optional(),
  cursor: z.string().optional(),
});

export type CrmContactsReadInput = z.infer<typeof crmContactsReadInputSchema>;

export const crmContactsReadFieldMapSchema = z.record(z.string(), z.string());

export const crmContactsReadDefaultFieldMapByVendor: Record<
  string,
  Record<string, string>
> = {
  hubspot: { email: `email`, firstName: `firstname`, lastName: `lastname` },
  salesforce: { email: `Email`, firstName: `FirstName`, lastName: `LastName` },
  leadsquared: {
    email: `EmailAddress`,
    firstName: `FirstName`,
    lastName: `LastName`,
  },
  zoho: { email: `Email`, firstName: `First_Name`, lastName: `Last_Name` },
};

export const crmContactsReadCadenceContract: CadenceContract = {
  supportedModes: [`pull_only`],
  defaultCronHint: `0 */6 * * *`,
  dedupeKeySegment: `crm:contacts:read`,
};

export const crmContactsReadAccess = {
  maxCapabilityTier: 1 as const,
  allowedVendors: CRM_VENDORS,
};

export const crmContactsReadMutatingRetryPolicy = NO_MUTATING_RETRY;

export { CRM_CONNECTOR_PIN_BY_VENDOR as crmContactsReadConnectorPins };

const ADAPTER_KEY = `listContactsRaw`;

/**
 * Pulls CRM contacts through the vendor adapter (H7).
 *
 * @param ctx - Hydrated run context from L5.
 */
export async function runCrmContactsRead(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = crmContactsReadInputSchema.parse(ctx.input);
  return runViaAdapter(ctx, CRM_CONTACTS_READ_OP_ID, ADAPTER_KEY, input);

}

export const crmContactsReadOperation: IntegrationOperation<
  CrmContactsReadInput,
  unknown
> = {
  opId: CRM_CONTACTS_READ_OP_ID,
  access: crmContactsReadAccess,
  run: runCrmContactsRead,
};
