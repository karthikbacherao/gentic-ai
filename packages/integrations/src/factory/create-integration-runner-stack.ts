/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/factory/create-integration-runner-stack
 *
 * Phase 1 worker stack: credentials, outbound HTTP, runner registry (H5).
 */

import type { PrismaClient } from '@repo/database/client';

import type { IntegrationCredentialsProvider } from '../credentials/types.js';
import {
  createIntegrationOutboundClient,
  type IntegrationOutboundClient,
} from '../outbound/integration-outbound-client.js';
import type { IntegrationMetricsCollector } from '../outbound/metrics.js';
import { noopIntegrationMetricsCollector } from '../outbound/metrics.js';
import { IntegrationAuditService } from '../runner/audit-service.js';
import { IntegrationRunner } from '../runner/integration-runner.js';

import {
  createIntegrationStack,
  type IntegrationStack,
} from './create-integration-stack.js';

export interface IntegrationRunnerStack extends IntegrationStack {
  outbound: IntegrationOutboundClient;
  metrics: IntegrationMetricsCollector;
  audit: IntegrationAuditService;
  runner: IntegrationRunner;
}

export interface CreateIntegrationRunnerStackOptions {
  credentialsProvider?: IntegrationCredentialsProvider;
  outbound?: IntegrationOutboundClient;
  metrics?: IntegrationMetricsCollector;
}

/**
 * Builds the default Phase 1 integration stack for worker pods (§14).
 *
 * @param prisma - Shared Prisma client.
 * @param options - Optional overrides for tests.
 *
 * Invariants:
 *
 * - Intended for worker runtime; Admin control plane uses credentials only.
 * - Operations register on `runner` before `executeRun` (H6+).
 */
export function createIntegrationRunnerStack(
  prisma: PrismaClient,
  options?: CreateIntegrationRunnerStackOptions,
): IntegrationRunnerStack {

  const base = createIntegrationStack(prisma, options?.credentialsProvider);
  const metrics = options?.metrics ?? noopIntegrationMetricsCollector;
  const outbound =
    options?.outbound ??
    createIntegrationOutboundClient({ metrics });
  const audit = new IntegrationAuditService(prisma);
  const runner = new IntegrationRunner({
    prisma,
    connectionCredentials: base.connectionCredentials,
    outbound,
    audit,
    metrics,
  });
  return {
    ...base,
    outbound,
    metrics,
    audit,
    runner,
  };

}
