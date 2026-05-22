import { describe, expect, it } from 'vitest';

import {
  ADAPTER_KEY_CREATE_MEETING,
  ADAPTER_KEY_LIST_CONTACTS,
  ADAPTER_KEY_SEND_EMAIL,
  ADAPTER_KEY_TRIGGER_CALL,
} from './contracts.js';
import { IntegrationUnknownVendorError } from './errors.js';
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

  it(`wires sendgrid sendEmailRaw`, () => {
    const record = resolveAdapterRecord(`sendgrid`);
    expect(typeof record[ADAPTER_KEY_SEND_EMAIL]).toBe(`function`);
  });

  it(`wires cal_com calendar handlers`, () => {
    const record = resolveAdapterRecord(`cal_com`);
    expect(typeof record[ADAPTER_KEY_CREATE_MEETING]).toBe(`function`);
  });

  it(`wires askable triggerCallRaw`, () => {
    const record = resolveAdapterRecord(`askable`);
    expect(typeof record[ADAPTER_KEY_TRIGGER_CALL]).toBe(`function`);
  });

  it(`wires salesforce listContactsRaw`, () => {
    const record = resolveAdapterRecord(`salesforce`);
    expect(typeof record[ADAPTER_KEY_LIST_CONTACTS]).toBe(`function`);
  });

  it('rejects unknown vendor', () => {
    expect(() => resolveAdapterRecord(`unknown_vendor`)).toThrow(
      IntegrationUnknownVendorError,
    );
  });
});
