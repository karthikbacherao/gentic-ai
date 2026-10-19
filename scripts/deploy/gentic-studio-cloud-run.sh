#!/usr/bin/env bash
# Deploy Gentic Studio to Cloud Run from repo root.
#
# Usage (from repo root):
#   ./scripts/deploy/gentic-studio-cloud-run.sh
#
# Optional env:
#   GCP_PROJECT_ID (default gentic-451209)
#   GCP_REGION (default us-central1)
#   DATABASE_URL / DIRECT_URL — build-time Prisma generate + runtime
#   CURSOR_API_KEY, GITHUB_TOKEN, GITHUB_ORG, VERCEL_TOKEN, VERCEL_TEAM_ID
#   GENTIC_PLATFORM_BASE_URL, PLATFORM_PROVISION_SECRET
#   STUDIO_DRY_RUN, STUDIO_DB_MODE, NEXT_PUBLIC_APP_TENANT_ID, STUDIO_PG_SCHEMA
#
# Secrets can also be set later via:
#   gcloud run services update gentic-studio --update-env-vars=KEY=VALUE ...

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
exec "$ROOT/scripts/deploy/cloud-run.sh" gentic-studio
