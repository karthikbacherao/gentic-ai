#!/usr/bin/env bash
# Deploy LaunchOS / startup-studio to Cloud Run from repo root.
#
# Usage (from apps/startup-studio):
#   npm run deploy
#   npm run deploy -- --skip-env
#   APP_ENV=production npm run deploy
#
# Or from repo root:
#   ./scripts/deploy/cloud-run.sh startup-studio
#   ./apps/startup-studio/scripts/deploy.sh
#
# Loads .env.production (or APP_ENV) then:
#   1. optionally pushes env vars to Cloud Run (env:update)
#   2. builds + deploys via scripts/deploy/cloud-run.sh

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="$(cd "$APP_DIR/../.." && pwd)"
cd "$APP_DIR"

APP_ENV="${APP_ENV:-production}"
export APP_ENV
export NODE_ENV="${NODE_ENV:-$APP_ENV}"

SKIP_ENV=0
for arg in "$@"; do
  case "$arg" in
    --skip-env) SKIP_ENV=1 ;;
    -h|--help)
      sed -n '2,16p' "$0"
      exit 0
      ;;
  esac
done

# Export vars from .env.production (etc.) into this shell for cloud-run.sh
# shellcheck disable=SC1091
eval "$(
  node --input-type=module <<'NODE'
import { loadEnvFiles, parseEnvFile } from './scripts/load-env.mjs';
import { resolve } from 'node:path';

const envName = process.env.APP_ENV || 'production';
loadEnvFiles(process.cwd(), { envName });
const fileVars = parseEnvFile(resolve(process.cwd(), `.env.${envName}`));
const keys = [
  'DATABASE_URL',
  'DIRECT_URL',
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
  'GCP_PROJECT_ID',
  'GCP_REGION',
  'CLOUD_RUN_SERVICE',
];
for (const key of keys) {
  const value = process.env[key] ?? fileVars[key];
  if (value == null || String(value).trim() === '') continue;
  const escaped = String(value).replace(/'/g, `'\"'\"'`);
  process.stdout.write(`export ${key}='${escaped}'\n`);
}
NODE
)"

echo "==> startup-studio deploy (APP_ENV=$APP_ENV)"

if [[ "$SKIP_ENV" -eq 0 ]]; then
  echo "==> Updating Cloud Run env from .env.$APP_ENV (flags-file YAML)"
  APP_ENV="$APP_ENV" bash scripts/update-cloud-run-env.sh
else
  echo "==> Skipping env update (--skip-env)"
fi

echo "==> Building + deploying via cloud-run.sh"
exec "$ROOT/scripts/deploy/cloud-run.sh" startup-studio
