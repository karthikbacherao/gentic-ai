import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.resend.api */
export const resendApiScoping: IntegrationScopingBundle = {
  key: `integration.scoping.resend.api`,
  vendor: `resend`,
  connectionKind: `api`,
  title: `Resend — API key (send only)`,
  steps: [
    `Resend dashboard → API Keys → Create API Key`,
    `Sending access only; do not grant full account keys to integrations`,
    `Verify domain before production sends`,
    `Profile filters: from or fromEmail (verified sender)`,
  ],
  requiredForOps: [`email.send`],
  antiPatterns: [
    `Full-access keys in tenant connections`,
    `Unverified from domains in production`,
  ],
  docLinks: [
    {
      label: `Resend API`,
      url: `https://resend.com/docs/api-reference/emails/send-email`,
    },
  ],
};
