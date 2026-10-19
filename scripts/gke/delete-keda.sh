#!/usr/bin/env bash
# Remove the KEDA operator so Autopilot can drop billed user pods.
# Leaves ScaledObjects / TriggerAuthentications in gentic-* namespaces (CRDs stay)
# so ./scripts/gke/install-keda.sh can reconnect without rewriting autoscaling spec.
#
# Does not start or stop agent-runtime workloads, Redis, or Postgres.
#
# Usage (from repo root):
#   ./scripts/gke/delete-keda.sh

set -euo pipefail

KEDA_NS="${KEDA_NAMESPACE:-keda}"
KEDA_RELEASE="${KEDA_HELM_RELEASE:-keda}"

echo "Uninstalling KEDA operator (${KEDA_RELEASE} in ${KEDA_NS})..."

if command -v helm >/dev/null 2>&1 && helm status "${KEDA_RELEASE}" -n "${KEDA_NS}" >/dev/null 2>&1; then
  helm uninstall "${KEDA_RELEASE}" -n "${KEDA_NS}" --wait || true
else
  echo "No Helm release ${KEDA_RELEASE} in ${KEDA_NS} (or helm missing); deleting namespace only."
fi

kubectl delete namespace "${KEDA_NS}" --ignore-not-found --wait=true

echo
echo "KEDA operator removed. ScaledObjects (if CRDs remain):"
kubectl get scaledobject -A 2>/dev/null || echo "(ScaledObject CRD gone — install-keda.sh will re-apply manifests)"
echo
echo "Remaining pods:"
kubectl get pods -A
echo
echo "Reinstall later: ./scripts/gke/install-keda.sh"
echo "Then start workloads: source apps/agent-runtime/scripts/kube-aliases.zsh && agent-runtime-kube-start-all"
