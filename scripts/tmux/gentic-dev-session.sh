#!/usr/bin/env bash
# Creates (or attaches to) tmux session "gentic-dev" with one window per app and
# a 2x2 layout for agent-runtime. Commands are typed in each pane; press Enter to
# run unless GENTIC_TMUX_AUTOSTART=1.
set -euo pipefail

SESSION_NAME="${GENTIC_TMUX_SESSION:-gentic-dev}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

send_cmd() {
  local target="$1"
  local cmd="$2"
  tmux send-keys -t "${SESSION_NAME}:${target}" "${cmd}"
  if [[ "${GENTIC_TMUX_AUTOSTART:-}" == "1" ]]; then
    tmux send-keys -t "${SESSION_NAME}:${target}" C-m
  fi
}

if tmux has-session -t "${SESSION_NAME}" 2>/dev/null; then
  echo "Attaching to existing session ${SESSION_NAME}"
  exec tmux attach -t "${SESSION_NAME}"
fi

# --- Window 1: monorepo root (turbo or ad-hoc) ---
tmux new-session -d -s "${SESSION_NAME}" -n root -c "${REPO_ROOT}"
send_cmd root "cd \"${REPO_ROOT}\" && npm run dev"

# --- Per-app windows (Next ports chosen to avoid clashing with askable :3000 / :3001) ---

tmux new-window -t "${SESSION_NAME}" -n askable -c "${REPO_ROOT}/apps/askable"
send_cmd askable "cd \"${REPO_ROOT}/apps/askable\" && npm run dev"

tmux new-window -t "${SESSION_NAME}" -n wf-mgr -c "${REPO_ROOT}/apps/workflow-manager"
send_cmd wf-mgr "cd \"${REPO_ROOT}/apps/workflow-manager\" && npm run dev"

# agent-runtime: 2x2 — super | system / worker | wm-bridge
tmux new-session -d -s "${SESSION_NAME}" -n agent-rt -c "${REPO_ROOT}/apps/agent-runtime"
KNOWLEDGE_SOURCE_DEV_URL="${AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL:-http://localhost:3050}"
send_cmd agent-rt "cd \"${REPO_ROOT}/apps/agent-runtime\" && AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:super"
tmux split-window -t "${SESSION_NAME}:agent-rt" -h -c "${REPO_ROOT}/apps/agent-runtime"
send_cmd agent-rt.1 "cd \"${REPO_ROOT}/apps/agent-runtime\" && AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:system"
tmux select-pane -t "${SESSION_NAME}:agent-rt.0"
tmux split-window -t "${SESSION_NAME}:agent-rt" -v -c "${REPO_ROOT}/apps/agent-runtime"
send_cmd agent-rt.2 "cd \"${REPO_ROOT}/apps/agent-runtime\" && AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:worker"
tmux select-pane -t "${SESSION_NAME}:agent-rt.1"
tmux split-window -t "${SESSION_NAME}:agent-rt" -v -c "${REPO_ROOT}/apps/agent-runtime"
send_cmd agent-rt.3 "cd \"${REPO_ROOT}/apps/agent-runtime\" && AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=\"${KNOWLEDGE_SOURCE_DEV_URL}\" npm run dev:wm-dispatch-bridge"
tmux select-layout -t "${SESSION_NAME}:agent-rt" tiled
tmux select-pane -t "${SESSION_NAME}:agent-rt.0"

tmux new-window -t "${SESSION_NAME}" -n agent-mem -c "${REPO_ROOT}/apps/agent-mem"
send_cmd agent-mem "cd \"${REPO_ROOT}/apps/agent-mem\" && npm run dev"

tmux new-window -t "${SESSION_NAME}" -n dashboard -c "${REPO_ROOT}/apps/dashboard"
send_cmd dashboard "cd \"${REPO_ROOT}/apps/dashboard\" && npx next dev -p 3030"

tmux new-window -t "${SESSION_NAME}" -n know-svc -c "${REPO_ROOT}/apps/knowledge-service"
send_cmd know-svc "cd \"${REPO_ROOT}/apps/knowledge-service\" && npx next dev -p 3040"

tmux new-window -t "${SESSION_NAME}" -n know-src -c "${REPO_ROOT}/apps/knowledge-source"
send_cmd know-src.0 "cd \"${REPO_ROOT}/apps/knowledge-source\" && npx next dev -p 3050"
tmux split-window -t "${SESSION_NAME}:know-src" -v -c "${REPO_ROOT}/apps/knowledge-source"
send_cmd know-src.1 "cd \"${REPO_ROOT}/apps/knowledge-source\" && npm run dev:trigger"

tmux new-window -t "${SESSION_NAME}" -n onboard -c "${REPO_ROOT}/apps/onboarding-agent"
send_cmd onboard "cd \"${REPO_ROOT}/apps/onboarding-agent\" && npx next dev -p 3060"

tmux new-window -t "${SESSION_NAME}" -n voice-ag -c "${REPO_ROOT}/apps/onboard-voice-agent"
send_cmd voice-ag "cd \"${REPO_ROOT}/apps/onboard-voice-agent\" && npx next dev -p 3070"

tmux new-window -t "${SESSION_NAME}" -n scratch -c "${REPO_ROOT}"
tmux send-keys -t "${SESSION_NAME}:scratch" "cd \"${REPO_ROOT}\""

tmux select-window -t "${SESSION_NAME}:root"
exec tmux attach -t "${SESSION_NAME}"
