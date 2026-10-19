#!/usr/bin/env node
/**
 * Prisma migrate deploy for gentic_studio.
 *
 * Loads env files (first wins per key):
 *   .env.local → .env.production → .env → .env.development
 *
 * Usage:
 *   npm run db:migrate
 *   # or force a file:
 *   STUDIO_ENV_FILE=.env.production npm run db:migrate
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(root, '..');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return false;
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
  return true;
}

function loadEnvFiles() {
  const forced = process.env.STUDIO_ENV_FILE?.trim();
  if (forced) {
    const file = path.isAbsolute(forced) ? forced : path.join(appRoot, forced);
    if (!loadEnvFile(file)) {
      console.error(`STUDIO_ENV_FILE not found: ${file}`);
      process.exit(1);
    }
    console.log(`Loaded env from ${path.basename(file)}`);
    return;
  }

  const loaded = [];
  for (const name of ['.env.local', '.env.production', '.env', '.env.development']) {
    if (loadEnvFile(path.join(appRoot, name))) loaded.push(name);
  }
  if (loaded.length > 0) {
    console.log(`Loaded env from: ${loaded.join(', ')}`);
  }
}

loadEnvFiles();

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error(
    'DATABASE_URL is required for db:migrate. Set it in .env.production / .env.local / .env (DIRECT_URL defaults to DATABASE_URL if omitted).',
  );
  process.exit(1);
}

process.env.DIRECT_URL = process.env.DIRECT_URL?.trim() || databaseUrl;

const result = spawnSync(
  'npx',
  ['prisma', 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'],
  {
    cwd: appRoot,
    stdio: 'inherit',
    env: process.env,
  },
);

process.exit(result.status ?? 1);
