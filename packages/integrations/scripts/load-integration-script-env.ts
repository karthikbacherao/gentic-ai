/**
 * Loads monorepo env for integration CLI scripts (aligned with Askable integration tests).
 *
 * Primary: `apps/askable/.env.test` (overrides `.env` / `.env.local`).
 * Also loads `packages/integrations/.env.test` when present.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const integrationsRoot = path.resolve(scriptDir, `..`);
const repoRoot = path.resolve(integrationsRoot, `../..`);
const askableRoot = path.join(repoRoot, `apps/askable`);
const databaseRoot = path.join(repoRoot, `packages/database`);

const TENANT_ID_ENV_KEYS = [
  `INTEGRATIONS_DISPATCH_TENANT_ID`,
  `INTEGRATIONS_E2E_TENANT_ID`,
  `INTEGRATIONS_TENANT_ID`,
] as const;

export function loadIntegrationScriptEnv(): { loadedFiles: string[] } {

  process.env.DOTENV_CONFIG_QUIET = `true`;
  process.env.PRISMA_REDIS_CACHE = `false`;

  const loadedFiles: string[] = [];
  const candidates = [
    path.join(databaseRoot, `.env`),
    path.join(databaseRoot, `.env.development`),
    path.join(askableRoot, `.env`),
    path.join(askableRoot, `.env.local`),
    path.join(askableRoot, `.env.development`),
    path.join(askableRoot, `.env.test`),
    path.join(integrationsRoot, `.env.test`),
    path.join(integrationsRoot, `.env.local`),
  ];

  for (const file of candidates) {
    if (!fs.existsSync(file)) {
      continue;
    }
    const result = loadEnv({ path: file, override: loadedFiles.length > 0 });
    if (!result.error) {
      loadedFiles.push(file);
    }
  }

  if (process.env.TEST_DATABASE_URL?.trim()) {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  }
  if (process.env.TEST_DIRECT_URL?.trim()) {
    process.env.DIRECT_URL = process.env.TEST_DIRECT_URL;
  }

  return { loadedFiles };

}

export function resolveTenantIdFromEnv(): string | undefined {

  for (const key of TENANT_ID_ENV_KEYS) {
    const value = process.env[key]?.trim();
    if (value) {
      return value;
    }
  }
  return undefined;

}

export function formatTenantIdEnvHint(loadedFiles: string[]): string {

  const checks = TENANT_ID_ENV_KEYS.map((key) => {
    const value = process.env[key]?.trim();
    return `  ${key}=${value ? `(set, ${value.length} chars)` : `(unset)`}`;
  }).join(`\n`);

  const files =
    loadedFiles.length > 0
      ? loadedFiles.map((file) => `  ${file}`).join(`\n`)
      : `  (none — create apps/askable/.env.test)`;

  return (
    `Set tenant id in apps/askable/.env.test using one of:\n` +
    `  INTEGRATIONS_DISPATCH_TENANT_ID=askable-<your-user-id>\n` +
    `  (aliases: INTEGRATIONS_E2E_TENANT_ID, INTEGRATIONS_TENANT_ID)\n\n` +
    `Env files loaded:\n${files}\n\n` +
    `Values seen after load:\n${checks}`
  );

}
