#!/usr/bin/env bash
# Deprecated wrapper — use ./scripts/deploy/cloud-run.sh askable
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
if [[ "${WS:-0}" == "1" ]]; then
  exec "$ROOT/scripts/deploy/cloud-run.sh" askable-ws
fi
exec "$ROOT/scripts/deploy/cloud-run.sh" askable
