/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/router
 *
 * Selects L7 adapter handlers by `IntegrationConnection.vendor` (§2.3).
 */

import { handlersToAdapterRecord } from './contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import { IntegrationUnknownVendorError } from './errors.js';
import { createAskableHandlers } from './askable.js';
import { createCalComHandlers } from './cal-com.js';
import { createCalendlyHandlers } from './calendly.js';
import { createGoogleHandlers } from './google.js';
import { createHubspotHandlers } from './hubspot.js';
import { createLeadsquaredHandlers } from './leadsquared.js';
import { createResendHandlers } from './resend.js';
import { createSalesforceHandlers } from './salesforce.js';
import { createSendgridHandlers } from './sendgrid.js';
import { createSmtpHandlers } from './smtp.js';
import { createZohoHandlers } from './zoho.js';
import { createStubVendorHandlers } from './stub-vendor.js';

/** Phase 1 vendors from Management Plan §4.6 (union of op allowlists). */
export const PHASE1_VENDOR_IDS = [
  `hubspot`,
  `salesforce`,
  `leadsquared`,
  `zoho`,
  `google`,
  `sendgrid`,
  `resend`,
  `smtp`,
  `calendly`,
  `cal_com`,
  `askable`,
] as const;

export type Phase1VendorId = (typeof PHASE1_VENDOR_IDS)[number];

type VendorHandlerFactory = () => Phase1AdapterHandlers;

const VENDOR_HANDLER_FACTORIES: Record<string, VendorHandlerFactory> = {
  hubspot: createHubspotHandlers,
  salesforce: createSalesforceHandlers,
  leadsquared: createLeadsquaredHandlers,
  zoho: createZohoHandlers,
  google: createGoogleHandlers,
  sendgrid: createSendgridHandlers,
  resend: createResendHandlers,
  smtp: createSmtpHandlers,
  calendly: createCalendlyHandlers,
  cal_com: createCalComHandlers,
  askable: createAskableHandlers,
};

/**
 * Resolves L7 handlers for a connection vendor after `connectionId` is known.
 *
 * @param vendor - `IntegrationConnection.vendor` string.
 * @returns Record wired to `ctx.adapters` for op `runViaAdapter` calls.
 *
 * Invariants:
 *
 * - Router runs only after connection resolution (§11.1 step 5).
 * - Unknown vendor strings throw; op `access.allowedVendors` is the first gate.
 */
export function resolveAdapterRecord(vendor: string): Record<string, unknown> {

  const factory = VENDOR_HANDLER_FACTORIES[vendor];
  if (!factory) {
    throw new IntegrationUnknownVendorError(vendor);
  }
  return handlersToAdapterRecord(factory());

}

/**
 * Lists vendors with a registered handler factory.
 */
export function listRegisteredVendors(): string[] {
  return Object.keys(VENDOR_HANDLER_FACTORIES).sort();
}
