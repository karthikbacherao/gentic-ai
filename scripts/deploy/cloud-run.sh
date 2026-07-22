#!/usr/bin/env bash
# Deploy a Gentic app to Cloud Run from repo root (gcloud run deploy --source).
#
# Usage:
#   ./scripts/deploy/cloud-run.sh <service>
#
# Services: askable | askable-ws | askable-wm | askable-mem | knowledge-source | dashboard
#
# Env overrides: GCP_PROJECT_ID, GCP_REGION, REDIS_HOST, REDIS_PORT, DATABASE_URL, SUPABASE_*
#
# Shell helpers: source scripts/deploy/gcdep.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

PROJECT_ID="${GCP_PROJECT_ID:-gentic-451209}"
REGION="${GCP_REGION:-us-central1}"
REDIS_PORT="${REDIS_PORT:-6379}"

usage() {
  cat <<'EOF'
Usage: cloud-run.sh <service>

Services:
  askable              → askable-app
  askable-ws | ws      → askable-ws
  askable-wm | wm      → askable-wm
  askable-mem | mem    → askable-mem
  knowledge-source | ks → knowledge-source-app
  dashboard | dash   → dashboard-app

Examples:
  REDIS_HOST=10.0.0.5 ./scripts/deploy/cloud-run.sh askable
  source scripts/deploy/gcdep.sh && gcdep-wm-askable
EOF
}

