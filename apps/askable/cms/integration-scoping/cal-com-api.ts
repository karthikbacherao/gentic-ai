import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.cal_com.api */
export const calComApiScoping: IntegrationScopingBundle = {
  key: `integration.scoping.cal_com.api`,
  vendor: `cal_com`,
  connectionKind: `api`,
  title: `Cal.com — API key (bookings v2)`,
  steps: [
    `Settings → Developer → API Keys → Create key`,
    `Grant bookings read/write for the event types you will schedule`,
    `Copy the API key once; Askable stores it write-only after save`,
    `Note the numeric eventTypeId for profile filters on calendar ops`,
  ],
  requiredForOps: [`calendar.meeting.create`, `calendar.meeting.cancel`],
  antiPatterns: [
    `Account-wide admin keys when a scoped bookings key is available`,
    `Embedding API keys in public booking pages or widgets`,
  ],
  docLinks: [
    {
      label: `Cal.com API v2 bookings`,
      url: `https://cal.com/docs/api-reference/v2/bookings/create-a-booking`,
    },
    {
      label: `Cal.com authentication`,
      url: `https://cal.com/docs/api-reference/v2/introduction`,
    },
  ],
};
