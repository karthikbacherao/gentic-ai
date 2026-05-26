/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/classify
 *
 * Maps HTTP outcomes to integration error classes (Design Spec §8.1).
 */

import {
  IntegrationAuthError,
  IntegrationOutboundError,
  type IntegrationErrorClass,
} from './errors.js';
import { isMutatingStatusRetryable, isReadStatusRetryable } from './retry.js';
import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;

/**
 * Classifies a completed HTTP response for metrics and retry decisions.
 *
 * @param status - HTTP status code.
 * @param idempotent - Whether the request is a safe read.
 * @param policy - Mutating retry policy when not idempotent.
 */
export function classifyHttpStatus(
  status: number,
  idempotent: boolean,
  policy?: MutatingRetryPolicy,
): {
  errorClass: IntegrationErrorClass;
  retryable: boolean;
} {

  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) {
    return { errorClass: `auth`, retryable: false };
  }
  if (status === HTTP_TOO_MANY_REQUESTS) {
    return { errorClass: `rate_limit`, retryable: true };
  }
  if (status >= 500 && status <= 599) {
    return { errorClass: `transient`, retryable: true };
  }
  if (status >= 400 && status <= 499) {
    const retryable = idempotent
      ? isReadStatusRetryable(status)
      : policy
        ? isMutatingStatusRetryable(status, policy)
        : false;
    return { errorClass: `validation`, retryable };
  }
  return { errorClass: `transient`, retryable: false };

}

/**
 * Extracts a short, safe vendor error message from a failed HTTP body (e.g. Salesforce).
 */
export async function extractVendorHttpErrorDetail(
  response: Response,
): Promise<string | undefined> {

  try {
    const text = (await response.clone().text()).trim();
    if (!text) {
      return undefined;
    }
    const parsed = JSON.parse(text) as unknown;
    if (Array.isArray(parsed) && parsed[0] && typeof parsed[0] === `object`) {
      const first = parsed[0] as { message?: string; errorCode?: string };
      if (typeof first.message === `string` && first.message.trim()) {
        return first.errorCode
          ? `${first.message.trim()} (${first.errorCode})`
          : first.message.trim();
      }
    }
    if (parsed && typeof parsed === `object` && parsed !== null) {
      const record = parsed as { message?: string; error?: string };
      const message =
        typeof record.message === `string`
          ? record.message
          : typeof record.error === `string`
            ? record.error
            : undefined;
      if (message?.trim()) {
        return message.trim().slice(0, 400);
      }
    }
    return text.slice(0, 400);
  } catch {
    return undefined;
  }

}

/**
 * Builds a thrown error for a non-success HTTP response.
 *
 * @param status - HTTP status.
 * @param idempotent - Read vs mutating classification path.
 * @param policy - Mutating policy when applicable.
 * @param vendorErrorCode - Redacted vendor code for audit/metrics.
 * @param retryDelayMs - Optional delay from `Retry-After` header.
 * @param vendorDetail - Short vendor message (never includes secrets).
 */
export function buildHttpResponseError(
  status: number,
  idempotent: boolean,
  policy: MutatingRetryPolicy | undefined,
  vendorErrorCode?: string,
  retryDelayMs?: number,
  vendorDetail?: string,
): IntegrationOutboundError {

  const { errorClass, retryable } = classifyHttpStatus(
    status,
    idempotent,
    policy,
  );
  const message =
    `Vendor HTTP ${status}` +
    (vendorErrorCode ? ` (${vendorErrorCode})` : ``) +
    (vendorDetail ? `: ${vendorDetail}` : ``);
  if (errorClass === `auth`) {
    return new IntegrationAuthError(message, status, vendorErrorCode);
  }
  return new IntegrationOutboundError(
    `INTEGRATION_HTTP_${status}`,
    errorClass,
    message,
    { httpStatus: status, vendorErrorCode, retryable, retryDelayMs },
  );

}
