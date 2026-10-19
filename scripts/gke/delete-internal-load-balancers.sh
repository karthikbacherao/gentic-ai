#!/usr/bin/env bash
# Tear down idle internal LoadBalancers (GKE super/Firecrawl + Cloud Run Askable ILB).
# Does not touch Redis, Supabase, Cloud NAT, supabase-ip, or the proxy-only subnet.
#
# Usage (from repo root):
#   ./scripts/gke/delete-internal-load-balancers.sh
#
# Recreate later:
#   ./scripts/gke/create-internal-load-balancers.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Deleting GKE internal LoadBalancers (super ILB, Firecrawl ILB)..."

kubectl delete svc agent-runtime-super-ilb -n gentic-super --ignore-not-found
kubectl delete svc firecrawl-api-internal -n firecrawl --ignore-not-found

echo
echo "Remaining Kubernetes LoadBalancers:"
kubectl get svc -A --field-selector spec.type=LoadBalancer 2>/dev/null || kubectl get svc -A | grep LoadBalancer || echo "(none)"

"${SCRIPT_DIR}/delete-askable-internal-ilb.sh"
