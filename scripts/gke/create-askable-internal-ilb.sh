#!/usr/bin/env bash
# Recreate the Cloud Run regional internal Application Load Balancer at 10.128.0.21.
# Host routing: app.internal → askable-app, wm.internal → askable-wm,
# knowledge.internal → knowledge-source-app. Default host → askable-app.
#
# Requires: Cloud Run services askable-app, askable-wm, knowledge-source-app
#           and proxy-only subnet us-central1-proxy-subnet (left in place on delete).
#
# Usage (from repo root):
#   ./scripts/gke/create-askable-internal-ilb.sh

set -euo pipefail

PROJECT="${GENTIC_GCP_PROJECT:-gentic-451209}"
REGION="${GENTIC_GKE_REGION:-us-central1}"
NETWORK="${GENTIC_VPC_NETWORK:-default}"
SUBNET="${GENTIC_VPC_SUBNET:-default}"
IP="${ASKABLE_INTERNAL_ILB_IP:-10.128.0.21}"
GCLOUD=(gcloud --project="${PROJECT}" --quiet)

ensure_neg() {
  local name="$1"
  local run_service="$2"
  if "${GCLOUD[@]}" compute network-endpoint-groups describe "${name}" --region="${REGION}" >/dev/null 2>&1; then
    echo "NEG ${name} already exists"
    return 0
  fi
  echo "Creating NEG ${name} → Cloud Run ${run_service}"
  "${GCLOUD[@]}" compute network-endpoint-groups create "${name}" \
    --region="${REGION}" \
    --network-endpoint-type=serverless \
    --cloud-run-service="${run_service}"
}

ensure_backend() {
  local backend="$1"
  local neg="$2"
  if "${GCLOUD[@]}" compute backend-services describe "${backend}" --region="${REGION}" >/dev/null 2>&1; then
    echo "Backend ${backend} already exists"
    return 0
  fi
  echo "Creating backend ${backend}"
  "${GCLOUD[@]}" compute backend-services create "${backend}" \
    --load-balancing-scheme=INTERNAL_MANAGED \
    --protocol=HTTP \
    --timeout=30s \
    --region="${REGION}"
  "${GCLOUD[@]}" compute backend-services add-backend "${backend}" \
    --region="${REGION}" \
    --network-endpoint-group="${neg}" \
    --network-endpoint-group-region="${REGION}"
}

echo "Recreating Cloud Run internal ILB at ${IP}..."

ensure_neg askable-app-internal-neg askable-app
ensure_neg askable-wm-internal-neg askable-wm
ensure_neg knowledge-source-internal-neg knowledge-source-app

ensure_backend askable-app-internal-backend askable-app-internal-neg
ensure_backend askable-wm-internal-backend askable-wm-internal-neg
ensure_backend knowledge-source-internal-backend knowledge-source-internal-neg

if "${GCLOUD[@]}" compute url-maps describe askable-app-internal-map --region="${REGION}" >/dev/null 2>&1; then
  echo "URL map askable-app-internal-map already exists"
else
  echo "Creating URL map askable-app-internal-map"
  "${GCLOUD[@]}" compute url-maps create askable-app-internal-map \
    --region="${REGION}" \
    --default-service=askable-app-internal-backend
  "${GCLOUD[@]}" compute url-maps add-path-matcher askable-app-internal-map \
    --region="${REGION}" \
    --path-matcher-name=app-matcher \
    --default-service=askable-app-internal-backend \
    --new-hosts=app.internal
  "${GCLOUD[@]}" compute url-maps add-path-matcher askable-app-internal-map \
    --region="${REGION}" \
    --path-matcher-name=wm-matcher \
    --default-service=askable-wm-internal-backend \
    --new-hosts=wm.internal
  "${GCLOUD[@]}" compute url-maps add-path-matcher askable-app-internal-map \
    --region="${REGION}" \
    --path-matcher-name=knowledge-matcher \
    --default-service=knowledge-source-internal-backend \
    --new-hosts=knowledge.internal
fi

if "${GCLOUD[@]}" compute target-http-proxies describe askable-app-internal-proxy --region="${REGION}" >/dev/null 2>&1; then
  echo "Proxy askable-app-internal-proxy already exists"
else
  echo "Creating target HTTP proxy"
  "${GCLOUD[@]}" compute target-http-proxies create askable-app-internal-proxy \
    --region="${REGION}" \
    --url-map=askable-app-internal-map \
    --url-map-region="${REGION}"
fi

if "${GCLOUD[@]}" compute forwarding-rules describe askable-app-internal-rule --region="${REGION}" >/dev/null 2>&1; then
  echo "Forwarding rule askable-app-internal-rule already exists"
else
  echo "Creating forwarding rule at ${IP}"
  "${GCLOUD[@]}" compute forwarding-rules create askable-app-internal-rule \
    --load-balancing-scheme=INTERNAL_MANAGED \
    --network="${NETWORK}" \
    --subnet="${SUBNET}" \
    --address="${IP}" \
    --ports=80 \
    --region="${REGION}" \
    --target-http-proxy=askable-app-internal-proxy \
    --target-http-proxy-region="${REGION}"
fi

echo
"${GCLOUD[@]}" compute forwarding-rules describe askable-app-internal-rule \
  --region="${REGION}" --format='yaml(name,IPAddress,portRange,loadBalancingScheme,target)'
echo "Workers should use ASKABLE_BASE_URL=http://${IP} (optional Host: app.internal)."
