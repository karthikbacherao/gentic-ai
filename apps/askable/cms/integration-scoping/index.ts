import type { IntegrationScopingBundle } from '@repo/integrations/admin';

import { askableTelephonyScoping } from './askable-telephony';
import { googleWorkspaceScoping } from './google-workspace';
import { hubspotCrmScoping } from './hubspot-crm';
import { salesforceApiScoping } from './salesforce-api';
import { sendgridApiScoping } from './sendgrid-api';

export const INTEGRATION_SCOPING_BUNDLES: IntegrationScopingBundle[] = [
  hubspotCrmScoping,
  salesforceApiScoping,
  sendgridApiScoping,
  googleWorkspaceScoping,
  askableTelephonyScoping,
];

const byVendorKind = new Map<string, IntegrationScopingBundle>(
  INTEGRATION_SCOPING_BUNDLES.map((bundle) => [
    `${bundle.vendor}:${bundle.connectionKind}`,
    bundle,
  ]),
);

const byVendor = new Map<string, IntegrationScopingBundle[]>();

for (const bundle of INTEGRATION_SCOPING_BUNDLES) {
  const list = byVendor.get(bundle.vendor) ?? [];
  list.push(bundle);
  byVendor.set(bundle.vendor, list);
}

/**
 * Resolves CMS scoping bundle by vendor + connection kind.
 */
export function getIntegrationScopingBundle(
  vendor: string,
  connectionKind: string,
): IntegrationScopingBundle | null {

  return byVendorKind.get(`${vendor}:${connectionKind}`) ?? null;

}

/**
 * Returns all scoping bundles for a vendor (e.g. hubspot → crm).
 */
export function listIntegrationScopingBundlesForVendor(
  vendor: string,
): IntegrationScopingBundle[] {

  return byVendor.get(vendor) ?? [];

}

export {
  askableTelephonyScoping,
  googleWorkspaceScoping,
  hubspotCrmScoping,
  salesforceApiScoping,
  sendgridApiScoping,
};
