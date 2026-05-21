import { IntegrationConnectionStatus } from '@repo/database/client';
import { describe, expect, it, vi } from 'vitest';

import { IntegrationConnectionCredentialsService } from './connection-credentials.js';
import { IntegrationConnectionInactiveError } from './errors.js';
import type { IntegrationCredentialsProvider } from './types.js';

function mockProvider(): IntegrationCredentialsProvider {
  return {
    accessSecret: vi.fn().mockResolvedValue('secret-value'),
    addSecretVersion: vi.fn().mockResolvedValue({
      versionResourceName: 'projects/p/secrets/s/versions/2',
      versionId: '2',
    }),
    createSecret: vi.fn().mockResolvedValue({
      secretResourceName: 'projects/p/secrets/s',
    }),
    disableSecretVersion: vi.fn(),
  };
}

describe('IntegrationConnectionCredentialsService', () => {
  it('rejects secret access for soft-deleted connections', async () => {
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'conn-1',
          tenantId: 'tenant-a',
          vendor: 'hubspot',
          status: IntegrationConnectionStatus.SOFT_DELETED,
          secretResourceName: 'projects/p/secrets/s',
          secretVersion: '1',
        }),
      },
    };

    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      mockProvider(),
    );

    await expect(service.resolveActiveConnectionSecret('conn-1', 'tenant-a')).rejects.toBeInstanceOf(
      IntegrationConnectionInactiveError,
    );
  });

  it('persistValidatedSecret does not write SM when validation fails', async () => {
    const provider = mockProvider();
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
    };

    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      provider,
    );

    await expect(
      service.persistValidatedSecret({
        tenantId: 'tenant-a',
        vendor: 'hubspot',
        plaintext: 'bad',
        validate: async () => {
          throw new Error('401');
        },
        gcpSecretId: 'askable-int-tenant-a',
      }),
    ).rejects.toThrow('401');

    expect(provider.addSecretVersion).not.toHaveBeenCalled();
    expect(provider.createSecret).not.toHaveBeenCalled();
  });
});
