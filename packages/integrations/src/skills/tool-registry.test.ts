import { describe, expect, it } from 'vitest';

import {
  resolveIntegrationToolBinding,
} from './tool-registry.js';

describe(`integration tool registry`, () => {
  it(`maps legacy crm.update_contact to crm.contacts.update`, () => {
    const binding = resolveIntegrationToolBinding(`crm.update_contact`);
    expect(binding?.opId).toBe(`crm.contacts.update`);
  });

  it(`maps stable op id tool names`, () => {
    expect(resolveIntegrationToolBinding(`crm.contacts.read`)?.opId).toBe(
      `crm.contacts.read`,
    );
    expect(resolveIntegrationToolBinding(`email.send`)?.opId).toBe(
      `email.send`,
    );
  });
});
