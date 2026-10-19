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
