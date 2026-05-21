import { describe, expect, it, vi } from 'vitest';

import { SupabaseVaultCredentialsProvider } from './supabase-vault.js';

const VAULT_UUID = `550e8400-e29b-41d4-a716-446655440000`;

describe(`SupabaseVaultCredentialsProvider`, () => {
  it(`accessSecret reads decrypted_secrets view`, async () => {
    const queryRaw = vi.fn().mockResolvedValue([
      { decrypted_secret: `api-key-plain` },
    ]);
    const provider = new SupabaseVaultCredentialsProvider({
      prisma: { $queryRaw: queryRaw },
    });

    const value = await provider.accessSecret({
      secretResourceName: VAULT_UUID,
      secretVersion: `1`,
    });

    expect(value).toBe(`api-key-plain`);
    expect(queryRaw).toHaveBeenCalled();
  });

  it(`createSecret returns vault uuid`, async () => {
    const queryRaw = vi
      .fn()
      .mockResolvedValueOnce([{ id: VAULT_UUID }]);
    const provider = new SupabaseVaultCredentialsProvider({
      prisma: { $queryRaw: queryRaw },
    });

    const created = await provider.createSecret(`askable-int-tenant-a`);
    expect(created.secretResourceName).toBe(VAULT_UUID);
  });

  it(`addSecretVersion calls vault.update_secret`, async () => {
    const queryRaw = vi.fn().mockResolvedValue([]);
    const provider = new SupabaseVaultCredentialsProvider({
      prisma: { $queryRaw: queryRaw },
    });

    const result = await provider.addSecretVersion(
      VAULT_UUID,
      `rotated-key-12345678`,
    );
    expect(result.versionResourceName).toBe(VAULT_UUID);
    expect(result.versionId).toBeTruthy();
    expect(queryRaw).toHaveBeenCalled();
  });
});
