import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.salesforce.api */
export const salesforceApiScoping: IntegrationScopingBundle = {
  key: `integration.scoping.salesforce.api`,
  vendor: `salesforce`,
  connectionKind: `api`,
  title: `Salesforce — connected app / integration user`,
  steps: [
    `Setup → Apps → App Manager → New Connected App`,
    `Enable OAuth settings only if Phase 2 OAuth is used; Phase 1 uses integration user + API token where supported`,
    `Profile / Permission Set → Object Settings → Contact: Read, Edit (not Delete unless required)`,
    `API Enabled on the integration user profile`,
    `Restrict IP ranges if your org policy requires it`,
  ],
  requiredForOps: [
    `crm.contacts.read`,
    `crm.contacts.update`,
    `calendar.meeting.create`,
    `calendar.meeting.cancel`,
  ],
  antiPatterns: [
    `View All Data / Modify All Data`,
    `Bulk API hard delete permissions`,
    `System Administrator profile for the integration user`,
  ],
  docLinks: [
    {
      label: `Salesforce REST API`,
      url: `https://developer.salesforce.com/docs/atlas.en-us.api_rest.meta/api_rest/`,
    },
  ],
};
