import { describe, expect, it } from 'vitest';

import { computeProfileContentHash } from './compute-profile-content-hash.js';

describe(`computeProfileContentHash`, () => {
  it(`is stable for reordered op configs`, () => {
    const base = {
      connectorVersion: `hubspot-crm@1.0.0`,
      cron: `0 */6 * * *`,
      timeZone: `UTC`,
      dedupeKeyTemplate: null,
    };
    const a = computeProfileContentHash({
      ...base,
      opConfigs: [
        { opId: `crm.contacts.update`, fieldMap: {}, writeAllowlist: [`a`] },
        { opId: `crm.contacts.read`, fieldMap: { email: `email` } },
      ],
    });
    const b = computeProfileContentHash({
      ...base,
      opConfigs: [
        { opId: `crm.contacts.read`, fieldMap: { email: `email` } },
        { opId: `crm.contacts.update`, fieldMap: {}, writeAllowlist: [`a`] },
      ],
    });
    expect(a).toBe(b);
    expect(a).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it(`changes when connector version changes`, () => {
    const payload = {
      connectorVersion: `hubspot-crm@1.0.0`,
      opConfigs: [{ opId: `crm.contacts.read`, fieldMap: {} }],
    };
    const v1 = computeProfileContentHash(payload);
    const v2 = computeProfileContentHash({
      ...payload,
      connectorVersion: `hubspot-crm@1.0.1`,
    });
    expect(v1).not.toBe(v2);
  });
});
