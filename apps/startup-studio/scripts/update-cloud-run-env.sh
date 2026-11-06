#!/usr/bin/env bash
# Push apps/startup-studio/.env.production to Cloud Run via gcloud --flags-file YAML.
# Same pattern as askable-dash-update-env() (dashboard-app).
#
# Usage:
#   ./scripts/update-cloud-run-env.sh
#   npm run env:update
#   source scripts/deploy/gcdep.sh && startup-studio-update-env
#
# Env overrides: GCP_PROJECT_ID, GCP_REGION, CLOUD_RUN_SERVICE, APP_ENV (default production)

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

APP_ENV="${APP_ENV:-production}"
ENV_FILE="${ENV_FILE:-.env.${APP_ENV}}"
SERVICE="${CLOUD_RUN_SERVICE:-startup-studio}"
PROJECT_ID="${GCP_PROJECT_ID:-gentic-451209}"
REGION="${GCP_REGION:-us-central1}"
TMP_ENV_YAML="${TMPDIR:-/tmp}/startup-studio-env.$$.yaml"

cleanup() {
  rm -f "$TMP_ENV_YAML"
}
trap cleanup EXIT

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: missing $ENV_FILE (run: npm run env:init && fill DATABASE_URL / DIRECT_URL)" >&2
  exit 1
fi

echo "==> Building flags-file from $ENV_FILE"
echo "--set-env-vars:" >"$TMP_ENV_YAML"

# - Remove comments/empty lines
# - Strip existing quotes on values
# - Indent for YAML dictionary format under --set-env-vars
grep -v '^[[:space:]]*#' "$ENV_FILE" | grep -v '^[[:space:]]*$' | while IFS= read -r line || [[ -n "$line" ]]; do
  # Skip lines without KEY=
  [[ "$line" == *=* ]] || continue
  KEY="${line%%=*}"
  KEY="$(echo "$KEY" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  VALUE="${line#*=}"
  VALUE="$(echo "$VALUE" | sed "s/^[[:space:]]*//;s/[[:space:]]*$//;s/^['\"]//;s/['\"]$//")"
  # Escape double quotes inside values for YAML
  VALUE="${VALUE//\"/\\\"}"
  echo "  ${KEY}: \"${VALUE}\"" >>"$TMP_ENV_YAML"
done

KEY_COUNT="$(grep -c '^  ' "$TMP_ENV_YAML" || true)"
if [[ "$KEY_COUNT" -lt 1 ]]; then
  echo "ERROR: no env keys found in $ENV_FILE" >&2
  exit 1
fi

echo "==> Updating Cloud Run service=$SERVICE project=$PROJECT_ID region=$REGION ($KEY_COUNT keys)"
gcloud run services update "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --flags-file="$TMP_ENV_YAML"

echo "==> Done"
