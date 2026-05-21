import { describe, expect, it } from 'vitest';

import { buildPullSyncIdempotencyKey } from './idempotency-key.js';

describe(`buildPullSyncIdempotencyKey`, () => {
  it(`applies dedupeKeyTemplate placeholders`, () => {
    const key = buildPullSyncIdempotencyKey({
      tenantId: `t1`,
      connectionId: `c1`,
      opId: `crm.contacts.read`,
      profileContentHash: `sha256:abc`,
      connectorVersion: `hubspot-crm@1.0.0`,
      dedupeKeyTemplate: `crm:pull:{tenantId}:{connectionId}:{tickBucket}`,
      tickBucket: `2026-05-20T11`,
    });
    expect(key).toBe(`crm:pull:t1:c1:2026-05-20T11`);
  });

  it(`is stable without template`, () => {
    const input = {
      tenantId: `t1`,
      connectionId: `c1`,
      opId: `crm.contacts.read`,
      profileContentHash: `sha256:abc`,
      connectorVersion: `hubspot-crm@1.0.0`,
    };
    expect(buildPullSyncIdempotencyKey(input)).toBe(
      buildPullSyncIdempotencyKey(input),
    );
  });
});
