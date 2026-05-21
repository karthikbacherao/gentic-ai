/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/runner/errors
 *
 * Runner resolution and policy errors (Design Spec §11).
 */

export class IntegrationRunnerError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = `IntegrationRunnerError`;
    this.code = code;
  }
}

export class IntegrationOpNotRegisteredError extends IntegrationRunnerError {
  constructor(opId: string) {
    super(
      `INTEGRATION_OP_NOT_REGISTERED`,
      `No registered operation for opId "${opId}".`,
    );
    this.name = `IntegrationOpNotRegisteredError`;
  }
}

export class IntegrationCapabilityTierExceededError
  extends IntegrationRunnerError
{
  constructor(
    opId: string,
    requestedTier: number,
    maxTier: number,
  ) {
    super(
      `INTEGRATION_TIER_EXCEEDED`,
      `Op "${opId}" allows tier ${maxTier}; requested ${requestedTier}.`,
    );
    this.name = `IntegrationCapabilityTierExceededError`;
  }
}

export class IntegrationConnectionRequiredError extends IntegrationRunnerError {
  constructor(opId: string) {
    super(
      `INTEGRATION_CONNECTION_REQUIRED`,
      `connectionId is required for op "${opId}" ` +
        `(multiple active connections match).`,
    );
    this.name = `IntegrationConnectionRequiredError`;
  }
}

export class IntegrationConnectionAmbiguousError extends IntegrationRunnerError {
  constructor(opId: string, matchCount: number) {
    super(
      `INTEGRATION_CONNECTION_AMBIGUOUS`,
      `op "${opId}" matched ${matchCount} connections; ` +
        `pass explicit connectionId.`,
    );
    this.name = `IntegrationConnectionAmbiguousError`;
  }
}

export class IntegrationProfileNotFoundError extends IntegrationRunnerError {
  constructor(connectionId: string, opId: string) {
    super(
      `INTEGRATION_PROFILE_NOT_FOUND`,
      `No profile or op config for connection "${connectionId}" ` +
        `and op "${opId}".`,
    );
    this.name = `IntegrationProfileNotFoundError`;
  }
}

export class IntegrationProfileHashMismatchError extends IntegrationRunnerError {
  constructor(connectionId: string) {
    super(
      `INTEGRATION_PROFILE_HASH_MISMATCH`,
      `profileContentHash does not match persisted profile for ` +
        `connection "${connectionId}".`,
    );
    this.name = `IntegrationProfileHashMismatchError`;
  }
}

export class IntegrationVendorNotAllowedError extends IntegrationRunnerError {
  constructor(vendor: string, opId: string) {
    super(
      `INTEGRATION_VENDOR_NOT_ALLOWED`,
      `Vendor "${vendor}" is not allowed for op "${opId}".`,
    );
    this.name = `IntegrationVendorNotAllowedError`;
  }
}

export class IntegrationConnectorVersionMismatchError
  extends IntegrationRunnerError
{
  constructor(expected: string, actual: string) {
    super(
      `INTEGRATION_CONNECTOR_VERSION_MISMATCH`,
      `Expected connector "${expected}"; payload had "${actual}".`,
    );
    this.name = `IntegrationConnectorVersionMismatchError`;
  }
}
