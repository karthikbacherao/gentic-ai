#!/usr/bin/env bash
# Recreate GKE internal LoadBalancers for agent-runtime super and Firecrawl.
# Pins the previous VPC IPs so Cloud Run / secrets do not need updating.
#
# Usage (from repo root):
#   ./scripts/gke/create-internal-load-balancers.sh
#
# Requires: kubectl context on gentic-cluster, namespaces gentic-super and firecrawl.
#
# Expected IPs:
#   agent-runtime-super-ilb  (gentic-super)  10.128.0.16  port 80
#   firecrawl-api-internal   (firecrawl)     10.128.0.36  port 3002
#   askable-app-internal-rule (Cloud Run)    10.128.0.21  port 80

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
SUPER_ILB="${REPO_ROOT}/apps/agent-runtime/k8s/autopilot/super-ilb.yaml"
FIRECRAWL_ILB="${REPO_ROOT}/apps/knowledge-source/k8s/firecrawl-internal-lb.yaml"

wait_for_ilb() {
  local ns="$1"
  local name="$2"
  local expected_ip="$3"
  local ip=""
  local i
  echo "Waiting for ${ns}/${name} INTERNAL-IP..."
  for i in $(seq 1 60); do
    ip="$(kubectl get svc "${name}" -n "${ns}" -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || true)"
    if [[ -n "${ip}" ]]; then
      echo "  ${ns}/${name} -> ${ip}"
      if [[ -n "${expected_ip}" && "${ip}" != "${expected_ip}" ]]; then
        echo "  warning: expected ${expected_ip}, got ${ip} (update callers if needed)" >&2
      fi
      return 0
    fi
    sleep 5
  done
  echo "Timed out waiting for ${ns}/${name} INTERNAL-IP" >&2
  kubectl get svc "${name}" -n "${ns}"
  return 1
}

if [[ ! -f "${SUPER_ILB}" || ! -f "${FIRECRAWL_ILB}" ]]; then
  echo "Missing manifest(s). Expected:" >&2
  echo "  ${SUPER_ILB}" >&2
  echo "  ${FIRECRAWL_ILB}" >&2
  exit 1
fi

kubectl get ns gentic-super >/dev/null
kubectl get ns firecrawl >/dev/null

echo "Applying ${SUPER_ILB}"
kubectl apply -f "${SUPER_ILB}"
echo "Applying ${FIRECRAWL_ILB}"
kubectl apply -f "${FIRECRAWL_ILB}"

wait_for_ilb gentic-super agent-runtime-super-ilb 10.128.0.16
wait_for_ilb firecrawl firecrawl-api-internal 10.128.0.36

echo
kubectl get svc agent-runtime-super-ilb -n gentic-super
kubectl get svc firecrawl-api-internal -n firecrawl

"${SCRIPT_DIR}/create-askable-internal-ilb.sh"
