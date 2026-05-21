/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/outbound/env-config
 *
 * Env-driven outbound tunables (Design Spec §8 table).
 */

const ENV_CONNECT_TIMEOUT = `INTEGRATION_HTTP_CONNECT_TIMEOUT_MS`;
const ENV_READ_TIMEOUT = `INTEGRATION_HTTP_READ_TIMEOUT_MS`;
const ENV_READ_MAX_ATTEMPTS = `INTEGRATION_READ_MAX_ATTEMPTS`;
const ENV_READ_BACKOFF_MS = `INTEGRATION_READ_BACKOFF_MS`;
const ENV_READ_BACKOFF_MAX_MS = `INTEGRATION_READ_BACKOFF_MAX_MS`;
const ENV_TENANT_MAX_CONCURRENCY = `INTEGRATION_TENANT_MAX_CONCURRENCY`;
const ENV_TENANT_MAX_RPM = `INTEGRATION_TENANT_MAX_RPM`;
const ENV_RETRY_AFTER_MAX_MS = `INTEGRATION_RETRY_AFTER_MAX_MS`;

const DEFAULT_CONNECT_TIMEOUT_MS = 5_000;
const DEFAULT_READ_TIMEOUT_MS = 25_000;
const DEFAULT_READ_MAX_ATTEMPTS = 4;
const DEFAULT_READ_BACKOFF_MS = 250;
const DEFAULT_READ_BACKOFF_MAX_MS = 8_000;
const DEFAULT_TENANT_MAX_CONCURRENCY = 8;
const DEFAULT_TENANT_MAX_RPM = 120;
const DEFAULT_RETRY_AFTER_MAX_MS = 60_000;

export interface IntegrationOutboundEnvConfig {
  connectTimeoutMs: number;
  readTimeoutMs: number;
  readMaxAttempts: number;
  readBackoffBaseMs: number;
  readBackoffMaxMs: number;
  tenantMaxConcurrency: number;
  tenantMaxRpm: number;
  retryAfterMaxMs: number;
}

/**
 * Loads outbound limits from environment with Design Spec defaults.
 *
 * @param env - Optional env map (tests); defaults to `process.env`.
 */
export function loadIntegrationOutboundEnvConfig(
  env: NodeJS.ProcessEnv = process.env,
): IntegrationOutboundEnvConfig {

  return {
    connectTimeoutMs: readPositiveInt(
      env[ENV_CONNECT_TIMEOUT],
      DEFAULT_CONNECT_TIMEOUT_MS,
    ),
    readTimeoutMs: readPositiveInt(
      env[ENV_READ_TIMEOUT],
      DEFAULT_READ_TIMEOUT_MS,
    ),
    readMaxAttempts: readPositiveInt(
      env[ENV_READ_MAX_ATTEMPTS],
      DEFAULT_READ_MAX_ATTEMPTS,
    ),
    readBackoffBaseMs: readPositiveInt(
      env[ENV_READ_BACKOFF_MS],
      DEFAULT_READ_BACKOFF_MS,
    ),
    readBackoffMaxMs: readPositiveInt(
      env[ENV_READ_BACKOFF_MAX_MS],
      DEFAULT_READ_BACKOFF_MAX_MS,
    ),
    tenantMaxConcurrency: readPositiveInt(
      env[ENV_TENANT_MAX_CONCURRENCY],
      DEFAULT_TENANT_MAX_CONCURRENCY,
    ),
    tenantMaxRpm: readPositiveInt(
      env[ENV_TENANT_MAX_RPM],
      DEFAULT_TENANT_MAX_RPM,
    ),
    retryAfterMaxMs: readPositiveInt(
      env[ENV_RETRY_AFTER_MAX_MS],
      DEFAULT_RETRY_AFTER_MAX_MS,
    ),
  };

}

function readPositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw?.trim()) {
    return fallback;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}
