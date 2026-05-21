/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/credentials/supabase-vault
 *
 * Supabase Vault (pgsodium) credentials provider (Design Spec §4.3, H12).
 */

import type { PrismaClient } from '@repo/database/client';
import { Prisma } from '@repo/database/client';

import { IntegrationSecretAccessError } from './errors.js';
import type {
  AddSecretVersionResult,
  IntegrationCredentialsProvider,
  IntegrationSecretRef,
} from './types.js';

const VAULT_DESCRIPTION = `askable-integration`;
const PLACEHOLDER_SECRET = `__pending__`;

export type VaultQueryExecutor = Pick<PrismaClient, `$queryRaw`>;

export interface SupabaseVaultCredentialsProviderOptions {
  prisma?: VaultQueryExecutor;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

/**
 * Supabase Vault implementation of {@link IntegrationCredentialsProvider}.
 *
 * Invariants:
 *
 * - `secretResourceName` stores Vault secret uuid; `secretVersion` is a rotation
 *   generation marker (timestamp string), not a Vault API version id.
 * - Requires `vault` schema and service-role DB access from workers.
 */
export class SupabaseVaultCredentialsProvider
  implements IntegrationCredentialsProvider
{

  private readonly prisma: VaultQueryExecutor;

  constructor(options?: SupabaseVaultCredentialsProviderOptions) {

    if (!options?.prisma) {
      throw new IntegrationSecretAccessError(
        `SupabaseVaultCredentialsProvider requires a Prisma client`,
      );
    }
    this.prisma = options.prisma;

  }

  async accessSecret(ref: IntegrationSecretRef): Promise<string> {

    const secretId = ref.secretResourceName;
    if (!isUuid(secretId)) {
      throw new IntegrationSecretAccessError(
        `Invalid Vault secret id "${secretId}"`,
      );
    }

    try {
      const rows = await this.prisma.$queryRaw<
        Array<{ decrypted_secret: string | null }>
      >(
        Prisma.sql`
          SELECT decrypted_secret
          FROM vault.decrypted_secrets
          WHERE id = ${secretId}::uuid
          LIMIT 1
        `,
      );
      const value = rows[0]?.decrypted_secret;
      if (!value) {
        throw new IntegrationSecretAccessError(
          `Empty Vault secret for id ${secretId}`,
        );
      }
      return value;
    } catch (err) {
      throw wrapVaultError(`accessSecret`, err);
    }

  }

  async addSecretVersion(
    secretResourceName: string,
    payload: string,
  ): Promise<AddSecretVersionResult> {

    if (!isUuid(secretResourceName)) {
      throw new IntegrationSecretAccessError(
        `Vault addSecretVersion expects uuid secret id`,
      );
    }

    try {
      await this.prisma.$queryRaw(
        Prisma.sql`
          SELECT vault.update_secret(
            ${secretResourceName}::uuid,
            ${payload}
          )
        `,
      );
      const versionId = String(Date.now());
      return {
        versionResourceName: secretResourceName,
        versionId,
      };
    } catch (err) {
      throw wrapVaultError(`addSecretVersion`, err);
    }

  }

  async createSecret(
    secretId: string,
  ): Promise<{ secretResourceName: string }> {

    const logicalName = secretId.replace(/[^a-zA-Z0-9_-]/g, `-`).slice(0, 128);

    try {
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`
          SELECT vault.create_secret(
            ${PLACEHOLDER_SECRET},
            ${logicalName},
            ${VAULT_DESCRIPTION}
          )::text AS id
        `,
      );
      const id = rows[0]?.id;
      if (!id) {
        throw new IntegrationSecretAccessError(
          `vault.create_secret returned no id`,
        );
      }
      return { secretResourceName: id };
    } catch (err) {
      throw wrapVaultError(`createSecret`, err);
    }

  }

}

function wrapVaultError(operation: string, err: unknown): IntegrationSecretAccessError {

  if (err instanceof IntegrationSecretAccessError) {
    return err;
  }
  const message = err instanceof Error ? err.message : String(err);
  return new IntegrationSecretAccessError(
    `Vault ${operation} failed: ${message}`,
  );

}

/**
 * Factory for {@link SupabaseVaultCredentialsProvider}.
 */
export function createSupabaseVaultCredentialsProvider(
  prisma: VaultQueryExecutor,
): SupabaseVaultCredentialsProvider {
  return new SupabaseVaultCredentialsProvider({ prisma });
}
