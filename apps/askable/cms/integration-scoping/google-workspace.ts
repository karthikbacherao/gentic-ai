import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.google.workspace */
export const googleWorkspaceScoping: IntegrationScopingBundle = {
  key: `integration.scoping.google.workspace`,
  vendor: `google`,
  connectionKind: `workspace`,
  title: `Google — service account / OAuth (mail + calendar)`,
  steps: [
    `Google Cloud Console → APIs & Services → Enable Gmail API and Google Calendar API`,
    `Create service account or OAuth client per org policy`,
    `Domain-wide delegation: scope https://www.googleapis.com/auth/gmail.send for email.send`,
    `Calendar: https://www.googleapis.com/auth/calendar.events for meeting ops`,
  ],
  requiredForOps: [
    `email.send`,
    `calendar.meeting.create`,
    `calendar.meeting.cancel`,
  ],
  antiPatterns: [
    `https://mail.google.com/ full mailbox scope unless required`,
    `Drive or Admin SDK scopes on the same credential`,
  ],
  docLinks: [
    {
      label: `Gmail API scopes`,
      url: `https://developers.google.com/gmail/api/auth/scopes`,
    },
    {
      label: `Calendar API`,
      url: `https://developers.google.com/calendar/api/guides/auth`,
    },
  ],
};
