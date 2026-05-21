/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/cadence-scheduler
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import { CRM_CONTACTS_READ_OP_ID } from '../ops/crm/contacts-read.js';

import type { IntegrationPullSyncExecutor } from './pull-sync-executor.js';
import { buildPullSyncIdempotencyKey } from './idempotency-key.js';
import { isCronDue } from './is-cron-due.js';
import type { PullSyncJobEnvelope, SchedulerTickResult } from './types.js';
import { IntegrationCursorStore } from './cursor-store.js';

const PHASE1_PULL_OP_IDS = new Set<string>([CRM_CONTACTS_READ_OP_ID]);

/**
 * Discovers due profile cron jobs and dispatches pull-sync envelopes.
 */
export class IntegrationCadenceScheduler {

  private readonly cursors: IntegrationCursorStore;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly executor: IntegrationPullSyncExecutor,
  ) {

    this.cursors = new IntegrationCursorStore(prisma);

  }

  /**
   * WM / `wm:scheduler-tick` handler: run all due pull jobs at `tickTime`.
   *
   * @param tickTime - Scheduler instant (default now).
   */
  async runTick(tickTime: Date = new Date()): Promise<SchedulerTickResult> {

    const tickBucket = tickTime.toISOString().slice(0, 13);
    const profiles = await this.prisma.integrationProfile.findMany({
      where: {
        cron: { not: null },
        connection: {
          status: IntegrationConnectionStatus.ACTIVE,
        },
      },
      include: {
        connection: true,
        opConfigs: true,
      },
    });

    const executed: SchedulerTickResult[`executed`] = [];
    const skipped: SchedulerTickResult[`skipped`] = [];
    const failures: SchedulerTickResult[`failures`] = [];
    let dueJobs = 0;

    for (const profile of profiles) {
      const cron = profile.cron?.trim();
      if (!cron) {
        continue;
      }

      const pullOps = profile.opConfigs.filter((op) =>
        PHASE1_PULL_OP_IDS.has(op.opId),
      );
      if (pullOps.length === 0) {
        continue;
      }

      for (const opConfig of pullOps) {
        const snapshot = await this.cursors.load(
          profile.tenantId,
          profile.connectionId,
          opConfig.opId,
        );
        if (
          !isCronDue(
            cron,
            profile.timeZone ?? `UTC`,
            snapshot.lastSuccessAt,
            tickTime,
          )
        ) {
          skipped.push({
            connectionId: profile.connectionId,
            opId: opConfig.opId,
            reason: `not_due`,
          });
          continue;
        }

        dueJobs += 1;
        const envelope: PullSyncJobEnvelope = {
          tenantId: profile.tenantId,
          connectionId: profile.connectionId,
          opId: opConfig.opId,
          profileContentHash: profile.profileContentHash,
          connectorVersion: profile.connectorVersion,
          idempotencyKey: buildPullSyncIdempotencyKey({
            tenantId: profile.tenantId,
            connectionId: profile.connectionId,
            opId: opConfig.opId,
            profileContentHash: profile.profileContentHash,
            connectorVersion: profile.connectorVersion,
            dedupeKeyTemplate: profile.dedupeKeyTemplate,
            tickBucket,
          }),
          correlationId: envelopeCorrelationId(
            profile.connectionId,
            opConfig.opId,
            tickBucket,
          ),
        };

        try {
          const result = await this.executor.execute(
            envelope,
            profile.connection.vendor,
          );
          executed.push(result);
        } catch (err) {
          failures.push({
            connectionId: profile.connectionId,
            opId: opConfig.opId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    return {
      tickAt: tickTime.toISOString(),
      dueJobs,
      executed,
      skipped,
      failures,
    };

  }

}

function envelopeCorrelationId(
  connectionId: string,
  opId: string,
  tickBucket: string,
): string {

  return `pull:${connectionId}:${opId}:${tickBucket}`;

}

/** Phase 1 pull ops with `pull_only` cadence metadata. */
export const PHASE1_PULL_CADENCE_OP_IDS = [
  CRM_CONTACTS_READ_OP_ID,
] as const;
