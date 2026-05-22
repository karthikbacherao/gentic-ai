import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.zoho.crm */
export const zohoCrmScoping: IntegrationScopingBundle = {
  key: `integration.scoping.zoho.crm`,
  vendor: `zoho`,
  connectionKind: `crm`,
  title: `Zoho — CRM + Mail + Calendar (OAuth token)`,
  steps: [
    `Zoho API Console → Self Client / Server-based app → generate refresh token`,
    `Scopes: ZohoCRM.modules.contacts.READ,ZohoCRM.modules.contacts.UPDATE`,
    `Add ZohoMail.messages.CREATE and ZohoCalendar.event.ALL for email/calendar ops`,
    `Paste OAuth access token as connection secret (Zoho-oauthtoken)`,
    `Set profile filters: apiDomain, mailAccountId, calendarUid, fromEmail`,
  ],
  requiredForOps: [
    `crm.contacts.read`,
    `crm.contacts.update`,
    `email.send`,
    `calendar.meeting.create`,
    `calendar.meeting.cancel`,
  ],
  antiPatterns: [
    `ZohoCRM.modules.ALL when contacts scope suffices`,
    `Sharing one org token across unrelated tenants`,
  ],
  docLinks: [
    {
      label: `Zoho CRM API`,
      url: `https://www.zoho.com/crm/developer/docs/api/v3/`,
    },
  ],
};
