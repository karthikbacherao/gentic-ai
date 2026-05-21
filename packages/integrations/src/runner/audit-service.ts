/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/audit-service
 *
 * Durable IntegrationAuditEvent persistence (Design Spec §9).
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationAuditOutcome } from '@repo/database/client';

import type {
  IntegrationAuditBoundaryInput,
  IntegrationAuditEmitter,
} from './contracts.js';

/**
 * Writes append-only integration audit rows (never stores secrets).
 */
export class IntegrationAuditService implements IntegrationAuditEmitter {

  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Persists one run boundary audit event (§9.1).
   *
   * @param input - Redacted run outcome metadata.
   *
   * Invariants:
   *
   * - Does not persist secret material or full vendor response bodies.
   */
  async emitRunBoundary(
    input: IntegrationAuditBoundaryInput,
  ): Promise<void> {

    const outcome = input.outcome === `success`
      ? IntegrationAuditOutcome.SUCCESS
      : IntegrationAuditOutcome.FAILURE;
    await this.prisma.integrationAuditEvent.create({
      data: {
        tenantId: input.tenantId,
        connectionId: input.connectionId,
        opId: input.opId,
        capabilityTier: input.capabilityTier,
        outcome,
        latencyMs: input.latencyMs,
        correlationId: input.correlationId,
        wmInstanceId: input.wmInstanceId,
        wmStepId: input.wmStepId,
        httpStatus: input.httpStatus,
        vendorErrorCode: input.vendorErrorCode,
        errorClass: input.errorClass,
        recordCount: input.recordCount,
        changelogBatchId: input.changelogBatchId,
      },
    });

  }

}
