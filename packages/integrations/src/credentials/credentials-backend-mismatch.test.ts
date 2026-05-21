import { IntegrationConnectionStatus, IntegrationSecretBackend } from '@repo/database/client';
import { describe, expect, it, vi } from 'vitest';

import { IntegrationConnectionCredentialsService } from './connection-credentials.js';
import { IntegrationSecretBackendMismatchError } from './errors.js';

function mockProvider() {
  return {
    accessSecret: vi.fn(),
    addSecretVersion: vi.fn(),
    createSecret: vi.fn(),
  };
}

describe(`secret backend mismatch`, () => {
  it(`rejects GCP connection when env expects Vault`, async () => {
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn().mockResolvedValue({
          id: `conn-1`,
          tenantId: `tenant-a`,
          vendor: `hubspot`,
          status: IntegrationConnectionStatus.ACTIVE,
          secretBackend: IntegrationSecretBackend.GCP_SECRET_MANAGER,
          secretResourceName: `projects/p/secrets/s`,
          secretVersion: `1`,
        }),
      },
    };

    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      mockProvider() as never,
      IntegrationSecretBackend.SUPABASE_VAULT,
    );

    await expect(
      service.resolveActiveConnectionSecret(`conn-1`, `tenant-a`),
    ).rejects.toBeInstanceOf(IntegrationSecretBackendMismatchError);
  });
});
