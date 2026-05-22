/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/askable-telephony-env
 */

const ENV_ASKABLE_BASE_URL = `INTEGRATION_ASKABLE_BASE_URL`;
const ENV_WORKER_SECRET = `INTEGRATION_WORKER_CRON_SECRET`;

/**
 * Askable app base URL for internal integration callbacks (H27).
 */
export function resolveAskableIntegrationBaseUrl(): string {

  const raw =
    process.env[ENV_ASKABLE_BASE_URL]?.trim() ||
    process.env.ASKABLE_APP_URL?.trim() ||
    `http://127.0.0.1:3000`;
  return raw.replace(/\/$/, ``);

}

/**
 * Worker bearer used for server-to-server calls into Askable (same as tool-dispatch).
 */
export function resolveIntegrationWorkerSecret(): string | undefined {

  return process.env[ENV_WORKER_SECRET]?.trim() || undefined;

}
