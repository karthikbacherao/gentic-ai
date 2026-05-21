import { describe, expect, it, vi } from 'vitest';

import { IntegrationToolDispatcher } from './tool-dispatcher.js';

describe(`IntegrationToolDispatcher`, () => {
  it(`dispatches with explicit connectionId`, async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn(),
        findFirst: vi.fn().mockResolvedValue({
          id: `conn-1`,
          vendor: `hubspot`,
          profile: {
            profileContentHash: `sha256:abc`,
            connectorVersion: `hubspot-crm@1.0.0`,
            opConfigs: [{ opId: `crm.contacts.update`, fieldMap: {} }],
          },
        }),
      },
    };

    const runner = {
      registry: { has: () => true },
      executeRun: vi.fn().mockResolvedValue({ updated: true }),
    };

    const dispatcher = new IntegrationToolDispatcher(
      prisma as never,
      runner as never,
    );

    const result = await dispatcher.dispatch({
      tenantId: `t1`,
      toolName: `crm.update_contact`,
      connectionId: `conn-1`,
      args: {
        tenantId: `t1`,
        contactId: `ext-9`,
        updates: { callNotes: `ok` },
        reason: `user asked`,
      },
    });

    expect(result.opId).toBe(`crm.contacts.update`);
    expect(result.connectionId).toBe(`conn-1`);
    expect(runner.executeRun).toHaveBeenCalledWith(
      expect.objectContaining({
        input: { externalId: `ext-9`, fields: { callNotes: `ok` } },
      }),
    );
  });
});
