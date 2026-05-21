/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/cursor-store
 */

import type { PrismaClient } from '@repo/database/client';

export type SyncCursorSnapshot = {
  cursor: string | null;
  updatedSince: Date | null;
  lastSuccessAt: Date | null;
  lastError: string | null;
};

const MAX_LAST_ERROR = 1024;

/**
 * Loads or creates sync state for `(connectionId, opId)`.
 */
export class IntegrationCursorStore {

  constructor(private readonly prisma: PrismaClient) {}

  async load(
    tenantId: string,
    connectionId: string,
    opId: string,
  ): Promise<SyncCursorSnapshot> {

    const row = await this.prisma.integrationSyncState.findUnique({
      where: {
        integration_sync_state_connection_op: {
          connectionId,
          opId,
        },
      },
    });

    if (!row || row.tenantId !== tenantId) {
      return {
        cursor: null,
        updatedSince: null,
        lastSuccessAt: null,
        lastError: null,
      };
    }

    return {
      cursor: row.cursor,
      updatedSince: row.updatedSince,
      lastSuccessAt: row.lastSuccessAt,
      lastError: row.lastError,
    };

  }

  async saveSuccess(input: {
    tenantId: string;
    connectionId: string;
    opId: string;
    cursor: string | null;
    updatedSince?: Date;
  }): Promise<void> {

    const now = new Date();
    await this.prisma.integrationSyncState.upsert({
      where: {
        integration_sync_state_connection_op: {
          connectionId: input.connectionId,
          opId: input.opId,
        },
      },
      create: {
        tenantId: input.tenantId,
        connectionId: input.connectionId,
        opId: input.opId,
        cursor: input.cursor,
        updatedSince: input.updatedSince ?? now,
        lastSuccessAt: now,
        lastError: null,
      },
      update: {
        cursor: input.cursor,
        updatedSince: input.updatedSince ?? now,
        lastSuccessAt: now,
        lastError: null,
      },
    });

  }

  async saveFailure(input: {
    tenantId: string;
    connectionId: string;
    opId: string;
    errorMessage: string;
  }): Promise<void> {

    const truncated = input.errorMessage.slice(0, MAX_LAST_ERROR);
    await this.prisma.integrationSyncState.upsert({
      where: {
        integration_sync_state_connection_op: {
          connectionId: input.connectionId,
          opId: input.opId,
        },
      },
      create: {
        tenantId: input.tenantId,
        connectionId: input.connectionId,
        opId: input.opId,
        lastError: truncated,
      },
      update: {
        lastError: truncated,
      },
    });

  }

}
