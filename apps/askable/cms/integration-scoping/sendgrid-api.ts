import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.sendgrid.api */
export const sendgridApiScoping: IntegrationScopingBundle = {
  key: `integration.scoping.sendgrid.api`,
  vendor: `sendgrid`,
  connectionKind: `api`,
  title: `SendGrid — API key (mail send only)`,
  steps: [
    `Settings → API Keys → Create API Key`,
    `Permission → Restricted Access → Mail Send → Mail Send (only)`,
    `Store the key once; Askable shows masked suffix after save`,
  ],
  requiredForOps: [`email.send`],
  antiPatterns: [
    `Full Access API keys`,
    `Marketing Campaigns / Contacts permissions unless a future op requires them`,
  ],
  docLinks: [
    {
      label: `SendGrid API keys`,
      url: `https://docs.sendgrid.com/ui/account-and-settings/api-keys`,
    },
  ],
};
