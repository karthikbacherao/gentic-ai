#!/usr/bin/env node
/**
 * Push env vars from .env.{production|development|test} to Cloud Run.
 *
 * Usage (from apps/startup-studio or via npm run env:update):
 *   node scripts/update-env.mjs
 *   node scripts/update-env.mjs --env production
 *   node scripts/update-env.mjs --env development --dry-run
 *   APP_ENV=production node scripts/update-env.mjs
 *
 * Requires: gcloud auth, and CLOUD_RUN_SERVICE (default startup-studio).
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { loadEnvFiles, parseEnvFile } from './load-env.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(__dirname, '..');

function argValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return null;
}

const envName = argValue('--env') || process.env.APP_ENV || 'production';
const dryRun = process.argv.includes('--dry-run');

process.env.APP_ENV = envName;
process.env.NODE_ENV = envName === 'test' ? 'test' : envName;
const { loaded } = loadEnvFiles(appRoot, { envName });

const envFile = resolve(appRoot, `.env.${envName}`);
const fileVars = parseEnvFile(envFile);

const ALLOWED_KEYS = [
  'NODE_ENV',
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_APP_TENANT_ID',
  'NEXT_PUBLIC_GA_MEASUREMENT_ID',
  'NEXT_PUBLIC_GOOGLE_ADS_ID',
  'NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION',
  'NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION',
  'NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION',
  'NEXT_PUBLIC_GTM_ID',
  'STARTUP_STUDIO_PG_SCHEMA',
  'STARTUP_STUDIO_DB_MODE',
  'DATABASE_URL',
  'DIRECT_URL',
];

const pairs = [];
for (const key of ALLOWED_KEYS) {
  const value = process.env[key] ?? fileVars[key];
  if (value == null || String(value).trim() === '') continue;
  pairs.push(`${key}=${value}`);
}

if (pairs.length === 0) {
  console.error(
    `No env vars to update. Create .env.${envName} (npm run env:init) and fill values.`,
  );
  console.error(`Loaded files: ${loaded.join(', ') || '(none)'}`);
  process.exit(1);
}

const service = process.env.CLOUD_RUN_SERVICE?.trim() || 'startup-studio';
const project = process.env.GCP_PROJECT_ID?.trim() || 'gentic-451209';
const region = process.env.GCP_REGION?.trim() || 'us-central1';
const joined = pairs.join(',');

console.log(`==> Cloud Run env update`);
console.log(`    service=${service} project=${project} region=${region}`);
console.log(`    source=.env.${envName} (${loaded.join(', ') || 'process.env'})`);
console.log(`    keys=${pairs.map((p) => p.split('=')[0]).join(', ')}`);

if (dryRun) {
  console.log('    dry-run: skipping gcloud');
  process.exit(0);
}

const result = spawnSync(
  'gcloud',
  [
    'run',
    'services',
    'update',
    service,
    `--project=${project}`,
    `--region=${region}`,
    `--update-env-vars=${joined}`,
  ],
  { stdio: 'inherit', shell: false },
);

process.exit(result.status ?? 1);
