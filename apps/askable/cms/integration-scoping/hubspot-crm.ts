import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.hubspot.crm — HubSpot private app (official scopes). */
export const hubspotCrmScoping: IntegrationScopingBundle = {
  key: `integration.scoping.hubspot.crm`,
  vendor: `hubspot`,
  connectionKind: `crm`,
  title: `HubSpot CRM — private app key`,
  steps: [
    `Settings → Integrations → Private Apps → Create private app`,
    `Scopes → CRM → crm.objects.contacts.read`,
    `Scopes → CRM → crm.objects.contacts.write`,
    `crm.contacts.update logs to the contact Calls timeline (no custom properties required)`,
    `Create app → copy the access token once (write-only in Askable after save)`,
  ],
  requiredForOps: [
    `crm.contacts.read`,
    `crm.contacts.update`,
    `calendar.meeting.create`,
    `calendar.meeting.cancel`,
  ],
  antiPatterns: [
    `Do not enable super-admin or account-wide export scopes`,
    `Avoid crm.objects.companies.* unless a future op requires it`,
    `Do not grant transactional email scopes on the CRM private app`,
  ],
  docLinks: [
    {
      label: `HubSpot private apps`,
      url: `https://developers.hubspot.com/docs/api/private-apps`,
    },
    {
      label: `CRM contacts API`,
      url: `https://developers.hubspot.com/docs/api/crm/contacts`,
    },
  ],
};
