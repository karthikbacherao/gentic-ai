#!/usr/bin/env bash
# Tear down the Cloud Run regional internal Application Load Balancer at 10.128.0.21.
#
# Nothing currently calls this IP (agent-runtime is paused; Cloud Run env does not use it).
# Recreate before starting GKE workers — gentic-secrets still has:
#   ASKABLE_BASE_URL=http://10.128.0.21
#   AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL=http://10.128.0.21/api/agent-mem/workflow-llm
#
# Does not delete the proxy-only subnet, NAT, supabase-ip, Redis, or Postgres.
#
# Usage (from repo root):
#   ./scripts/gke/delete-askable-internal-ilb.sh
#
# Recreate later:
#   ./scripts/gke/create-askable-internal-ilb.sh

set -euo pipefail

PROJECT="${GENTIC_GCP_PROJECT:-gentic-451209}"
REGION="${GENTIC_GKE_REGION:-us-central1}"
GCLOUD=(gcloud --project="${PROJECT}" --quiet)

echo "Deleting Cloud Run internal ILB askable-app-internal-rule (10.128.0.21)..."

"${GCLOUD[@]}" compute forwarding-rules delete askable-app-internal-rule --region="${REGION}" || true
"${GCLOUD[@]}" compute target-http-proxies delete askable-app-internal-proxy --region="${REGION}" || true
"${GCLOUD[@]}" compute url-maps delete askable-app-internal-map --region="${REGION}" || true

for backend in askable-app-internal-backend askable-wm-internal-backend knowledge-source-internal-backend; do
  "${GCLOUD[@]}" compute backend-services delete "${backend}" --region="${REGION}" || true
done

for neg in askable-app-internal-neg askable-wm-internal-neg knowledge-source-internal-neg; do
  "${GCLOUD[@]}" compute network-endpoint-groups delete "${neg}" --region="${REGION}" || true
done

echo
echo "Remaining forwarding rules:"
"${GCLOUD[@]}" compute forwarding-rules list --format='table(name,region,IPAddress,target)'
