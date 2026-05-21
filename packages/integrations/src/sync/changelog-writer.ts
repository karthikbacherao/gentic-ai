/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/changelog-writer
 */

import type { PrismaClient } from '@repo/database/client';
import {
  IntegrationChangelogChangeType,
  IntegrationChangelogSource,
} from '@repo/database/client';

import { computePayloadFingerprint } from './payload-fingerprint.js';

export type ChangelogUpsertInput = {
  tenantId: string;
  connectionId: string;
  opId: string;
  profileContentHash: string;
  changelogBatchId: string;
  externalId: string;
  record: unknown;
};

/**
 * Append-only IntegrationChangelogFact writer with dedupe index (§3.5).
 */
export class IntegrationChangelogWriter {

  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Writes pull upsert facts; skips rows that violate dedupe unique index.
   *
   * @param rows - One fact per external id.
   * @returns Count of newly inserted rows.
   */
  async writePullUpserts(rows: ChangelogUpsertInput[]): Promise<number> {

    if (rows.length === 0) {
      return 0;
    }

    const result = await this.prisma.integrationChangelogFact.createMany({
      data: rows.map((row) => ({
        tenantId: row.tenantId,
        connectionId: row.connectionId,
        opId: row.opId,
        source: IntegrationChangelogSource.PULL,
        externalId: row.externalId,
        changeType: IntegrationChangelogChangeType.UPSERT,
        profileContentHash: row.profileContentHash,
        payloadFingerprint: computePayloadFingerprint(row.record),
        changelogBatchId: row.changelogBatchId,
      })),
      skipDuplicates: true,
    });

    return result.count;

  }

}
