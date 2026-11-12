# Gentic Cloud Run deploy helpers — add to ~/.zshrc or ~/.bashrc:
#   source /path/to/gentic-app-base-2/scripts/deploy/gcdep.sh
#
# Optional env: GCP_PROJECT_ID, GCP_REGION, REDIS_HOST, DATABASE_URL, SUPABASE_*,
#   KNOWLEDGE_SOURCE_BASE_URL, NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL,
#   WORKFLOW_MANAGER_BASE_URL, WORKFLOW_MANAGER_API_TOKEN, GENTIC_OPERATOR_PROD_HOST

if [[ -n "${ZSH_VERSION:-}" ]]; then
  _GENTIC_REPO_ROOT="$(cd "$(dirname "${(%):-%N}")/../.." && pwd)"
else
  _GENTIC_REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
fi

_gcdep() {
  (cd "$_GENTIC_REPO_ROOT" && ./scripts/deploy/cloud-run.sh "$1")
}

gcdep-askable() {
  _gcdep askable
}

gcdep-ws-askable() {
  _gcdep askable-ws
}

gcdep-wm-askable() {
  _gcdep askable-wm
}

gcdep-mem-askable() {
  _gcdep askable-mem
}

gcdep-ks-askable() {
  _gcdep knowledge-source
}

gcdep-dashboard() {
  _gcdep dashboard
}

gcdep-studio() {
  _gcdep gentic-studio
}

gcdep-startup-studio() {
  _gcdep startup-studio
}

gcdep-launchos() {
  _gcdep startup-studio
}

# ---------------------------------------------------------------------------
# Cloud Run env updaters (gcloud --flags-file YAML from .env.production)
# Same pattern as askable-dash-update-env for dashboard-app.
# ---------------------------------------------------------------------------

_gentic_cloud_run_update_env_from_file() {
  local app_rel=$1
  local service=$2
  local env_file_name=${3:-.env.production}
  local app_dir="$_GENTIC_REPO_ROOT/$app_rel"
  local env_file="$app_dir/$env_file_name"
  local project="${GCP_PROJECT_ID:-gentic-451209}"
  local region="${GCP_REGION:-us-central1}"
  local tmp_yaml
  # macOS/BSD mktemp requires XXXXXX at the end of the template (no .yaml suffix).
  tmp_yaml="$(mktemp "${TMPDIR:-/tmp}/gentic-env.XXXXXX")" || {
    echo "ERROR: mktemp failed" >&2
    return 1
  }

  if [[ ! -f "$env_file" ]]; then
    rm -f "$tmp_yaml"
    echo "ERROR: missing $env_file" >&2
    return 1
  fi

  echo "--set-env-vars:" >"$tmp_yaml"
  grep -v '^[[:space:]]*#' "$env_file" | grep -v '^[[:space:]]*$' | while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" == *=* ]] || continue
    local key="${line%%=*}"
    key="$(echo "$key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    local value="${line#*=}"
    value="$(echo "$value" | sed "s/^[[:space:]]*//;s/[[:space:]]*$//;s/^['\"]//;s/['\"]$//")"
    value="${value//\"/\\\"}"
    echo "  ${key}: \"${value}\"" >>"$tmp_yaml"
  done

  if ! grep -q '^  ' "$tmp_yaml"; then
    rm -f "$tmp_yaml"
    echo "ERROR: no env keys found in $env_file" >&2
    return 1
  fi

  echo "==> Updating $service from $env_file (project=$project region=$region)"
  gcloud run services update "$service" \
    --project="$project" \
    --region="$region" \
    --flags-file="$tmp_yaml"
  local status=$?
  rm -f "$tmp_yaml"
  return "$status"
}

askable-dash-update-env() {
  _gentic_cloud_run_update_env_from_file "apps/dashboard" "dashboard-app" ".env.production"
}

startup-studio-update-env() {
  _gentic_cloud_run_update_env_from_file "apps/startup-studio" "${CLOUD_RUN_SERVICE:-startup-studio}" ".env.production"
}

launchos-update-env() {
  startup-studio-update-env
}
