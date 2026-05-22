import type { IntegrationScopingBundle } from '@repo/integrations/admin';

import { askableTelephonyScoping } from './askable-telephony';
import { calComApiScoping } from './cal-com-api';
import { calendlyApiScoping } from './calendly-api';
import { googleWorkspaceScoping } from './google-workspace';
import { hubspotCrmScoping } from './hubspot-crm';
import { leadsquaredCrmScoping } from './leadsquared-crm';
import { resendApiScoping } from './resend-api';
import { salesforceApiScoping } from './salesforce-api';
import { sendgridApiScoping } from './sendgrid-api';
import { smtpConfigScoping } from './smtp-config';
import { zohoCrmScoping } from './zoho-crm';

export const INTEGRATION_SCOPING_BUNDLES: IntegrationScopingBundle[] = [
  hubspotCrmScoping,
  salesforceApiScoping,
  leadsquaredCrmScoping,
  zohoCrmScoping,
  sendgridApiScoping,
  resendApiScoping,
  smtpConfigScoping,
  calComApiScoping,
  calendlyApiScoping,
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
  calComApiScoping,
  calendlyApiScoping,
  googleWorkspaceScoping,
  hubspotCrmScoping,
  leadsquaredCrmScoping,
  resendApiScoping,
  salesforceApiScoping,
  sendgridApiScoping,
  smtpConfigScoping,
  zohoCrmScoping,
};
