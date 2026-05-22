import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.smtp.config */
export const smtpConfigScoping: IntegrationScopingBundle = {
  key: `integration.scoping.smtp.config`,
  vendor: `smtp`,
  connectionKind: `smtp`,
  title: `SMTP — tenant mail relay`,
  steps: [
    `Obtain SMTP host, port, username, and app password from your mail provider`,
    `Store JSON secret: { "host", "port", "user", "pass", "secure": false }`,
    `Profile filters.fromEmail must match an allowed sender for the relay`,
    `Validate-on-save runs SMTP VERIFY against the relay`,
  ],
  requiredForOps: [`email.send`],
  antiPatterns: [
    `Shared mailbox credentials across tenants`,
    `Open relay without IP allowlisting`,
  ],
  docLinks: [
    {
      label: `Nodemailer SMTP transport`,
      url: `https://nodemailer.com/smtp/`,
    },
  ],
};
