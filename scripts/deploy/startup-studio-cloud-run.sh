#!/usr/bin/env bash
# Deploy LaunchOS / startup-studio to Cloud Run from repo root.
#
# Usage:
#   ./scripts/deploy/startup-studio-cloud-run.sh
#   ./scripts/deploy/cloud-run.sh startup-studio
#
# Prefer apps/startup-studio `npm run deploy` to also push .env.production vars.
#
# Optional env (or apps/startup-studio/.env.production):
#   DATABASE_URL / DIRECT_URL
#   NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_APP_TENANT_ID
#   STARTUP_STUDIO_DB_MODE, STARTUP_STUDIO_PG_SCHEMA
#   GCP_PROJECT_ID, GCP_REGION

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
exec "$ROOT/scripts/deploy/cloud-run.sh" startup-studio
