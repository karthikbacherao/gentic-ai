/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/factory
 *
 * Default Phase 1 wiring: GCP Secret Manager credentials + connection
 * service. Full worker wiring: `createIntegrationRunnerStack` (H5).
 */

import type { PrismaClient } from '@repo/database/client';

import {
  createGcpSecretManagerCredentialsProvider,
  IntegrationConnectionCredentialsService,
} from '../credentials/index.js';
import type { IntegrationCredentialsProvider } from '../credentials/types.js';

export interface IntegrationStack {
  credentialsProvider: IntegrationCredentialsProvider;
  connectionCredentials: IntegrationConnectionCredentialsService;
}

/**
 * Builds the default Phase 1 integration credential stack.
 *
 * @param prisma - Shared Prisma client (tenant-scoped queries).
 * @param credentialsProvider - Optional override (tests).
 * @returns Provider + connection credential service.
 *
 * Invariants:
 *
 * - Phase 1 binds exclusively to GCP Secret Manager unless overridden.
 */
export function createIntegrationStack(
  prisma: PrismaClient,
  credentialsProvider?: IntegrationCredentialsProvider,
): IntegrationStack {

  const provider =
    credentialsProvider ?? createGcpSecretManagerCredentialsProvider();
  const connectionCredentials = new IntegrationConnectionCredentialsService(
    prisma,
    provider,
  );
  return { credentialsProvider: provider, connectionCredentials };

}
