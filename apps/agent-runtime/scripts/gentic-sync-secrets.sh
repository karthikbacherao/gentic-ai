#!/usr/bin/env bash
# Sync apps/agent-runtime/.env.production → secret/gentic-secrets in all agent-runtime namespaces.
#
# Usage:
#   ./scripts/gentic-sync-secrets.sh
#   ./scripts/gentic-sync-secrets.sh /path/to/.env.production

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AR_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${1:-${AR_ROOT}/.env.production}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing env file: ${ENV_FILE}" >&2
  echo "Create ${AR_ROOT}/.env.production or pass a path as the first argument." >&2
  exit 1
fi

NAMESPACES=(gentic-super gentic-system gentic-workers)

echo "Syncing secrets from ${ENV_FILE} to GKE..."
for ns in "${NAMESPACES[@]}"; do
  kubectl create secret generic gentic-secrets \
    --from-env-file="${ENV_FILE}" \
    --namespace="${ns}" \
    --dry-run=client -o yaml \
    | kubectl apply -f -
done
echo "Secrets synced successfully."
