#!/usr/bin/env bash
# Build agent-runtime from turbo prune output (context = out/).
# Prune output may omit packaged registry YAML; copy it in before docker build.
#
# Usage (from apps/agent-runtime):
#   ./scripts/docker-build-pruned.sh [image:tag]
#
# Example:
#   ./scripts/docker-build-pruned.sh \
#     us-central1-docker.pkg.dev/gentic-451209/gentic-repo/agent-runtime:$(git rev-parse --short HEAD)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ROOT="$(cd "$APP_DIR/../.." && pwd)"
OUT_DIR="${OUT_DIR:-$ROOT/out}"
IMAGE="${1:-us-central1-docker.pkg.dev/gentic-451209/gentic-repo/agent-runtime:local}"
FORCE_PRUNE="${FORCE_PRUNE:-0}"

TURBO_BIN="$ROOT/node_modules/.bin/turbo"
if [[ ! -x "$TURBO_BIN" ]]; then
  echo "error: $TURBO_BIN not found — run npm install at repo root first" >&2
  exit 1
fi

cd "$ROOT"

if [[ "$FORCE_PRUNE" == 1 ]] || [[ ! -f "$OUT_DIR/json/package.json" ]]; then
  echo "==> turbo prune agent-runtime --docker (repo: $ROOT)"
  rm -rf "$OUT_DIR"
  # Do not use `npx turbo` — it can re-exec turbo in a loop (prints prune output repeatedly).
  CI=true "$TURBO_BIN" prune agent-runtime --docker --no-update-notifier --out-dir="$OUT_DIR"
else
  echo "==> reusing existing prune at $OUT_DIR (FORCE_PRUNE=1 to refresh)"
fi

REG_SRC="$ROOT/packages/lib/src/gentic/registry"
REG_DST="$OUT_DIR/full/packages/lib/src/gentic/registry"

echo "==> copy packaged registry YAML into prune context"
mkdir -p "$REG_DST/agents" "$REG_DST/models"
rm -rf "$REG_DST/agents/defs" "$REG_DST/skills" "$REG_DST/models/defs"
cp -R "$REG_SRC/agents/defs" "$REG_DST/agents/defs"
cp -R "$REG_SRC/skills" "$REG_DST/skills"
cp -R "$REG_SRC/models/defs" "$REG_DST/models/defs"

echo "==> docker build -f $APP_DIR/Dockerfile.pruned"
docker buildx build --platform linux/amd64 \
  -f "$APP_DIR/Dockerfile.pruned" \
  -t "$IMAGE" \
  --push \
  "$OUT_DIR"

echo "Built and pushed $IMAGE"
