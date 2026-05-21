/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/types
 *
 * WM / scheduler job envelope (Design Spec §10, §14).
 */

import type { Phase1OperationId } from '../ops/index.js';

/** Normative pull-sync job payload dispatched to worker pods. */
export type PullSyncJobEnvelope = {
  tenantId: string;
  connectionId: string;
  opId: Phase1OperationId | string;
  profileContentHash: string;
  connectorVersion: string;
  /** Stable idempotency key for WM / scheduler retries (§10). */
  idempotencyKey: string;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
};

export type PullSyncExecutionResult = {
  connectionId: string;
  opId: string;
  changelogBatchId: string;
  recordsWritten: number;
  nextCursor: string | null;
  pagesFetched: number;
};

export type SchedulerTickResult = {
  tickAt: string;
  dueJobs: number;
  executed: PullSyncExecutionResult[];
  skipped: Array<{ connectionId: string; opId: string; reason: string }>;
  failures: Array<{ connectionId: string; opId: string; error: string }>;
};