join_csv() {
  if (($# == 0)); then
    return 0
  fi
  local out=""
  local item
  for item in "$@"; do
    if [[ -z "$out" ]]; then
      out="$item"
    else
      out="${out},${item}"
    fi
  done
  printf '%s' "$out"
}

add_env_if_set() {
  local key=$1
  local value=$2
  if [[ -n "$value" ]]; then
    BUILD_ENV+=("${key}=${value}")
    RUNTIME_ENV+=("${key}=${value}")
  fi
}

add_build_env_if_set() {
  local key=$1
  local value=$2
  if [[ -n "$value" ]]; then
    BUILD_ENV+=("${key}=${value}")
  fi
}

add_supabase_env() {
  local url="${SUPABASE_URL:-${NEXT_PUBLIC_SUPABASE_URL:-}}"
  local anon="${SUPABASE_ANON_KEY:-${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}}"
  if [[ -n "$url" ]]; then
    BUILD_ENV+=("SUPABASE_URL=${url}" "NEXT_PUBLIC_SUPABASE_URL=${url}")
    RUNTIME_ENV+=("SUPABASE_URL=${url}" "NEXT_PUBLIC_SUPABASE_URL=${url}")
  fi
  if [[ -n "$anon" ]]; then
    BUILD_ENV+=("SUPABASE_ANON_KEY=${anon}" "NEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}")
    RUNTIME_ENV+=("SUPABASE_ANON_KEY=${anon}" "NEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}")
  fi
}

warn_if_missing_supabase() {
  local service_key=$1
  local url="${SUPABASE_URL:-${NEXT_PUBLIC_SUPABASE_URL:-}}"
  local anon="${SUPABASE_ANON_KEY:-${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}}"
  if [[ -z "$url" || -z "$anon" ]]; then
    echo "WARN: [$service_key] Supabase not configured — login will fail. Export SUPABASE_URL and SUPABASE_ANON_KEY (or NEXT_PUBLIC_*)." >&2
  fi
}

warn_if_missing_supabase_service_key() {
  local service_key=$1
  if [[ -z "${SUPABASE_SERVICE_KEY:-}" ]]; then
    echo "WARN: [$service_key] SUPABASE_SERVICE_KEY not set — email-confirmation recovery and demo signup will not auto-confirm." >&2
  fi
}

deploy_cloud_run() {
  local service_key=$1
  local dockerfile=$2
  local cloud_run_service=$3
  local timeout=$4
  local needs_gcp=$5
  local needs_redis=$6

  cp "$dockerfile" ./Dockerfile

  local -a BUILD_ENV=()
  local -a RUNTIME_ENV=()

  if [[ "$needs_gcp" == "1" ]]; then
    BUILD_ENV+=(
      "GCP_PROJECT_ID=${PROJECT_ID}"
      "INTEGRATION_GCP_PROJECT_ID=${PROJECT_ID}"
      "GOOGLE_CLOUD_PROJECT=${PROJECT_ID}"
    )
    RUNTIME_ENV+=(
      "GCP_PROJECT_ID=${PROJECT_ID}"
      "INTEGRATION_GCP_PROJECT_ID=${PROJECT_ID}"
      "GOOGLE_CLOUD_PROJECT=${PROJECT_ID}"
    )
  fi

  if [[ "$needs_redis" == "1" ]]; then
    if [[ -z "${REDIS_HOST:-}" ]]; then
      echo "WARN: [$service_key] REDIS_HOST not set — build may log ECONNREFUSED; export REDIS_HOST before deploy." >&2
    fi
    add_env_if_set REDIS_HOST "${REDIS_HOST:-}"
    add_env_if_set REDIS_PORT "$REDIS_PORT"
  fi

  add_build_env_if_set DATABASE_URL "${DATABASE_URL:-}"
  add_build_env_if_set DIRECT_URL "${DIRECT_URL:-}"
  add_build_env_if_set SHADOW_DATABASE_URL "${SHADOW_DATABASE_URL:-}"
  add_supabase_env
  add_env_if_set SUPABASE_SERVICE_KEY "${SUPABASE_SERVICE_KEY:-}"
  add_build_env_if_set FIRECRAWL_API_KEY "${FIRECRAWL_API_KEY:-}"
  add_build_env_if_set FIRECRAWL_BASE_URL "${FIRECRAWL_BASE_URL:-}"
  add_build_env_if_set NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL "${NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL:-${KNOWLEDGE_SOURCE_BASE_URL:-}}"
  add_build_env_if_set NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL "${NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL:-}"
  add_build_env_if_set NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL "${NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL:-${ASKABLE_BASE_URL:-https://askable.gentic.in}}"
  add_build_env_if_set NEXT_PUBLIC_ASKABLE_BASE_URL "${NEXT_PUBLIC_ASKABLE_BASE_URL:-${ASKABLE_BASE_URL:-https://askable.gentic.in}}"
  add_env_if_set KNOWLEDGE_SOURCE_BASE_URL "${KNOWLEDGE_SOURCE_BASE_URL:-${NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL:-}}"
  add_env_if_set ASKABLE_BASE_URL "${ASKABLE_BASE_URL:-https://askable.gentic.in}"
  add_env_if_set NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL "${NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL:-${ASKABLE_BASE_URL:-https://askable.gentic.in}}"
  add_env_if_set NEXT_PUBLIC_ASKABLE_BASE_URL "${NEXT_PUBLIC_ASKABLE_BASE_URL:-${ASKABLE_BASE_URL:-https://askable.gentic.in}}"
  add_env_if_set WORKFLOW_MANAGER_BASE_URL "${WORKFLOW_MANAGER_BASE_URL:-}"
  add_env_if_set WORKFLOW_MANAGER_API_TOKEN "${WORKFLOW_MANAGER_API_TOKEN:-${AGENT_MEM_API_TOKEN:-}}"
  add_env_if_set GENTIC_OPERATOR_PROD_HOST "${GENTIC_OPERATOR_PROD_HOST:-}"
  add_env_if_set ASKABLE_NATIVE_AUDIO_MODEL_ID "${ASKABLE_NATIVE_AUDIO_MODEL_ID:-}"
  add_build_env_if_set NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID "${NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID:-${ASKABLE_NATIVE_AUDIO_MODEL_ID:-}}"
  add_build_env_if_set NEXT_PUBLIC_CALENDLY_BOOKING_URL "${NEXT_PUBLIC_CALENDLY_BOOKING_URL:-}"
  add_build_env_if_set NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION:-}"
  add_env_if_set NEXT_PUBLIC_CALENDLY_BOOKING_URL "${NEXT_PUBLIC_CALENDLY_BOOKING_URL:-}"
  add_env_if_set NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION:-}"
  add_env_if_set GA4_MEASUREMENT_ID "${GA4_MEASUREMENT_ID:-${NEXT_PUBLIC_GA_MEASUREMENT_ID:-G-VERXP2E4Q5}}"
  add_env_if_set GA4_API_SECRET "${GA4_API_SECRET:-}"

  local build_env_str="" runtime_env_str=""
  if ((${#BUILD_ENV[@]} > 0)); then
    build_env_str="$(join_csv "${BUILD_ENV[@]}")"
  fi
  if ((${#RUNTIME_ENV[@]} > 0)); then
    runtime_env_str="$(join_csv "${RUNTIME_ENV[@]}")"
  fi

  echo "==> Deploying $cloud_run_service ($service_key) from $dockerfile"

  if [[ -n "$build_env_str" && -n "$runtime_env_str" ]]; then
    gcloud run deploy "$cloud_run_service" \
      --source . \
      --project="$PROJECT_ID" \
      --region="$REGION" \
      --timeout="$timeout" \
      --allow-unauthenticated \
      --set-build-env-vars="$build_env_str" \
      --update-env-vars="$runtime_env_str"
  elif [[ -n "$build_env_str" ]]; then
    gcloud run deploy "$cloud_run_service" \
      --source . \
      --project="$PROJECT_ID" \
      --region="$REGION" \
      --timeout="$timeout" \
      --allow-unauthenticated \
      --set-build-env-vars="$build_env_str"
  elif [[ -n "$runtime_env_str" ]]; then
    gcloud run deploy "$cloud_run_service" \
      --source . \
      --project="$PROJECT_ID" \
      --region="$REGION" \
      --timeout="$timeout" \
      --allow-unauthenticated \
      --update-env-vars="$runtime_env_str"
  else
    gcloud run deploy "$cloud_run_service" \
      --source . \
      --project="$PROJECT_ID" \
      --region="$REGION" \
      --timeout="$timeout" \
      --allow-unauthenticated
  fi
}

SERVICE="${1:-}"
if [[ -z "$SERVICE" ]]; then
  usage
  exit 1
fi

case "$SERVICE" in
  askable|app)
    warn_if_missing_supabase askable
    deploy_cloud_run askable apps/askable/Dockerfile askable-app 3600 1 1
    ;;
  askable-ws|ws)
    warn_if_missing_supabase askable-ws
    deploy_cloud_run askable-ws apps/askable/Dockerfile-ws askable-ws 3600 1 1
    ;;
  askable-wm|wm)
    deploy_cloud_run askable-wm apps/workflow-manager/Dockerfile askable-wm 300 0 0
    ;;
  askable-mem|mem)
    deploy_cloud_run askable-mem apps/agent-mem/Dockerfile-mem askable-mem 300 0 0
    ;;
  knowledge-source|ks)
    deploy_cloud_run knowledge-source apps/knowledge-source/Dockerfile knowledge-source-app 300 0 0
    ;;
  dashboard|dash)
    warn_if_missing_supabase dashboard
    warn_if_missing_supabase_service_key dashboard
    deploy_cloud_run dashboard apps/dashboard/Dockerfile dashboard-app 300 0 0
    ;;
  -h|--help|help)
    usage
    ;;
  *)
    echo "Unknown service: $SERVICE" >&2
    usage
    exit 1
    ;;
esac
