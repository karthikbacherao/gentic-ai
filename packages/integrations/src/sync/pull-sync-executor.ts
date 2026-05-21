/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/pull-sync-executor
 */

import { randomUUID } from 'node:crypto';

import type { PrismaClient } from '@repo/database/client';

import type { CrmContactsReadResult } from '../adapters/contracts.js';
import { CRM_CONTACTS_READ_OP_ID } from '../ops/crm/contacts-read.js';
import type { IntegrationRunner } from '../runner/integration-runner.js';

import { IntegrationChangelogWriter } from './changelog-writer.js';
import { IntegrationCursorStore } from './cursor-store.js';
import { extractContactExternalId } from './extract-external-id.js';
import type {
  PullSyncExecutionResult,
  PullSyncJobEnvelope,
} from './types.js';

const DEFAULT_PULL_LIMIT = 100;
const MAX_PULL_PAGES = 5;

export class IntegrationPullSyncExecutor {

  private readonly cursors: IntegrationCursorStore;
  private readonly changelog: IntegrationChangelogWriter;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly runner: IntegrationRunner,
  ) {

    this.cursors = new IntegrationCursorStore(prisma);
    this.changelog = new IntegrationChangelogWriter(prisma);

  }

  /**
   * Executes one pull-sync envelope: run op, persist changelog + cursor.
   *
   * @param envelope - WM / scheduler dispatch payload.
   * @param vendor - Resolved connection vendor (caller supplies after lookup).
   */
  async execute(
    envelope: PullSyncJobEnvelope,
    vendor: string,
  ): Promise<PullSyncExecutionResult> {

    if (envelope.opId !== CRM_CONTACTS_READ_OP_ID) {
      throw new Error(
        `Pull sync not implemented for opId "${envelope.opId}" in Phase 1`,
      );
    }

    const changelogBatchId = randomUUID();
    const snapshot = await this.cursors.load(
      envelope.tenantId,
      envelope.connectionId,
      envelope.opId,
    );

    let cursor = snapshot.cursor ?? undefined;
    let recordsWritten = 0;
    let pagesFetched = 0;
    let nextCursor: string | null = null;

    try {
      for (let page = 0; page < MAX_PULL_PAGES; page++) {
        const result = await this.runner.executeRun<CrmContactsReadResult>({
          tenantId: envelope.tenantId,
          opId: envelope.opId,
          connectionId: envelope.connectionId,
          profileContentHash: envelope.profileContentHash,
          connectorVersion: envelope.connectorVersion,
          capabilityTier: 1,
          input: { limit: DEFAULT_PULL_LIMIT, cursor },
          correlationId: envelope.correlationId,
          wmInstanceId: envelope.wmInstanceId,
          wmStepId: envelope.wmStepId,
          changelogBatchId,
        });

        pagesFetched += 1;
        const contacts = Array.isArray(result.contacts) ? result.contacts : [];
        const rows = contacts
          .map((contact) => {
            const externalId = extractContactExternalId(vendor, contact);
            if (!externalId) {
              return null;
            }
            return {
              tenantId: envelope.tenantId,
              connectionId: envelope.connectionId,
              opId: envelope.opId,
              profileContentHash: envelope.profileContentHash,
              changelogBatchId,
              externalId,
              record: contact,
            };
          })
          .filter((row): row is NonNullable<typeof row> => row !== null);

        const pageWritten = await this.changelog.writePullUpserts(rows);
        recordsWritten += pageWritten;
        nextCursor = result.nextCursor ?? null;
        if (!nextCursor) {
          break;
        }
        cursor = nextCursor;
      }

      await this.cursors.saveSuccess({
        tenantId: envelope.tenantId,
        connectionId: envelope.connectionId,
        opId: envelope.opId,
        cursor: nextCursor,
      });

      return {
        connectionId: envelope.connectionId,
        opId: envelope.opId,
        changelogBatchId,
        recordsWritten,
        nextCursor,
        pagesFetched,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.cursors.saveFailure({
        tenantId: envelope.tenantId,
        connectionId: envelope.connectionId,
        opId: envelope.opId,
        errorMessage: message,
      });
      throw err;
    }

  }

}
