/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/factory/create-integration-pull-sync-stack
 */

import type { PrismaClient } from '@repo/database/client';

import { registerPhase1Operations } from '../ops/index.js';
import { IntegrationToolDispatcher } from '../skills/tool-dispatcher.js';
import {
  IntegrationCadenceScheduler,
  IntegrationPullSyncExecutor,
} from '../sync/index.js';
import {
  createIntegrationRunnerStack,
  type CreateIntegrationRunnerStackOptions,
  type IntegrationRunnerStack,
} from './create-integration-runner-stack.js';

export interface IntegrationPullSyncStack extends IntegrationRunnerStack {
  pullSyncExecutor: IntegrationPullSyncExecutor;
  cadenceScheduler: IntegrationCadenceScheduler;
  toolDispatcher: IntegrationToolDispatcher;
}

/**
 * Worker stack: runner + Phase 1 ops + pull sync + cadence scheduler (H9).
 *
 * @param prisma - Shared Prisma client.
 * @param options - Optional runner/credential overrides (tests).
 */
export function createIntegrationPullSyncStack(
  prisma: PrismaClient,
  options?: CreateIntegrationRunnerStackOptions,
): IntegrationPullSyncStack {

  const base = createIntegrationRunnerStack(prisma, options);
  registerPhase1Operations(base.runner);
  const pullSyncExecutor = new IntegrationPullSyncExecutor(
    prisma,
    base.runner,
  );
  const cadenceScheduler = new IntegrationCadenceScheduler(
    prisma,
    pullSyncExecutor,
  );
  const toolDispatcher = new IntegrationToolDispatcher(prisma, base.runner);
  return {
    ...base,
    pullSyncExecutor,
    cadenceScheduler,
    toolDispatcher,
  };

}
