/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/tenant-limiter
 *
 * Per-tenant outbound concurrency and soft RPM gate (Design Spec §8).
 */

import { TenantIntegrationLimitError } from './errors.js';

export interface TenantLimiterConfig {
  maxConcurrency: number;
  maxRpm: number;
}

interface TenantLimiterState {
  active: number;
  windowStartMs: number;
  requestsInWindow: number;
}

const RPM_WINDOW_MS = 60_000;

/**
 * Process-local tenant limiter for the integration HTTP lane.
 */
export class TenantOutboundLimiter {

  private readonly config: TenantLimiterConfig;
  private readonly tenants = new Map<string, TenantLimiterState>();

  constructor(config: TenantLimiterConfig) {
    this.config = config;
  }

  /**
   * Acquires one outbound slot; throws when limits are exceeded.
   *
   * @param tenantId - Tenant scope.
   * @returns Release callback (must run in `finally`).
   */
  acquire(tenantId: string): () => void {

    const state = this.getOrCreateState(tenantId);
    this.refreshRpmWindow(state);
    if (state.requestsInWindow >= this.config.maxRpm) {
      throw new TenantIntegrationLimitError(
        `Tenant ${tenantId} exceeded integration RPM ceiling.`,
      );
    }
    if (state.active >= this.config.maxConcurrency) {
      throw new TenantIntegrationLimitError(
        `Tenant ${tenantId} exceeded integration concurrency ceiling.`,
      );
    }
    state.active += 1;
    state.requestsInWindow += 1;
    return () => {
      state.active = Math.max(0, state.active - 1);
    };

  }

  private getOrCreateState(tenantId: string): TenantLimiterState {
    let state = this.tenants.get(tenantId);
    if (!state) {
      state = {
        active: 0,
        windowStartMs: Date.now(),
        requestsInWindow: 0,
      };
      this.tenants.set(tenantId, state);
    }
    return state;
  }

  private refreshRpmWindow(state: TenantLimiterState): void {
    const now = Date.now();
    if (now - state.windowStartMs >= RPM_WINDOW_MS) {
      state.windowStartMs = now;
      state.requestsInWindow = 0;
    }
  }

}
