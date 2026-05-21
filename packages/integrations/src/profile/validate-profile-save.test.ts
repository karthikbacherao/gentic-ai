import { describe, expect, it } from 'vitest';

import { IntegrationProfileValidationError } from './errors.js';
import { validateAndHashProfileSave } from './validate-profile-save.js';

describe(`validateAndHashProfileSave`, () => {
  it(`returns stable hash for valid hubspot profile`, () => {
    const result = validateAndHashProfileSave(`hubspot`, {
      connectorVersion: `hubspot-crm@1.0.0`,
      opConfigs: [
        {
          opId: `crm.contacts.read`,
          fieldMap: { email: `email` },
        },
      ],
    });
    expect(result.profileContentHash).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it(`rejects unknown opId`, () => {
    expect(() =>
      validateAndHashProfileSave(`hubspot`, {
        connectorVersion: `hubspot-crm@1.0.0`,
        opConfigs: [{ opId: `crm.unknown`, fieldMap: {} }],
      }),
    ).toThrow(IntegrationProfileValidationError);
  });

  it(`rejects vendor not allowed for op`, () => {
    expect(() =>
      validateAndHashProfileSave(`sendgrid`, {
        connectorVersion: `sendgrid@1.0.0`,
        opConfigs: [
          {
            opId: `crm.contacts.read`,
            fieldMap: { email: `email` },
          },
        ],
      }),
    ).toThrow(IntegrationProfileValidationError);
  });

  it(`rejects duplicate opId in profile`, () => {
    expect(() =>
      validateAndHashProfileSave(`hubspot`, {
        connectorVersion: `hubspot-crm@1.0.0`,
        opConfigs: [
          { opId: `crm.contacts.read`, fieldMap: {} },
          { opId: `crm.contacts.read`, fieldMap: {} },
        ],
      }),
    ).toThrow(IntegrationProfileValidationError);
  });
});
