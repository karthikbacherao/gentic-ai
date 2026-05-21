/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/errors
 *
 * Outbound HTTP error taxonomy (Design Spec §8.1).
 */

export type IntegrationErrorClass =
  | `auth`
  | `rate_limit`
  | `transient`
  | `validation`
  | `tenant_limit`;

export class IntegrationOutboundError extends Error {
  readonly code: string;
  readonly errorClass: IntegrationErrorClass;
  readonly httpStatus?: number;
  readonly vendorErrorCode?: string;
  readonly retryable: boolean;
  readonly retryDelayMs?: number;

  constructor(
    code: string,
    errorClass: IntegrationErrorClass,
    message: string,
    options?: {
      httpStatus?: number;
      vendorErrorCode?: string;
      retryable?: boolean;
      retryDelayMs?: number;
    },
  ) {

    super(message);
    this.name = `IntegrationOutboundError`;
    this.code = code;
    this.errorClass = errorClass;
    this.httpStatus = options?.httpStatus;
    this.vendorErrorCode = options?.vendorErrorCode;
    this.retryable = options?.retryable ?? false;
    this.retryDelayMs = options?.retryDelayMs;

  }

}

export class IntegrationAuthError extends IntegrationOutboundError {
  constructor(
    message: string,
    httpStatus?: number,
    vendorErrorCode?: string,
  ) {

    super(`INTEGRATION_AUTH_ERROR`, `auth`, message, {
      httpStatus,
      vendorErrorCode,
      retryable: false,
    });
    this.name = `IntegrationAuthError`;

  }

}

export class TenantIntegrationLimitError extends IntegrationOutboundError {
  constructor(message: string) {

    super(`TENANT_INTEGRATION_LIMIT_EXCEEDED`, `tenant_limit`, message, {
      retryable: true,
    });
    this.name = `TenantIntegrationLimitError`;

  }

}
