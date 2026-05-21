/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/shared/errors
 */

export class IntegrationAdapterNotReadyError extends Error {
  readonly opId: string;

  constructor(opId: string) {
    super(
      `Adapter wiring for "${opId}" is not ready (implement in H7).`,
    );
    this.name = `IntegrationAdapterNotReadyError`;
    this.opId = opId;
  }
}
