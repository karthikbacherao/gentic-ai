#!/usr/bin/env bash
# Install (or upgrade) the KEDA operator and restore agent-runtime ScaledObjects.
# ScaledObjects are left paused at 0 replicas so a parked cluster does not scale up.
# Start workloads afterwards with agent-runtime-kube-start-all.
#
# Usage (from repo root):
#   ./scripts/gke/install-keda.sh
#
# Optional:
#   KEDA_CHART_VERSION=2.17.1 ./scripts/gke/install-keda.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
KEDA_NS="${KEDA_NAMESPACE:-keda}"
KEDA_RELEASE="${KEDA_HELM_RELEASE:-keda}"
CHART_VERSION_ARGS=()
if [[ -n "${KEDA_CHART_VERSION:-}" ]]; then
  CHART_VERSION_ARGS=(--version "${KEDA_CHART_VERSION}")
fi

TRIGGER_AUTH="${REPO_ROOT}/apps/agent-runtime/k8s/autopilot/keda-trigger-auth.yaml"
SCALED_OBJECTS="${REPO_ROOT}/apps/agent-runtime/k8s/autopilot/keda-scaledobjects.yaml"

pause_scaledobjects() {
  kubectl annotate scaledobject agent-runtime-super -n gentic-super \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-system -n gentic-system \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-worker -n gentic-workers \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-wm-dispatch-bridge -n gentic-workers \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite 2>/dev/null || true
}

if ! command -v helm >/dev/null 2>&1; then
  echo "helm is required (https://helm.sh/docs/intro/install/)" >&2
  exit 1
fi

if [[ ! -f "${TRIGGER_AUTH}" || ! -f "${SCALED_OBJECTS}" ]]; then
  echo "Missing KEDA manifests:" >&2
  echo "  ${TRIGGER_AUTH}" >&2
  echo "  ${SCALED_OBJECTS}" >&2
  exit 1
fi

echo "Installing KEDA via Helm (${KEDA_RELEASE} / ${KEDA_NS})..."
helm repo add kedacore https://kedacore.github.io/charts >/dev/null
helm repo update kedacore >/dev/null
helm upgrade --install "${KEDA_RELEASE}" kedacore/keda \
  --namespace "${KEDA_NS}" \
  --create-namespace \
  --wait \
  --timeout 5m \
  "${CHART_VERSION_ARGS[@]}"

echo "Waiting for KEDA pods..."
kubectl wait --for=condition=Ready pods -l app.kubernetes.io/name=keda-operator -n "${KEDA_NS}" --timeout=180s
kubectl wait --for=condition=Ready pods -l app.kubernetes.io/name=keda-admission-webhooks -n "${KEDA_NS}" --timeout=180s || true

echo "Applying TriggerAuthentications + ScaledObjects..."
kubectl apply -f "${TRIGGER_AUTH}"
kubectl apply -f "${SCALED_OBJECTS}"
pause_scaledobjects

echo
kubectl get pods -n "${KEDA_NS}"
kubectl get scaledobject -A
echo
echo "KEDA is installed; ScaledObjects are paused at 0."
echo "Start agent-runtime: source apps/agent-runtime/scripts/kube-aliases.zsh && agent-runtime-kube-start-all"
