/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/registry
 *
 * Phase 1 operation registry (Design Spec §6, §11).
 */

import type { IntegrationOperation } from './contracts.js';
import { IntegrationOpNotRegisteredError } from './errors.js';

/**
 * Maps stable `opId` strings to registered operation modules.
 */
export class IntegrationRunnerRegistry {

  private readonly ops = new Map<string, IntegrationOperation>();

  /**
   * Registers one operation; overwrites prior registration for the same `opId`.
   *
   * @param operation - Exported op module (`run`, `access`, `opId`).
   *
   * Invariants:
   *
   * - `operation.opId` must be unique within this registry instance.
   */
  register(operation: IntegrationOperation): void {
    this.ops.set(operation.opId, operation);
  }

  /**
   * Returns a registered operation or throws.
   *
   * @param opId - Stable operation id.
   */
  has(opId: string): boolean {
    return this.ops.has(opId);
  }

  require(opId: string): IntegrationOperation {
    const operation = this.ops.get(opId);
    if (!operation) {
      throw new IntegrationOpNotRegisteredError(opId);
    }
    return operation;
  }

  /**
   * Lists registered `opId` values (stable sort).
   */
  listOpIds(): string[] {
    return [...this.ops.keys()].sort();
  }

}
