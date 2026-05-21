/**
 * Credential lifecycle tests (mocked providers, H11 + H12).
 */

import {
  IntegrationConnectionStatus,
  IntegrationSecretBackend,
} from '@repo/database/client';
import { describe, expect, it, vi } from 'vitest';

import { IntegrationConnectionCredentialsService } from './connection-credentials.js';
import { IntegrationConnectionInactiveError } from './errors.js';
import { SupabaseVaultCredentialsProvider } from './supabase-vault.js';
import type { IntegrationCredentialsProvider } from './types.js';

function activeConnection(overrides?: Partial<{
  id: string;
  status: IntegrationConnectionStatus;
  secretBackend: IntegrationSecretBackend;
  secretResourceName: string;
}>) {
  return {
    id: overrides?.id ?? `conn-1`,
    tenantId: `tenant-a`,
    vendor: `hubspot`,
    status: overrides?.status ?? IntegrationConnectionStatus.ACTIVE,
    secretBackend:
      overrides?.secretBackend ??
      IntegrationSecretBackend.GCP_SECRET_MANAGER,
    secretResourceName:
      overrides?.secretResourceName ?? `projects/p/secrets/s`,
    secretVersion: `1`,
    displayName: `HubSpot`,
  };
}

function mockProvider(): IntegrationCredentialsProvider {
  return {
    accessSecret: vi.fn().mockResolvedValue(`rotated-secret`),
    addSecretVersion: vi.fn().mockResolvedValue({
      versionResourceName: `projects/p/secrets/s/versions/3`,
      versionId: `3`,
    }),
    createSecret: vi.fn().mockResolvedValue({
      secretResourceName: `projects/p/secrets/new`,
    }),
    disableSecretVersion: vi.fn(),
  };
}

describe(`credentials lifecycle (GCP SM)`, () => {
  it(`persistValidatedSecret creates SM secret and DB row`, async () => {
    const provider = mockProvider();
    const create = vi.fn().mockResolvedValue({
      id: `conn-new`,
      secretResourceName: `projects/p/secrets/new`,
      secretVersion: `1`,
    });
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn(),
        create,
        update: vi.fn(),
      },
    };
    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      provider,
      IntegrationSecretBackend.GCP_SECRET_MANAGER,
    );

    const result = await service.persistValidatedSecret({
      tenantId: `tenant-a`,
      vendor: `hubspot`,
      plaintext: `key-abc12345`,
      validate: async () => {},
      gcpSecretId: `askable-int-tenant-a`,
    });

    expect(provider.createSecret).toHaveBeenCalled();
    expect(provider.addSecretVersion).toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          secretBackend: IntegrationSecretBackend.GCP_SECRET_MANAGER,
        }),
      }),
    );
    expect(result.connectionId).toBe(`conn-new`);
    expect(result.keyFingerprintSuffix).toBeTruthy();
  });

  it(`rotateValidatedSecret adds version and updates pointer`, async () => {
    const provider = mockProvider();
    const update = vi.fn().mockResolvedValue({});
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn().mockResolvedValue(activeConnection()),
        create: vi.fn(),
        update,
      },
    };
    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      provider,
      IntegrationSecretBackend.GCP_SECRET_MANAGER,
    );

    const result = await service.rotateValidatedSecret({
      connectionId: `conn-1`,
      tenantId: `tenant-a`,
      vendor: `hubspot`,
      plaintext: `new-key-abcdefgh`,
      validate: async () => {},
    });

    expect(provider.addSecretVersion).toHaveBeenCalledWith(
      `projects/p/secrets/s`,
      `new-key-abcdefgh`,
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: `conn-1` },
        data: expect.objectContaining({ secretVersion: `3` }),
      }),
    );
    expect(result.secretVersion).toBe(`3`);
  });

  it(`soft-deleted connection blocks secret access`, async () => {
    const provider = mockProvider();
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn().mockResolvedValue(
          activeConnection({
            status: IntegrationConnectionStatus.SOFT_DELETED,
          }),
        ),
      },
    };
    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      provider,
      IntegrationSecretBackend.GCP_SECRET_MANAGER,
    );

    await expect(
      service.resolveActiveConnectionSecret(`conn-1`, `tenant-a`),
    ).rejects.toBeInstanceOf(IntegrationConnectionInactiveError);
    expect(provider.accessSecret).not.toHaveBeenCalled();
  });
});

describe(`credentials lifecycle (Supabase Vault)`, () => {
  const VAULT_UUID = `550e8400-e29b-41d4-a716-446655440000`;

  it(`persistValidatedSecret stores vault uuid and backend`, async () => {
    const queryRaw = vi
      .fn()
      .mockResolvedValueOnce([{ id: VAULT_UUID }])
      .mockResolvedValue([]);
    const create = vi.fn().mockResolvedValue({ id: `conn-vault` });
    const prisma = {
      integrationConnection: {
        findFirst: vi.fn(),
        create,
        update: vi.fn(),
      },
      $queryRaw: queryRaw,
    };

    const vaultProvider = new SupabaseVaultCredentialsProvider({
      prisma: prisma as never,
    });

    const service = new IntegrationConnectionCredentialsService(
      prisma as never,
      vaultProvider,
      IntegrationSecretBackend.SUPABASE_VAULT,
    );

    const result = await service.persistValidatedSecret({
      tenantId: `tenant-a`,
      vendor: `hubspot`,
      plaintext: `vault-key-abcdefgh`,
      validate: async () => {},
      gcpSecretId: `askable-int-tenant-a`,
    });

    expect(result.secretResourceName).toBe(VAULT_UUID);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          secretBackend: IntegrationSecretBackend.SUPABASE_VAULT,
        }),
      }),
    );
  });
});
