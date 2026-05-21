/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/errors
 */

export class IntegrationVendorNotImplementedError extends Error {
  readonly vendor: string;
  readonly adapterKey: string;

  constructor(vendor: string, adapterKey: string) {
    super(
      `Vendor "${vendor}" does not implement adapter "${adapterKey}" ` +
        `in Phase 1.`,
    );
    this.name = `IntegrationVendorNotImplementedError`;
    this.vendor = vendor;
    this.adapterKey = adapterKey;
  }
}

export class IntegrationUnknownVendorError extends Error {
  readonly vendor: string;

  constructor(vendor: string) {
    super(`No adapter registry entry for vendor "${vendor}".`);
    this.name = `IntegrationUnknownVendorError`;
    this.vendor = vendor;
  }
}
