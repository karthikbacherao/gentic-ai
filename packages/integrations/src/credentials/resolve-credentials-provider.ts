/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/credentials/resolve-credentials-provider
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationSecretBackend } from '@repo/database/client';

import { createGcpSecretManagerCredentialsProvider } from './gcp-secret-manager.js';
import {
  resolveIntegrationSecretBackendFromEnv,
} from './secret-backend.js';
import { createSupabaseVaultCredentialsProvider } from './supabase-vault.js';
import type { IntegrationCredentialsProvider } from './types.js';

export interface ResolveCredentialsProviderOptions {
  backend?: IntegrationSecretBackend;
  prisma: PrismaClient;
}

/**
 * Wires the active {@link IntegrationCredentialsProvider} from env (H12).
 */
export function resolveCredentialsProvider(
  options: ResolveCredentialsProviderOptions,
): IntegrationCredentialsProvider {

  const backend =
    options.backend ?? resolveIntegrationSecretBackendFromEnv();

  if (backend === IntegrationSecretBackend.SUPABASE_VAULT) {
    return createSupabaseVaultCredentialsProvider(options.prisma);
  }

  return createGcpSecretManagerCredentialsProvider();

}
