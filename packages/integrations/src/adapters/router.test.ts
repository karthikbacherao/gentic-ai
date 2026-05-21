import { describe, expect, it } from 'vitest';

import { ADAPTER_KEY_LIST_CONTACTS } from './contracts.js';
import { IntegrationUnknownVendorError } from './errors.js';
import { IntegrationVendorNotImplementedError } from './errors.js';
import {
  listRegisteredVendors,
  resolveAdapterRecord,
} from './router.js';

describe('adapter router', () => {
  it('registers all Phase 1 vendors', () => {
    const vendors = listRegisteredVendors();
    expect(vendors).toContain(`hubspot`);
    expect(vendors).toContain(`salesforce`);
    expect(vendors).toContain(`askable`);
    expect(vendors.length).toBeGreaterThanOrEqual(11);
  });

  it('wires hubspot listContactsRaw', () => {
    const record = resolveAdapterRecord(`hubspot`);
    expect(typeof record[ADAPTER_KEY_LIST_CONTACTS]).toBe(`function`);
  });

  it('stub vendor throws on CRM read', async () => {
    const record = resolveAdapterRecord(`salesforce`);
    const handler = record[ADAPTER_KEY_LIST_CONTACTS] as (
      ctx: unknown,
      input: unknown,
    ) => Promise<unknown>;
    await expect(handler({}, {})).rejects.toBeInstanceOf(
      IntegrationVendorNotImplementedError,
    );
  });

  it('rejects unknown vendor', () => {
    expect(() => resolveAdapterRecord(`unknown_vendor`)).toThrow(
      IntegrationUnknownVendorError,
    );
  });
});
