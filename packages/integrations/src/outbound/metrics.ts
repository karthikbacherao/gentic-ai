/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/metrics
 *
 * Phase 1 integration metrics (Design Spec §9.2).
 */

import type { IntegrationErrorClass } from './errors.js';

export interface OutboundMetricLabels {
  tenantId: string;
  connectionId: string;
  opId: string;
  vendor: string;
  httpMethod: string;
  httpStatus?: number;
  errorClass?: IntegrationErrorClass;
  vendorErrorCode?: string;
}

/**
 * Collects integration counters for dashboards / log bridges.
 */
export interface RunMetricLabels {
  tenantId: string;
  connectionId: string;
  opId: string;
  vendor: string;
  capabilityTier: number;
  outcome: `success` | `failure`;
  durationMs: number;
}

export interface IntegrationMetricsCollector {
  recordApiAttempt(labels: OutboundMetricLabels): void;
  recordApiOutcome(labels: OutboundMetricLabels & { success: boolean }): void;
  recordRetry(labels: OutboundMetricLabels): void;
  recordTenantLimitRejected(tenantId: string): void;
  recordRunComplete(labels: RunMetricLabels): void;
}

type CounterKey = string;

/**
 * In-memory collector for Phase 1 tests and local dev.
 */
export class InMemoryIntegrationMetricsCollector
  implements IntegrationMetricsCollector
{

  readonly counters = new Map<CounterKey, number>();

  recordApiAttempt(labels: OutboundMetricLabels): void {
    this.bump(`api_attempt`, labels);
  }

  recordApiOutcome(
    labels: OutboundMetricLabels & { success: boolean },
  ): void {
    this.bump(`api_outcome`, labels, labels.success ? `success` : `failure`);
  }

  recordRetry(labels: OutboundMetricLabels): void {
    this.bump(`api_retry`, labels);
  }

  recordTenantLimitRejected(tenantId: string): void {
    const key = `tenant_limit_rejected|${tenantId}`;
    this.counters.set(key, (this.counters.get(key) ?? 0) + 1);
  }

  recordRunComplete(labels: RunMetricLabels): void {
    const key = [
      `run_complete`,
      labels.tenantId,
      labels.opId,
      labels.vendor,
      String(labels.capabilityTier),
      labels.outcome,
      String(labels.durationMs),
    ].join(`|`);
    this.counters.set(key, (this.counters.get(key) ?? 0) + 1);
  }

  private bump(
    kind: string,
    labels: OutboundMetricLabels,
    suffix?: string,
  ): void {

    const parts = [
      kind,
      labels.tenantId,
      labels.opId,
      labels.vendor,
      labels.httpMethod,
      String(labels.httpStatus ?? `-`),
      labels.errorClass ?? `-`,
      labels.vendorErrorCode ?? `-`,
      suffix ?? ``,
    ];
    const key = parts.join(`|`);
    this.counters.set(key, (this.counters.get(key) ?? 0) + 1);

  }

}

export const noopIntegrationMetricsCollector: IntegrationMetricsCollector = {
  recordApiAttempt() {},
  recordApiOutcome() {},
  recordRetry() {},
  recordTenantLimitRejected() {},
  recordRunComplete() {},
};
