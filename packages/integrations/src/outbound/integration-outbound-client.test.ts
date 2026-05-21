import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';
import { IntegrationAuthError, IntegrationOutboundError } from './errors.js';
import { IntegrationOutboundClient } from './integration-outbound-client.js';
import { InMemoryIntegrationMetricsCollector } from './metrics.js';
import { TenantOutboundLimiter } from './tenant-limiter.js';

const BASE_REQUEST = {
  tenantId: `tenant-a`,
  connectionId: `conn-1`,
  opId: `hubspot.contacts.read`,
  vendor: `hubspot`,
  method: `GET`,
  url: `https://api.hubspot.test/contacts`,
};

function testConfig() {
  return {
    connectTimeoutMs: 1000,
    readTimeoutMs: 1000,
    readMaxAttempts: 3,
    readBackoffBaseMs: 10,
    readBackoffMaxMs: 50,
    tenantMaxConcurrency: 4,
    tenantMaxRpm: 100,
    retryAfterMaxMs: 60_000,
  };
}

describe('IntegrationOutboundClient', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns 2xx without retry', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
    });

    const response = await client.fetch(BASE_REQUEST);
    expect(response.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('retries idempotent 5xx then succeeds', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    const metrics = new InMemoryIntegrationMetricsCollector();
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
      metrics,
    });

    const promise = client.fetch(BASE_REQUEST);
    await vi.runAllTimersAsync();
    const response = await promise;
    expect(response.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(metrics.counters.size).toBeGreaterThan(0);
  });

  it('does not retry 401', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(null, { status: 401 }),
    );
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
    });

    await expect(client.fetch(BASE_REQUEST)).rejects.toBeInstanceOf(
      IntegrationAuthError,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('honors Retry-After on 429', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: { 'retry-after': '2' },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
    });

    const promise = client.fetch(BASE_REQUEST);
    await vi.runAllTimersAsync();
    await promise;
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not retry mutating calls without policy', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(null, { status: 503 }),
    );
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
    });

    await expect(
      client.fetch({ ...BASE_REQUEST, method: `POST` }),
    ).rejects.toBeInstanceOf(IntegrationOutboundError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('retries mutating calls when op exports policy', async () => {
    const policy: MutatingRetryPolicy = {
      allowRetry: true,
      maxAttempts: 2,
      retryableHttpStatuses: [502],
      backoff: { baseMs: 10, maxMs: 50, jitterMs: 0 },
    };
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    const client = new IntegrationOutboundClient({
      config: testConfig(),
      fetchImpl,
    });

    const promise = client.fetch({
      ...BASE_REQUEST,
      method: `POST`,
      idempotent: false,
      mutatingRetryPolicy: policy,
    });
    await vi.runAllTimersAsync();
    const response = await promise;
    expect(response.status).toBe(201);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('enforces tenant concurrency ceiling', () => {
    const limiter = new TenantOutboundLimiter({
      maxConcurrency: 1,
      maxRpm: 100,
    });
    const release = limiter.acquire(`tenant-a`);
    expect(() => limiter.acquire(`tenant-a`)).toThrow();
    release();
  });
});
