import { IntegrationSecretBackend } from '@repo/database/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GcpSecretManagerCredentialsProvider } from './gcp-secret-manager.js';
import { resolveCredentialsProvider } from './resolve-credentials-provider.js';
import { SupabaseVaultCredentialsProvider } from './supabase-vault.js';

describe(`resolveCredentialsProvider`, () => {
  const priorProject = process.env.INTEGRATION_GCP_PROJECT_ID;

  beforeEach(() => {
    process.env.INTEGRATION_GCP_PROJECT_ID = `test-project`;
  });

  afterEach(() => {
    if (priorProject === undefined) {
      delete process.env.INTEGRATION_GCP_PROJECT_ID;
    } else {
      process.env.INTEGRATION_GCP_PROJECT_ID = priorProject;
    }
  });

  it(`returns GCP provider by default`, () => {
    const provider = resolveCredentialsProvider({
      prisma: { $queryRaw: vi.fn() } as never,
      backend: IntegrationSecretBackend.GCP_SECRET_MANAGER,
    });
    expect(provider).toBeInstanceOf(GcpSecretManagerCredentialsProvider);
  });

  it(`returns Vault provider when backend is supabase`, () => {
    const provider = resolveCredentialsProvider({
      prisma: { $queryRaw: vi.fn() } as never,
      backend: IntegrationSecretBackend.SUPABASE_VAULT,
    });
    expect(provider).toBeInstanceOf(SupabaseVaultCredentialsProvider);
  });
});
