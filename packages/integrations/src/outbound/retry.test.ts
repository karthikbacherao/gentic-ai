import { describe, expect, it, vi } from 'vitest';

import {
  computeBackoffDelayMs,
  isMutatingStatusRetryable,
  isReadStatusRetryable,
  parseRetryAfterMs,
} from './retry.js';
import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';

describe('isReadStatusRetryable', () => {
  it('retries 429 and 5xx', () => {
    expect(isReadStatusRetryable(429)).toBe(true);
    expect(isReadStatusRetryable(503)).toBe(true);
    expect(isReadStatusRetryable(404)).toBe(false);
  });
});

describe('isMutatingStatusRetryable', () => {
  const policy: MutatingRetryPolicy = {
    allowRetry: true,
    maxAttempts: 2,
    retryableHttpStatuses: [502],
    backoff: { baseMs: 100, maxMs: 1000, jitterMs: 0 },
  };

  it('honors op-exported status list', () => {
    expect(isMutatingStatusRetryable(502, policy)).toBe(true);
    expect(isMutatingStatusRetryable(500, policy)).toBe(false);
  });
});

describe('parseRetryAfterMs', () => {
  it('parses seconds and caps by maxMs', () => {
    const response = new Response(null, {
      status: 429,
      headers: { 'retry-after': '120' },
    });
    expect(parseRetryAfterMs(response, 30_000)).toBe(30_000);
  });

  it('returns undefined when header missing', () => {
    expect(parseRetryAfterMs(new Response(null, { status: 429 }), 60_000))
      .toBeUndefined();
  });
});

describe('computeBackoffDelayMs', () => {
  it('applies exponential backoff with jitter', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(computeBackoffDelayMs(0, 250, 8000, 100)).toBe(300);
    expect(computeBackoffDelayMs(2, 250, 8000, 100)).toBe(1050);
    vi.restoreAllMocks();
  });
});
