/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/credentials/secret-backend
 */

import { IntegrationSecretBackend } from '@repo/database/client';

export const ENV_INTEGRATION_SECRET_BACKEND = `INTEGRATION_SECRET_BACKEND`;

export type IntegrationSecretBackendId =
  | `gcp_secret_manager`
  | `supabase_vault`;

const BACKEND_ENV_TO_PRISMA: Record<
  IntegrationSecretBackendId,
  IntegrationSecretBackend
> = {
  gcp_secret_manager: IntegrationSecretBackend.GCP_SECRET_MANAGER,
  supabase_vault: IntegrationSecretBackend.SUPABASE_VAULT,
};

const PRISMA_TO_ENV: Record<IntegrationSecretBackend, IntegrationSecretBackendId> =
  {
    [IntegrationSecretBackend.GCP_SECRET_MANAGER]: `gcp_secret_manager`,
    [IntegrationSecretBackend.SUPABASE_VAULT]: `supabase_vault`,
  };

/**
 * Resolves active secret backend from environment (default GCP SM).
 */
export function resolveIntegrationSecretBackendFromEnv(): IntegrationSecretBackend {

  const raw = process.env[ENV_INTEGRATION_SECRET_BACKEND]?.trim().toLowerCase();
  if (!raw || raw === `gcp_secret_manager`) {
    return IntegrationSecretBackend.GCP_SECRET_MANAGER;
  }
  if (raw === `supabase_vault`) {
    return IntegrationSecretBackend.SUPABASE_VAULT;
  }
  throw new Error(
    `Unsupported ${ENV_INTEGRATION_SECRET_BACKEND}="${raw}" ` +
      `(use gcp_secret_manager or supabase_vault)`,
  );

}

export function prismaBackendToEnvId(
  backend: IntegrationSecretBackend,
): IntegrationSecretBackendId {

  return PRISMA_TO_ENV[backend];

}

export function envIdToPrismaBackend(
  id: IntegrationSecretBackendId,
): IntegrationSecretBackend {

  return BACKEND_ENV_TO_PRISMA[id];

}
