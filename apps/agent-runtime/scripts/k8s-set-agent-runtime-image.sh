#!/usr/bin/env bash
# List containers in one or more agent-runtime deployments and set image to IMAGE:TAG.
#
# Usage:
#   ./k8s-set-agent-runtime-image.sh <namespace> <deployment> <image-without-tag> <tag>
#
# Examples:
#   ./k8s-set-agent-runtime-image.sh gentic-workers agent-runtime-worker \
#     us-central1-docker.pkg.dev/gentic-451209/gentic-repo/agent-runtime abc123
#
# Multi-deploy (super, system, worker):
#   IMAGE_TAG=abc123 ./k8s-set-agent-runtime-image.sh --all
#
# Environment:
#   IMAGE_TAG   required when using --all (or pass tag as last arg for single deploy)

set -euo pipefail

ALL=false
if [[ "${1:-}" == "--all" ]]; then
  ALL=true
  shift
fi

if $ALL; then
  TAG="${IMAGE_TAG:-${1:?Set IMAGE_TAG or pass tag as first arg after --all}}"
  BASE="${IMAGE_BASE:-us-central1-docker.pkg.dev/gentic-451209/gentic-repo/agent-runtime}"
  SPECS=(
    "gentic-workers:agent-runtime-worker"
    "gentic-super:agent-runtime-super"
    "gentic-system:agent-runtime-system"
  )
  for spec in "${SPECS[@]}"; do
    NS="${spec%%:*}"
    DEP="${spec#*:}"
    echo "=== $NS / $DEP ==="
    "$0" "$NS" "$DEP" "$BASE" "$TAG"
    echo
  done
  exit 0
fi

NS="${1:?namespace (e.g. gentic-workers)}"
DEPLOY="${2:?deployment name (e.g. agent-runtime-worker)}"
IMAGE_BASE="${3:?image without tag (registry/.../repo)}"
TAG="${4:?image tag}"

echo "Deployment: $NS/$DEPLOY"
echo "Containers (name<TAB>current image):"
kubectl -n "$NS" get deploy "$DEPLOY" -o jsonpath='{range .spec.template.spec.containers[*]}{.name}{"\t"}{.image}{"\n"}{end}'
echo

CONTAINERS="$(kubectl -n "$NS" get deploy "$DEPLOY" -o jsonpath='{range .spec.template.spec.containers[*]}{.name}{"\n"}{end}')"
MAPFILE=()
while IFS= read -r line; do
  [[ -n "$line" ]] && MAPFILE+=("$line")
done <<< "$CONTAINERS"

if [[ ${#MAPFILE[@]} -eq 0 ]]; then
  echo "No containers found." >&2
  exit 1
fi

NEW_IMAGE="${IMAGE_BASE}:${TAG}"

if [[ -n "${TARGET_CONTAINER:-}" ]]; then
  FOUND=false
  for C in "${MAPFILE[@]}"; do
    if [[ "$C" == "$TARGET_CONTAINER" ]]; then FOUND=true; break; fi
  done
  if ! $FOUND; then
    echo "TARGET_CONTAINER=$TARGET_CONTAINER not in deployment. Available: ${MAPFILE[*]}" >&2
    exit 1
  fi
  echo "Setting image (TARGET_CONTAINER): $TARGET_CONTAINER -> $NEW_IMAGE"
  kubectl -n "$NS" set image "deploy/$DEPLOY" "${TARGET_CONTAINER}=${NEW_IMAGE}"
elif [[ ${#MAPFILE[@]} -eq 1 ]]; then
  C="${MAPFILE[0]}"
  echo "Setting image: $C -> $NEW_IMAGE"
  kubectl -n "$NS" set image "deploy/$DEPLOY" "${C}=${NEW_IMAGE}"
else
  echo "Multiple containers found. Updating each to: $NEW_IMAGE"
  echo "Tip: set TARGET_CONTAINER=<name> to update only one (e.g. the app container)."
  ARGS=()
  for C in "${MAPFILE[@]}"; do
    echo "  $C -> $NEW_IMAGE"
    ARGS+=("${C}=${NEW_IMAGE}")
  done
  kubectl -n "$NS" set image "deploy/$DEPLOY" "${ARGS[@]}"
fi

echo "Rollout status:"
kubectl -n "$NS" rollout status "deploy/$DEPLOY" --timeout="${ROLLOUT_TIMEOUT:-300s}"

echo "Done."
