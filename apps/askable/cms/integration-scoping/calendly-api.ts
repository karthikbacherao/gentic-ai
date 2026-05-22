import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.calendly.api */
export const calendlyApiScoping: IntegrationScopingBundle = {
  key: `integration.scoping.calendly.api`,
  vendor: `calendly`,
  connectionKind: `api`,
  title: `Calendly — personal access token`,
  steps: [
    `Calendly → Integrations → API & Webhooks → Generate personal access token`,
    `Copy event type URI from scheduling page (filters.eventTypeUri)`,
    `Scopes implied by token; use org admin token only when required`,
  ],
  requiredForOps: [`calendar.meeting.create`, `calendar.meeting.cancel`],
  antiPatterns: [
    `Org-wide admin tokens on every tenant connection`,
    `Embedding tokens in public booking pages`,
  ],
  docLinks: [
    {
      label: `Calendly API`,
      url: `https://developer.calendly.com/api-docs`,
    },
  ],
};
