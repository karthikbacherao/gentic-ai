import { describe, expect, it, vi } from 'vitest';

import { IntegrationPullSyncExecutor } from './pull-sync-executor.js';
import type { PullSyncJobEnvelope } from './types.js';

describe(`IntegrationPullSyncExecutor`, () => {
  const envelope: PullSyncJobEnvelope = {
    tenantId: `t1`,
    connectionId: `c1`,
    opId: `crm.contacts.read`,
    profileContentHash: `sha256:abc`,
    connectorVersion: `hubspot-crm@1.0.0`,
    idempotencyKey: `pull:test`,
  };

  it(`writes changelog facts and advances cursor on success`, async () => {
    const integrationSyncState = {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
    };
    const integrationChangelogFact = {
      createMany: vi.fn().mockResolvedValue({ count: 2 }),
    };
    const prisma = {
      integrationSyncState,
      integrationChangelogFact,
    };

    const runner = {
      executeRun: vi
        .fn()
        .mockResolvedValueOnce({
          contacts: [{ id: `1` }, { id: `2` }],
          nextCursor: null,
        }),
    };

    const executor = new IntegrationPullSyncExecutor(
      prisma as never,
      runner as never,
    );
    const result = await executor.execute(envelope, `hubspot`);

    expect(result.recordsWritten).toBe(2);
    expect(result.pagesFetched).toBe(1);
    expect(integrationChangelogFact.createMany).toHaveBeenCalled();
    expect(integrationSyncState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ lastError: null }),
      }),
    );
  });
});
