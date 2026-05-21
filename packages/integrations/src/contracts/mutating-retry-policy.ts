/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/contracts/mutating-retry-policy
 *
 * Per-operation mutating HTTP retry contract (Design Spec §8.2).
 */

export interface MutatingRetryBackoff {
  baseMs: number;
  maxMs: number;
  jitterMs: number;
}

/**
 * Exported by mutating ops; applied only by {@link IntegrationOutboundClient}.
 */
export interface MutatingRetryPolicy {
  allowRetry: boolean;
  maxAttempts: number;
  retryableHttpStatuses: number[];
  backoff: MutatingRetryBackoff;
}

export const NO_MUTATING_RETRY: MutatingRetryPolicy = {
  allowRetry: false,
  maxAttempts: 1,
  retryableHttpStatuses: [],
  backoff: { baseMs: 0, maxMs: 0, jitterMs: 0 },
};
