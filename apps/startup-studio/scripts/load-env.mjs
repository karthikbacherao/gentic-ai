import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function parseEnvLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  const exportPrefix = trimmed.startsWith('export ') ? 7 : 0;
  const body = trimmed.slice(exportPrefix);
  const eq = body.indexOf('=');
  if (eq <= 0) return null;

  const key = body.slice(0, eq).trim();
  let value = body.slice(eq + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return { key, value };
}

function loadEnvFile(filePath, override) {
  if (!existsSync(filePath)) return false;

  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const parsed = parseEnvLine(line);
    if (!parsed) continue;
    if (override || process.env[parsed.key] === undefined) {
      process.env[parsed.key] = parsed.value;
    }
  }
  return true;
}

function resolveAppEnv() {
  const explicit = process.env.APP_ENV?.trim() || process.env.DOTENV_ENV?.trim();
  if (explicit) return explicit;
  const nodeEnv = process.env.NODE_ENV?.trim();
  if (nodeEnv === 'production' || nodeEnv === 'test' || nodeEnv === 'development') {
    return nodeEnv;
  }
  return 'development';
}

/**
 * Next.js-compatible env cascade for Prisma / deploy / CLI scripts.
 *
 * Order (later wins when override=true for *.local):
 *   .env
 *   .env.{APP_ENV|NODE_ENV}   (development | production | test)
 *   .env.local
 *   .env.{env}.local
 *
 * @param {string} [cwd]
 * @param {{ envName?: string }} [options]
 */
export function loadEnvFiles(cwd = process.cwd(), options = {}) {
  const envName = options.envName || resolveAppEnv();
  const loaded = [];

  if (loadEnvFile(resolve(cwd, '.env'), false)) loaded.push('.env');
  if (loadEnvFile(resolve(cwd, `.env.${envName}`), false)) loaded.push(`.env.${envName}`);
  if (loadEnvFile(resolve(cwd, '.env.local'), true)) loaded.push('.env.local');
  if (loadEnvFile(resolve(cwd, `.env.${envName}.local`), true)) {
    loaded.push(`.env.${envName}.local`);
  }

  process.env.APP_ENV ||= envName;
  return { envName, loaded };
}

export function parseEnvFile(filePath) {
  if (!existsSync(filePath)) return {};
  const out = {};
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const parsed = parseEnvLine(line);
    if (parsed) out[parsed.key] = parsed.value;
  }
  return out;
}
