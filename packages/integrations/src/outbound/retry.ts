/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/retry
 *
 * Backoff and Retry-After helpers for outbound HTTP.
 */

import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';

const HTTP_STATUS_TOO_MANY_REQUESTS = 429;
const RETRY_AFTER_HEADER = `retry-after`;

/**
 * Computes delay before the next attempt (exponential + jitter).
 *
 * @param attemptIndex - Zero-based index of the attempt just completed.
 * @param baseMs - Base backoff milliseconds.
 * @param maxMs - Cap for backoff.
 * @param jitterMs - Random jitter ceiling.
 */
export function computeBackoffDelayMs(
  attemptIndex: number,
  baseMs: number,
  maxMs: number,
  jitterMs: number,
): number {

  const exp = Math.min(maxMs, baseMs * 2 ** attemptIndex);
  const jitter = jitterMs > 0 ? Math.floor(Math.random() * jitterMs) : 0;
  return exp + jitter;

}

/**
 * Parses `Retry-After` (seconds) capped by `maxMs`.
 *
 * @param response - HTTP response that may include the header.
 * @param maxMs - Upper bound from env config.
 */
export function parseRetryAfterMs(
  response: Response,
  maxMs: number,
): number | undefined {

  const raw = response.headers.get(RETRY_AFTER_HEADER);
  if (!raw?.trim()) {
    return undefined;
  }
  const seconds = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }
  return Math.min(maxMs, seconds * 1000);

}

/**
 * Whether an HTTP status is eligible for another mutating attempt.
 *
 * @param status - Response status code.
 * @param policy - Op-exported mutating retry policy.
 */
export function isMutatingStatusRetryable(
  status: number,
  policy: MutatingRetryPolicy,
): boolean {

  if (!policy.allowRetry) {
    return false;
  }
  return policy.retryableHttpStatuses.includes(status);

}

/**
 * Whether a read/idempotent status should be retried.
 *
 * @param status - Response status code.
 */
export function isReadStatusRetryable(status: number): boolean {
  if (status === HTTP_STATUS_TOO_MANY_REQUESTS) {
    return true;
  }
  if (status >= 500 && status <= 599) {
    return true;
  }
  return status === 408 || status === 425;
}
