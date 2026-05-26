/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/integration-outbound-client
 *
 * Centralized vendor HTTP client with retries, limits, and metrics (§8).
 */

import type { MutatingRetryPolicy } from '../contracts/mutating-retry-policy.js';
import {
  buildHttpResponseError,
  extractVendorHttpErrorDetail,
} from './classify.js';
import type { IntegrationOutboundEnvConfig } from './env-config.js';
import { loadIntegrationOutboundEnvConfig } from './env-config.js';
import { IntegrationOutboundError } from './errors.js';
import type { IntegrationMetricsCollector } from './metrics.js';
import { noopIntegrationMetricsCollector } from './metrics.js';
import {
  computeBackoffDelayMs,
  isMutatingStatusRetryable,
  isReadStatusRetryable,
  parseRetryAfterMs,
} from './retry.js';
import { TenantOutboundLimiter } from './tenant-limiter.js';

const IDEMPOTENT_METHODS = new Set([`GET`, `HEAD`, `OPTIONS`]);

export type FetchImplementation = typeof fetch;

export interface IntegrationOutboundRequest {
  tenantId: string;
  connectionId: string;
  opId: string;
  vendor: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  /** When true, applies read retry policy; inferred from method when omitted. */
  idempotent?: boolean;
  mutatingRetryPolicy?: MutatingRetryPolicy;
  vendorErrorCode?: string;
}

export interface IntegrationOutboundClientOptions {
  config?: IntegrationOutboundEnvConfig;
  metrics?: IntegrationMetricsCollector;
  limiter?: TenantOutboundLimiter;
  fetchImpl?: FetchImplementation;
}

/**
 * Shared outbound HTTP enforcement for all integration adapters (L6).
 */
export class IntegrationOutboundClient {

  private readonly config: IntegrationOutboundEnvConfig;
  private readonly metrics: IntegrationMetricsCollector;
  private readonly limiter: TenantOutboundLimiter;
  private readonly fetchImpl: FetchImplementation;

  constructor(options?: IntegrationOutboundClientOptions) {

    this.config = options?.config ?? loadIntegrationOutboundEnvConfig();
    this.metrics = options?.metrics ?? noopIntegrationMetricsCollector;
    this.limiter = options?.limiter ?? new TenantOutboundLimiter({
      maxConcurrency: this.config.tenantMaxConcurrency,
      maxRpm: this.config.tenantMaxRpm,
    });
    this.fetchImpl = options?.fetchImpl ?? fetch;

  }

  /**
   * Executes one vendor HTTP call with tenant limits and retry policy.
   *
   * @param request - Scoped outbound request metadata.
   * @returns Fetch `Response` on success (2xx).
   *
   * Invariants:
   *
   * - Mutating calls never retry unless `mutatingRetryPolicy.allowRetry`.
   * - Metrics record every attempt and final outcome (§9.2).
   */
  async fetch(request: IntegrationOutboundRequest): Promise<Response> {

    const idempotent = resolveIdempotent(request);
    const maxAttempts = this.resolveMaxAttempts(request, idempotent);
    const release = this.limiter.acquire(request.tenantId);
    try {
      return await this.fetchWithRetries(
        request,
        idempotent,
        maxAttempts,
      );
    } finally {
      release();
    }

  }

  private async fetchWithRetries(
    request: IntegrationOutboundRequest,
    idempotent: boolean,
    maxAttempts: number,
  ): Promise<Response> {

    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const labels = buildMetricLabels(request, attempt);
      this.metrics.recordApiAttempt(labels);
      try {
        const response = await this.executeFetch(request);
        await this.assertSuccessResponse(request, response, idempotent);
        this.metrics.recordApiOutcome({ ...labels, success: true });
        return response;
      } catch (err) {
        lastError = err;
        const retryable = err instanceof IntegrationOutboundError &&
          err.retryable;
        this.metrics.recordApiOutcome({ ...labels, success: false });
        if (!retryable || attempt >= maxAttempts - 1) {
          throw err;
        }
        this.metrics.recordRetry(labels);
        const delayMs = this.resolveRetryDelayMs(err, attempt);
        await sleep(delayMs);
      }
    }
    throw lastError;

  }

  private async executeFetch(
    request: IntegrationOutboundRequest,
  ): Promise<Response> {

    const timeoutMs =
      this.config.connectTimeoutMs + this.config.readTimeoutMs;
    const init: RequestInit = {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: AbortSignal.timeout(timeoutMs),
    };
    try {
      return await this.fetchImpl(request.url, init);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new IntegrationOutboundError(
        `INTEGRATION_TRANSPORT_ERROR`,
        `transient`,
        message,
        { retryable: true },
      );
    }

  }

  private async assertSuccessResponse(
    request: IntegrationOutboundRequest,
    response: Response,
    idempotent: boolean,
  ): Promise<void> {

    if (response.ok) {
      return;
    }
    const status = response.status;
    const policy = request.mutatingRetryPolicy;
    const retryable = idempotent
      ? isReadStatusRetryable(status)
      : policy
        ? isMutatingStatusRetryable(status, policy)
        : false;
    const retryDelayMs = parseRetryAfterMs(
      response,
      this.config.retryAfterMaxMs,
    );
    const vendorDetail = await extractVendorHttpErrorDetail(response);
    throw buildHttpResponseError(
      status,
      idempotent,
      policy,
      request.vendorErrorCode,
      retryable ? retryDelayMs : undefined,
      vendorDetail,
    );

  }

  private resolveRetryDelayMs(err: unknown, attempt: number): number {
    if (err instanceof IntegrationOutboundError) {
      if (err.retryDelayMs !== undefined) {
        return err.retryDelayMs;
      }
      if (err.errorClass === `rate_limit`) {
        return computeBackoffDelayMs(attempt, 1000, 60_000, 500);
      }
    }
    return computeBackoffDelayMs(
      attempt,
      this.config.readBackoffBaseMs,
      this.config.readBackoffMaxMs,
      this.config.readBackoffBaseMs,
    );
  }

  private resolveMaxAttempts(
    request: IntegrationOutboundRequest,
    idempotent: boolean,
  ): number {

    if (idempotent) {
      return this.config.readMaxAttempts;
    }
    const policy = request.mutatingRetryPolicy;
    if (policy?.allowRetry) {
      return policy.maxAttempts;
    }
    return 1;

  }

}

function resolveIdempotent(request: IntegrationOutboundRequest): boolean {
  if (request.idempotent !== undefined) {
    return request.idempotent;
  }
  return IDEMPOTENT_METHODS.has(request.method.toUpperCase());
}

function buildMetricLabels(
  request: IntegrationOutboundRequest,
  _attempt: number,
) {

  return {
    tenantId: request.tenantId,
    connectionId: request.connectionId,
    opId: request.opId,
    vendor: request.vendor,
    httpMethod: request.method.toUpperCase(),
    vendorErrorCode: request.vendorErrorCode,
  };

}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Factory for {@link IntegrationOutboundClient}.
 */
export function createIntegrationOutboundClient(
  options?: IntegrationOutboundClientOptions,
): IntegrationOutboundClient {
  return new IntegrationOutboundClient(options);
}
