import { describe, expect, it } from 'vitest';

import {
  parseSalesforceSecret,
  resolveIntegrationAuthHeaders,
} from './resolve-auth-headers.js';

describe(`resolveIntegrationAuthHeaders`, () => {
  it(`extracts Salesforce accessToken from JSON secret`, () => {
    const json = JSON.stringify({
      accessToken: `00Dxx!token`,
      instanceUrl: `https://myorg.my.salesforce.com`,
    });
    const headers = resolveIntegrationAuthHeaders(`salesforce`, json);
    expect(headers.Authorization).toBe(`Bearer 00Dxx!token`);
  });

  it(`uses plain token for HubSpot-style vendors`, () => {
    const headers = resolveIntegrationAuthHeaders(`hubspot`, `  pat-abc  `);
    expect(headers.Authorization).toBe(`Bearer pat-abc`);
  });
});

describe(`parseSalesforceSecret`, () => {
  it(`returns instanceUrl without trailing slash`, () => {
    const parsed = parseSalesforceSecret(
      JSON.stringify({
        accessToken: `t`,
        instanceUrl: `https://org.my.salesforce.com/`,
      }),
    );
    expect(parsed.instanceUrl).toBe(`https://org.my.salesforce.com`);
  });

  it(`accepts plain access token`, () => {
    expect(parseSalesforceSecret(`plain-token`).accessToken).toBe(`plain-token`);
  });
});
