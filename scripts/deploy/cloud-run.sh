#!/usr/bin/env bash
# Deploy a Gentic app to Cloud Run from repo root.
#
# Build and deploy are separate so Cloud Build can use a full 1h timeout
# (gcloud run deploy --source often hits a shorter build limit):
#   1. gcloud builds submit --async → gcr.io/$PROJECT_ID/$service:latest  (--timeout=3600s)
#      then stream logs until SUCCESS
#   2. gcloud run deploy            → --image=… (runtime env / resources only)
#
# Usage:
#   ./scripts/deploy/cloud-run.sh <service>
#
# Services: askable | askable-ws | askable-wm | askable-mem | knowledge-source | dashboard | gentic-studio | startup-studio
#
# Env overrides: GCP_PROJECT_ID, GCP_REGION, REDIS_HOST, REDIS_PORT, DATABASE_URL, SUPABASE_*,
#                CLOUD_BUILD_TIMEOUT (default 3600s), CLOUD_RUN_IMAGE_TAG (default latest)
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
  gentic-studio | studio → gentic-studio
  startup-studio | launchos → startup-studio

Examples:
  REDIS_HOST=10.0.0.5 ./scripts/deploy/cloud-run.sh askable
  ./scripts/deploy/cloud-run.sh gentic-studio
  ./scripts/deploy/cloud-run.sh startup-studio
  source scripts/deploy/gcdep.sh && gcdep-studio
  source scripts/deploy/gcdep.sh && gcdep-startup-studio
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
  local memory="${7:-}"
  local cpu="${8:-}"

  cp "$dockerfile" ./Dockerfile

  local -a BUILD_ENV=()
  local -a RUNTIME_ENV=()
  local -a RESOURCE_FLAGS=()

  if [[ -n "$memory" ]]; then
    RESOURCE_FLAGS+=(--memory="$memory")
  fi
  if [[ -n "$cpu" ]]; then
    RESOURCE_FLAGS+=(--cpu="$cpu")
  fi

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

  if [[ "$service_key" == "gentic-studio" ]]; then
    # Runtime DB (Build app agents + Studio prisma) — also used as build-arg above.
    add_env_if_set DATABASE_URL "${DATABASE_URL:-}"
    add_env_if_set DIRECT_URL "${DIRECT_URL:-}"
    # Cloud Run is multi-instance — never leave STUDIO_DB_MODE=memory when DATABASE_URL is set.
    if [[ -n "${DATABASE_URL:-}" ]]; then
      add_env_if_set STUDIO_DB_MODE "${STUDIO_DB_MODE:-prisma}"
      if [[ "${STUDIO_DB_MODE:-prisma}" == "memory" ]]; then
        echo "WARN: [gentic-studio] STUDIO_DB_MODE=memory with DATABASE_URL — projects will not persist across instances." >&2
      fi
    else
      add_env_if_set STUDIO_DB_MODE "${STUDIO_DB_MODE:-memory}"
      echo "WARN: [gentic-studio] No DATABASE_URL — using STUDIO_DB_MODE=memory (projects will not persist)." >&2
    fi
    add_env_if_set STUDIO_PG_SCHEMA "${STUDIO_PG_SCHEMA:-gentic_studio}"
    add_env_if_set NEXT_PUBLIC_APP_TENANT_ID "${NEXT_PUBLIC_APP_TENANT_ID:-gentic-studio}"
    add_env_if_set STUDIO_DRY_RUN "${STUDIO_DRY_RUN:-false}"
    add_env_if_set CURSOR_API_KEY "${CURSOR_API_KEY:-}"
    add_env_if_set CURSOR_CLOUD_MODEL "${CURSOR_CLOUD_MODEL:-composer-2.5}"
    add_env_if_set GITHUB_TOKEN "${GITHUB_TOKEN:-}"
    add_env_if_set GITHUB_ORG "${GITHUB_ORG:-gentic-ai}"
    add_env_if_set GITHUB_TEMPLATE_REPO "${GITHUB_TEMPLATE_REPO:-gentic-starter}"
    add_env_if_set GENTIC_PLATFORM_BASE_URL "${GENTIC_PLATFORM_BASE_URL:-https://askable.gentic.in}"
    add_env_if_set PLATFORM_PROVISION_SECRET "${PLATFORM_PROVISION_SECRET:-}"
    add_env_if_set VERCEL_TOKEN "${VERCEL_TOKEN:-}"
    add_env_if_set VERCEL_TEAM_ID "${VERCEL_TEAM_ID:-}"
    add_env_if_set VERCEL_DEPLOY_HOOK_URL "${VERCEL_DEPLOY_HOOK_URL:-}"
    add_env_if_set VERCEL_PROJECT_URL "${VERCEL_PROJECT_URL:-}"
    add_env_if_set STUDIO_PR_MERGE_MODE "${STUDIO_PR_MERGE_MODE:-}"
    add_env_if_set STUDIO_AGENT_WAIT_MS "${STUDIO_AGENT_WAIT_MS:-}"
    add_env_if_set STUDIO_CRON_SECRET "${STUDIO_CRON_SECRET:-}"
    add_env_if_set STUDIO_RSI_TIMEZONE "${STUDIO_RSI_TIMEZONE:-UTC}"
    if [[ -z "${DATABASE_URL:-}" ]]; then
      echo "WARN: [gentic-studio] DATABASE_URL not set — Build app migrate forwarding and prisma mode will fail." >&2
    fi
    if [[ -z "${CURSOR_API_KEY:-}" ]]; then
      echo "WARN: [gentic-studio] CURSOR_API_KEY not set — Cloud Agent stages will fail unless STUDIO_DRY_RUN=true." >&2
    fi
    if [[ -z "${PLATFORM_PROVISION_SECRET:-}" ]]; then
      echo "WARN: [gentic-studio] PLATFORM_PROVISION_SECRET not set — platform tenant minting will dry-run / fail." >&2
    fi
  fi

  if [[ "$service_key" == "startup-studio" ]]; then
    add_env_if_set DATABASE_URL "${DATABASE_URL:-}"
    add_env_if_set DIRECT_URL "${DIRECT_URL:-}"
    add_build_env_if_set NEXT_PUBLIC_SITE_URL "${NEXT_PUBLIC_SITE_URL:-https://launchos.gentic.in}"
    add_env_if_set NEXT_PUBLIC_SITE_URL "${NEXT_PUBLIC_SITE_URL:-https://launchos.gentic.in}"
    add_build_env_if_set NEXT_PUBLIC_APP_TENANT_ID "${NEXT_PUBLIC_APP_TENANT_ID:-gentic-startup-studio}"
    add_env_if_set NEXT_PUBLIC_APP_TENANT_ID "${NEXT_PUBLIC_APP_TENANT_ID:-gentic-startup-studio}"
    # Ads / GA4 — bake into Next client bundle + keep on Cloud Run for SSR tags.
    add_build_env_if_set NEXT_PUBLIC_GA_MEASUREMENT_ID "${NEXT_PUBLIC_GA_MEASUREMENT_ID:-}"
    add_env_if_set NEXT_PUBLIC_GA_MEASUREMENT_ID "${NEXT_PUBLIC_GA_MEASUREMENT_ID:-}"
    add_build_env_if_set NEXT_PUBLIC_GOOGLE_ADS_ID "${NEXT_PUBLIC_GOOGLE_ADS_ID:-}"
    add_env_if_set NEXT_PUBLIC_GOOGLE_ADS_ID "${NEXT_PUBLIC_GOOGLE_ADS_ID:-}"
    add_build_env_if_set NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION:-}"
    add_env_if_set NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_LEAD_FORM_CONVERSION:-}"
    add_build_env_if_set NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION:-}"
    add_env_if_set NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_SURVEY_CONVERSION:-}"
    add_build_env_if_set NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION:-}"
    add_env_if_set NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION "${NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_CONVERSION:-}"
    add_build_env_if_set NEXT_PUBLIC_GTM_ID "${NEXT_PUBLIC_GTM_ID:-}"
    add_env_if_set NEXT_PUBLIC_GTM_ID "${NEXT_PUBLIC_GTM_ID:-}"
    add_env_if_set STARTUP_STUDIO_PG_SCHEMA "${STARTUP_STUDIO_PG_SCHEMA:-gentic_startup_studio}"
    if [[ -n "${DATABASE_URL:-}" ]]; then
      add_env_if_set STARTUP_STUDIO_DB_MODE "${STARTUP_STUDIO_DB_MODE:-prisma}"
      if [[ "${STARTUP_STUDIO_DB_MODE:-prisma}" == "memory" ]]; then
        echo "WARN: [startup-studio] STARTUP_STUDIO_DB_MODE=memory with DATABASE_URL — waitlist will not persist across instances." >&2
      fi
    else
      add_env_if_set STARTUP_STUDIO_DB_MODE "${STARTUP_STUDIO_DB_MODE:-memory}"
      echo "WARN: [startup-studio] No DATABASE_URL — using STARTUP_STUDIO_DB_MODE=memory (waitlist will not persist)." >&2
    fi
  fi

  local build_env_str="" runtime_env_str=""
  if ((${#BUILD_ENV[@]} > 0)); then
    build_env_str="$(join_csv "${BUILD_ENV[@]}")"
  fi
  if ((${#RUNTIME_ENV[@]} > 0)); then
    runtime_env_str="$(join_csv "${RUNTIME_ENV[@]}")"
  fi

  local image_tag="${CLOUD_RUN_IMAGE_TAG:-latest}"
  local image="gcr.io/${PROJECT_ID}/${cloud_run_service}:${image_tag}"
  local build_timeout="${CLOUD_BUILD_TIMEOUT:-3600s}"
  local cloudbuild_file build_args_file
  # macOS/BSD mktemp requires XXXXXX at the end of the template (no suffix after Xs).
  local tmp_dir="${TMPDIR:-/tmp}"
  tmp_dir="${tmp_dir%/}"
  cloudbuild_file="$(mktemp "${tmp_dir}/gentic-cloudbuild.XXXXXX")"
  build_args_file="$(mktemp "${tmp_dir}/gentic-build-args.XXXXXX")"

  # Expand paths into the trap now — locals are gone when EXIT fires after the function returns
  # under `set -u`, which previously caused: cloudbuild_file: unbound variable.
  trap 'rm -f "'"$cloudbuild_file"'" "'"$build_args_file"'"' EXIT

  : >"$build_args_file"
  if ((${#BUILD_ENV[@]} > 0)); then
    printf '%s\n' "${BUILD_ENV[@]}" >"$build_args_file"
  fi

  # Preserve Dockerfile ARG injection (Askable needs DATABASE_URL / Supabase / Redis at build).
  # Build-args are read from a file so the Python heredoc can own stdin.
  if ! python3 - "$image" "$build_timeout" "$cloudbuild_file" "$build_args_file" <<'PY'
import json
import sys

image, timeout, out, args_file = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
args = ["build", "-t", image]
with open(args_file, encoding="utf-8") as f:
    for line in f:
        line = line.rstrip("\n")
        if line:
            args.extend(["--build-arg", line])
args.append(".")
doc = {
    "steps": [{"name": "gcr.io/cloud-builders/docker", "args": args}],
    "images": [image],
    "timeout": timeout,
}
with open(out, "w", encoding="utf-8") as f:
    json.dump(doc, f)
PY
  then
    echo "ERROR: failed to write Cloud Build config (python3 required)." >&2
    exit 1
  fi

  echo "==> Building $image ($service_key) from $dockerfile build-timeout=$build_timeout"
  if [[ -n "$build_env_str" ]]; then
    echo "    build-args: $(echo "$build_env_str" | sed -E 's/=[^,]+/=***/g')"
  fi
  local build_id
  build_id="$(
    gcloud builds submit . \
      --config="$cloudbuild_file" \
      --project="$PROJECT_ID" \
      --timeout="$build_timeout" \
      --async \
      --format='value(id)'
  )"
  if [[ -z "$build_id" ]]; then
    echo "ERROR: gcloud builds submit --async did not return a build id." >&2
    exit 1
  fi
  echo "==> Cloud Build started async id=$build_id (streaming logs until complete)"
  gcloud builds log "$build_id" --project="$PROJECT_ID" --stream
  local build_status
  build_status="$(
    gcloud builds describe "$build_id" \
      --project="$PROJECT_ID" \
      --format='value(status)'
  )"
  if [[ "$build_status" != "SUCCESS" ]]; then
    echo "ERROR: Cloud Build $build_id finished with status=$build_status" >&2
    exit 1
  fi
  echo "==> Cloud Build $build_id SUCCESS"

  echo "==> Deploying $cloud_run_service from $image timeout=$timeout memory=${memory:-default} cpu=${cpu:-default}"

  local -a DEPLOY_CMD=(
    gcloud run deploy "$cloud_run_service"
    --image="$image"
    --project="$PROJECT_ID"
    --region="$REGION"
    --timeout="$timeout"
    --allow-unauthenticated
  )
  if ((${#RESOURCE_FLAGS[@]} > 0)); then
    DEPLOY_CMD+=("${RESOURCE_FLAGS[@]}")
  fi
  if [[ -n "$runtime_env_str" ]]; then
    DEPLOY_CMD+=(--update-env-vars="$runtime_env_str")
  fi

  "${DEPLOY_CMD[@]}"

  rm -f "$cloudbuild_file" "$build_args_file"
  trap - EXIT
}

SERVICE="${1:-}"
if [[ -z "$SERVICE" ]]; then
  usage
  exit 1
fi

case "$SERVICE" in
  askable|app)
    warn_if_missing_supabase askable
    deploy_cloud_run askable apps/askable/Dockerfile askable-app 3600s 1 1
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
  gentic-studio|studio)
    # Next.js + Prisma needs >256Mi; standalone image still benefits from 1Gi.
    deploy_cloud_run gentic-studio apps/gentic-studio/Dockerfile gentic-studio 600s 0 0 '1Gi' '1'
    ;;
  startup-studio|launchos)
    deploy_cloud_run startup-studio apps/startup-studio/Dockerfile startup-studio 300s 0 0 '512Mi' '1'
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
