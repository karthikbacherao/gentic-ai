import { describe, expect, it, afterEach } from 'vitest';
import {
  isDemoRoutePath,
  isLegacyDbOpsPath,
  isProdOperatorHost,
} from '@/lib/gentic/prod-operator-host';

describe('prod-operator-host', () => {
  const originalHost = process.env.GENTIC_OPERATOR_PROD_HOST;

  afterEach(() => {
    if (originalHost === undefined) {
      delete process.env.GENTIC_OPERATOR_PROD_HOST;
    } else {
      process.env.GENTIC_OPERATOR_PROD_HOST = originalHost;
    }
  });

  it('detects app.gentic.in as prod operator host', () => {
    expect(isProdOperatorHost('app.gentic.in')).toBe(true);
    expect(isProdOperatorHost('app.gentic.in:443')).toBe(true);
    expect(isProdOperatorHost('localhost:3000')).toBe(false);
  });

  it('respects GENTIC_OPERATOR_PROD_HOST override', () => {
    process.env.GENTIC_OPERATOR_PROD_HOST = 'staging.gentic.in';
    expect(isProdOperatorHost('staging.gentic.in')).toBe(true);
  });

  it('flags demo route prefixes', () => {
    expect(isDemoRoutePath('/ai-agent/demo')).toBe(true);
    expect(isDemoRoutePath('/website-agent/foo')).toBe(true);
    expect(isDemoRoutePath('/agents')).toBe(false);
  });

  it('flags legacy db ops API path', () => {
    expect(isLegacyDbOpsPath('/api/db/ops')).toBe(true);
    expect(isLegacyDbOpsPath('/api/gentic/admin/agents')).toBe(false);
  });
});
