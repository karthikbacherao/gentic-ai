#!/usr/bin/env bash
# Creates (or attaches to) tmux session "gentic-dev" with one window per dev surface.
# Commands are typed in each pane; press Enter to run unless GENTIC_TMUX_AUTOSTART=1.
set -euo pipefail

SESSION_NAME="${GENTIC_TMUX_SESSION:-gentic-dev}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
GCP_PROJECT="${GENTIC_GCP_PROJECT:-gentic-451209}"
GCP_ZONE="${GENTIC_GCP_ZONE:-us-central1-a}"
KNOWLEDGE_SOURCE_DEV_URL="${AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL:-http://localhost:3050}"
AGENT_RUNTIME_DIR="${REPO_ROOT}/apps/agent-runtime"
SSH_TUNNEL_OPTS="-o ServerAliveInterval=30 -o ServerAliveCountMax=3"

send_cmd() {
  local target="$1"
  local cmd="$2"
  tmux send-keys -t "${SESSION_NAME}:${target}" "${cmd}"
  if [[ "${GENTIC_TMUX_AUTOSTART:-}" == "1" ]]; then
    tmux send-keys -t "${SESSION_NAME}:${target}" C-m
  fi
}

split_panes_horizontal() {
  local window="$1"
  local count="$2"
  local dir="$3"
  local i

  for ((i = 1; i < count; i++)); do
    tmux split-window -t "${SESSION_NAME}:${window}" -h -c "${dir}"
    tmux select-layout -t "${SESSION_NAME}:${window}" even-horizontal
  done
}

split_panes_vertical() {
  local window="$1"
  local count="$2"
  local dir="$3"
  local i

  for ((i = 1; i < count; i++)); do
    tmux split-window -t "${SESSION_NAME}:${window}" -v -c "${dir}"
    tmux select-layout -t "${SESSION_NAME}:${window}" even-vertical
  done
}

if tmux has-session -t "${SESSION_NAME}" 2>/dev/null; then
  echo "Attaching to existing session ${SESSION_NAME}"
  exec tmux attach -t "${SESSION_NAME}"
fi

# --- Window 1: monorepo root (two panes, no prepared commands) ---
tmux new-session -d -s "${SESSION_NAME}" -n root -c "${REPO_ROOT}"
tmux split-window -t "${SESSION_NAME}:root" -h -c "${REPO_ROOT}"

# --- Window 2: askable (Next + ws-server) ---
tmux new-window -t "${SESSION_NAME}" -n askable -c "${REPO_ROOT}/apps/askable"
split_panes_vertical askable 2 "${REPO_ROOT}/apps/askable"
send_cmd askable.0 "cd \"${REPO_ROOT}/apps/askable\" && npm run dev:next"
send_cmd askable.1 "cd \"${REPO_ROOT}/apps/askable\" && npm run dev:ws"

# --- Window 3: agent-runtime (nats, bridge, super, system, two workers) ---
tmux new-window -t "${SESSION_NAME}" -n agent-rt -c "${AGENT_RUNTIME_DIR}"
split_panes_horizontal agent-rt 6 "${AGENT_RUNTIME_DIR}"

send_cmd agent-rt.0 "nats-server -js"
send_cmd agent-rt.1 "cd \"${AGENT_RUNTIME_DIR}\" && AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:wm-dispatch-bridge"
send_cmd agent-rt.2 "cd \"${AGENT_RUNTIME_DIR}\" && export SYSTEM_BASE_URL='http://127.0.0.1:8081' && NATS_URL=nats://localhost:4222 npm run dev:super"
send_cmd agent-rt.3 "cd \"${AGENT_RUNTIME_DIR}\" && NATS_URL=nats://localhost:4222 npm run dev:system"
send_cmd agent-rt.4 "cd \"${AGENT_RUNTIME_DIR}\" && export AGENT_MEM_REDIS_URL='redis://127.0.0.1:6380' && export WORKER_ID='worker-1' && NATS_URL=nats://localhost:4222 AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:worker"
send_cmd agent-rt.5 "cd \"${AGENT_RUNTIME_DIR}\" && export AGENT_MEM_REDIS_URL='redis://127.0.0.1:6380' && export WORKER_ID='worker-2' && NATS_URL=nats://localhost:4222 AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:worker"

# --- Window 4: knowledge-source (Next + Trigger.dev) ---
tmux new-window -t "${SESSION_NAME}" -n know-src -c "${REPO_ROOT}/apps/knowledge-source"
split_panes_vertical know-src 2 "${REPO_ROOT}/apps/knowledge-source"
send_cmd know-src.0 "cd \"${REPO_ROOT}/apps/knowledge-source\" && npm run dev:server"
send_cmd know-src.1 "cd \"${REPO_ROOT}/apps/knowledge-source\" && npm run dev:trigger"

# --- Window 5: workflow-manager (Next + dispatch executor) ---
tmux new-window -t "${SESSION_NAME}" -n wf-mgr -c "${REPO_ROOT}/apps/workflow-manager"
split_panes_vertical wf-mgr 2 "${REPO_ROOT}/apps/workflow-manager"
send_cmd wf-mgr.0 "cd \"${REPO_ROOT}/apps/workflow-manager\" && npm run dev"
send_cmd wf-mgr.1 "cd \"${REPO_ROOT}/apps/workflow-manager\" && npm run wm:dispatch-executor"

# --- Window 6: agent-mem (three panes; pane 0 is the app) ---
tmux new-window -t "${SESSION_NAME}" -n agent-mem -c "${REPO_ROOT}/apps/agent-mem"
split_panes_horizontal agent-mem 3 "${REPO_ROOT}/apps/agent-mem"
send_cmd agent-mem.0 "cd \"${REPO_ROOT}/apps/agent-mem\" && npm run dev"

# --- Window 7: dev tunnels (Redis + Firecrawl) ---
tmux new-window -t "${SESSION_NAME}" -n dev-tunnel -c "${REPO_ROOT}"
split_panes_vertical dev-tunnel 2 "${REPO_ROOT}"
send_cmd dev-tunnel.0 "gcloud compute ssh askable-redis-stack --project=${GCP_PROJECT} --zone=${GCP_ZONE} -- -N -L 6380:127.0.0.1:6380 ${SSH_TUNNEL_OPTS}"
send_cmd dev-tunnel.1 "gcloud compute ssh firecrawl-server --project=${GCP_PROJECT} --zone=${GCP_ZONE} -- -N -L 3002:127.0.0.1:3002 ${SSH_TUNNEL_OPTS}"

# --- Window 8: integrations (query + tail latest runs) ---
tmux new-window -t "${SESSION_NAME}" -n integrations -c "${REPO_ROOT}"
send_cmd integrations "cd \"${REPO_ROOT}\" && set -a && [ -f .env ] && source .env; [ -f .env.development ] && source .env.development; set +a && while true; do clear; echo \"=== latest integration runs (\$(date)) ===\"; psql \"\$DATABASE_URL\" -c 'SELECT \"createdAt\", \"tenantId\", \"opId\", outcome, \"latencyMs\", \"correlationId\", \"vendorErrorCode\" FROM askable_integration_audit_events ORDER BY \"createdAt\" DESC LIMIT 10;'; sleep 5; done"

tmux select-window -t "${SESSION_NAME}:root"
exec tmux attach -t "${SESSION_NAME}"
