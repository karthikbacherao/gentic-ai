import { describe, expect, it } from 'vitest';

import { InMemoryIntegrationMetricsCollector } from './metrics.js';

/** Allowed metric label dimensions (Design Spec §9.2 — no URL/path cardinality). */
const FORBIDDEN_SUBSTRINGS = [
  `https://`,
  `http://`,
  `Bearer `,
  `secret`,
  `password`,
  `/crm/v3/`,
];

describe(`metrics label cardinality`, () => {
  it(`uses bounded counter keys without high-cardinality paths`, () => {
    const metrics = new InMemoryIntegrationMetricsCollector();
    metrics.recordApiAttempt({
      tenantId: `tenant-a`,
      connectionId: `conn-1`,
      opId: `crm.contacts.read`,
      vendor: `hubspot`,
      httpMethod: `GET`,
      httpStatus: 503,
      errorClass: `transient`,
      vendorErrorCode: `HS503`,
    });
    metrics.recordApiOutcome({
      tenantId: `tenant-a`,
      connectionId: `conn-1`,
      opId: `crm.contacts.read`,
      vendor: `hubspot`,
      httpMethod: `GET`,
      httpStatus: 503,
      success: false,
    });
    metrics.recordRunComplete({
      tenantId: `tenant-a`,
      connectionId: `conn-1`,
      opId: `crm.contacts.read`,
      vendor: `hubspot`,
      capabilityTier: 1,
      outcome: `failure`,
      durationMs: 120,
    });

    for (const key of metrics.counters.keys()) {
      for (const forbidden of FORBIDDEN_SUBSTRINGS) {
        expect(key.toLowerCase()).not.toContain(forbidden.toLowerCase());
      }
      const parts = key.split(`|`);
      expect(parts.length).toBeLessThanOrEqual(10);
    }
  });

  it(`tenant limit counter keys only include tenantId`, () => {
    const metrics = new InMemoryIntegrationMetricsCollector();
    metrics.recordTenantLimitRejected(`tenant-a`);
    const keys = [...metrics.counters.keys()];
    expect(keys).toHaveLength(1);
    expect(keys[0]).toBe(`tenant_limit_rejected|tenant-a`);
  });
});
