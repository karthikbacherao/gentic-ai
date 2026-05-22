import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.leadsquared.crm */
export const leadsquaredCrmScoping: IntegrationScopingBundle = {
  key: `integration.scoping.leadsquared.crm`,
  vendor: `leadsquared`,
  connectionKind: `crm`,
  title: `LeadSquared — API access + secret key`,
  steps: [
    `Settings → API & Webhooks → API Keys → create access key + secret key`,
    `Note your API host (e.g. https://api-in21.leadsquared.com)`,
    `Store JSON secret: { "accessKey", "secretKey", "apiHost" }`,
    `Permission: Lead read + update only for integration user`,
  ],
  requiredForOps: [`crm.contacts.read`, `crm.contacts.update`],
  antiPatterns: [
    `Admin API keys shared across tenants`,
    `Bulk delete or export permissions`,
  ],
  docLinks: [
    {
      label: `LeadSquared API docs`,
      url: `https://apidocs.leadsquared.com/`,
    },
  ],
};
