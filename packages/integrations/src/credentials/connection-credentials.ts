import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import { IntegrationConnectionInactiveError } from './errors.js';
import { deriveKeyFingerprintSuffix } from './fingerprint.js';
import type {
  IntegrationCredentialsProvider,
  IntegrationSecretRef,
  ValidateIntegrationSecretFn,
} from './types.js';

export interface ActiveConnectionSecret {
  connectionId: string;
  tenantId: string;
  vendor: string;
  secretPlaintext: string;
  ref: IntegrationSecretRef;
}

export interface PersistValidatedSecretInput {
  tenantId: string;
  vendor: string;
  displayName?: string;
  createdByUserId?: string;
  /** Existing connection row for rotation; omit on first save. */
  connectionId?: string;
  plaintext: string;
  validate: ValidateIntegrationSecretFn;
  /** GCP secret id segment (not full resource name). Required when creating a new secret container. */
  gcpSecretId?: string;
}

export interface PersistValidatedSecretResult {
  connectionId: string;
  secretResourceName: string;
  secretVersion: string;
  keyFingerprintSuffix: string;
}

/**
 * Resolves tenant integration secrets with soft-delete fail-closed semantics (§4, §4.5.2).
 */
export class IntegrationConnectionCredentialsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly credentials: IntegrationCredentialsProvider,
  ) {}

  async loadActiveConnection(connectionId: string, tenantId: string) {
    const connection = await this.prisma.integrationConnection.findFirst({
      where: { id: connectionId, tenantId },
    });
    if (!connection || connection.status === IntegrationConnectionStatus.SOFT_DELETED) {
      throw new IntegrationConnectionInactiveError(connectionId);
    }
    return connection;
  }

  /**
   * Fail closed before Secret Manager if connection is inactive.
   */
  async resolveActiveConnectionSecret(
    connectionId: string,
    tenantId: string,
  ): Promise<ActiveConnectionSecret> {
    const connection = await this.loadActiveConnection(connectionId, tenantId);
    const ref: IntegrationSecretRef = {
      secretResourceName: connection.secretResourceName,
      secretVersion: connection.secretVersion,
    };
    const secretPlaintext = await this.credentials.accessSecret(ref);
    return {
      connectionId: connection.id,
      tenantId: connection.tenantId,
      vendor: connection.vendor,
      secretPlaintext,
      ref,
    };
  }

  /**
   * Validate → write GCP SM version → persist DB pointer (never plaintext in DB).
   * On validation failure, does not call Secret Manager.
   */
  async persistValidatedSecret(
    input: PersistValidatedSecretInput,
  ): Promise<PersistValidatedSecretResult> {
    await input.validate(input.plaintext);

    let connectionId = input.connectionId;
    let secretResourceName: string;

    if (connectionId) {
      const existing = await this.loadActiveConnection(connectionId, input.tenantId);
      secretResourceName = existing.secretResourceName;
    } else {
      const secretId =
        input.gcpSecretId ??
        `askable-int-${sanitizeSecretIdSegment(input.tenantId)}-${Date.now()}`;
      const created = await this.credentials.createSecret(secretId);
      secretResourceName = created.secretResourceName;
    }

    const { versionId } = await this.credentials.addSecretVersion(
      secretResourceName,
      input.plaintext,
    );

    const keyFingerprintSuffix = deriveKeyFingerprintSuffix(input.plaintext);

    if (connectionId) {
      await this.prisma.integrationConnection.update({
        where: { id: connectionId },
        data: {
          secretResourceName,
          secretVersion: versionId,
          keyFingerprintSuffix,
          updatedAt: new Date(),
        },
      });
    } else {
      const created = await this.prisma.integrationConnection.create({
        data: {
          tenantId: input.tenantId,
          vendor: input.vendor,
          displayName: input.displayName,
          secretResourceName,
          secretVersion: versionId,
          keyFingerprintSuffix,
          createdByUserId: input.createdByUserId,
          status: IntegrationConnectionStatus.ACTIVE,
        },
      });
      connectionId = created.id;
    }

    return {
      connectionId,
      secretResourceName,
      secretVersion: versionId,
      keyFingerprintSuffix,
    };
  }

  /**
   * Versioned handoff: validate new material, add SM version, update DB pointer (§4).
   * Does not disable the prior SM version — ops runbook / drain handles that.
   */
  async rotateValidatedSecret(
    input: PersistValidatedSecretInput & { connectionId: string },
  ): Promise<PersistValidatedSecretResult> {
    return this.persistValidatedSecret(input);
  }

  async softDeleteConnection(connectionId: string, tenantId: string): Promise<void> {
    await this.loadActiveConnection(connectionId, tenantId);
    await this.prisma.integrationConnection.update({
      where: { id: connectionId },
      data: {
        status: IntegrationConnectionStatus.SOFT_DELETED,
        deletedAt: new Date(),
      },
    });
  }
}

function sanitizeSecretIdSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);
}
