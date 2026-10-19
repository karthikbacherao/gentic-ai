# Agent-runtime GKE helpers — source from zsh:
#   source /path/to/apps/agent-runtime/scripts/kube-aliases.zsh
#
# Optional: add to ~/.zshrc:
#   source ~/work/gentic-app-base-2/apps/agent-runtime/scripts/kube-aliases.zsh

[[ -n "${ZSH_VERSION:-}" ]] || echo "kube-aliases.zsh: intended for zsh" >&2

_agent_runtime_k8s_autopilot() {
  local root="${AGENT_RUNTIME_ROOT:-}"
  if [[ -z "${root}" ]]; then
    local here="${${(%):-%x}:A:h}"
    root="${here}/.."
  fi
  echo "${root}/k8s/autopilot"
}

# --- Apply / status / secrets ---

alias agent-runtime-kube-apply='kubectl apply -k "$(_agent_runtime_k8s_autopilot)"'

alias agent-runtime-kube-status='kubectl get pods -n gentic-super; kubectl get pods -n gentic-system; kubectl get pods -n gentic-workers; echo "--- ScaledObjects ---"; kubectl get scaledobject -n gentic-super; kubectl get scaledobject -n gentic-system; kubectl get scaledobject -n gentic-workers; echo "--- KEDA-managed HPAs (expected; not legacy CPU HPAs) ---"; kubectl get hpa -n gentic-super 2>/dev/null | grep keda-hpa || true; kubectl get hpa -n gentic-system 2>/dev/null | grep keda-hpa || true; kubectl get hpa -n gentic-workers 2>/dev/null | grep keda-hpa || true'

alias agent-runtime-kube-pods='kubectl get pods -A | grep gentic'

gentic-sync-secrets() {
  local root="${AGENT_RUNTIME_ROOT:-${${(%):-%x}:A:h}/..}"
  "${root}/scripts/gentic-sync-secrets.sh" "$@"
}

# --- Rollout restart ---

alias agent-runtime-kube-restart-super='kubectl rollout restart deploy/agent-runtime-super -n gentic-super'
alias agent-runtime-kube-restart-system='kubectl rollout restart deploy/agent-runtime-system -n gentic-system'
alias agent-runtime-kube-restart-worker='kubectl rollout restart deploy/agent-runtime-worker -n gentic-workers'
alias agent-runtime-kube-restart-bridge='kubectl rollout restart deploy/agent-runtime-wm-dispatch-bridge -n gentic-workers'
alias agent-runtime-kube-restart-nats='kubectl rollout restart statefulset/agent-runtime-nats -n gentic-system'

alias agent-runtime-kube-restart-all='agent-runtime-kube-restart-super; agent-runtime-kube-restart-system; agent-runtime-kube-restart-nats; agent-runtime-kube-restart-worker; agent-runtime-kube-restart-bridge'

alias agent-runtime-kube-rollout-all='kubectl rollout status deploy/agent-runtime-super -n gentic-super; kubectl rollout status deploy/agent-runtime-system -n gentic-system; kubectl rollout status statefulset/agent-runtime-nats -n gentic-system; kubectl rollout status deploy/agent-runtime-worker -n gentic-workers; kubectl rollout status deploy/agent-runtime-wm-dispatch-bridge -n gentic-workers'

# --- Stop / start all workloads (pause KEDA + scale NATS) ---
# Drop stale aliases if this file was sourced when these were aliases.
unalias agent-runtime-kube-stop-all agent-runtime-kube-start-all \
  agent-runtime-gke-stop agent-runtime-gke-start 2>/dev/null || true

agent-runtime-kube-stop-all() {
  echo "Pausing KEDA ScaledObjects (scale deployments to 0)..."
  kubectl annotate scaledobject agent-runtime-super -n gentic-super \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite
  kubectl annotate scaledobject agent-runtime-system -n gentic-system \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite
  kubectl annotate scaledobject agent-runtime-worker -n gentic-workers \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite
  kubectl annotate scaledobject agent-runtime-wm-dispatch-bridge -n gentic-workers \
    autoscaling.keda.sh/paused=true autoscaling.keda.sh/paused-replicas=0 --overwrite
  echo "Scaling NATS to 0..."
  kubectl scale statefulset/agent-runtime-nats -n gentic-system --replicas=0
  echo "Stopped: super, system, worker, bridge (KEDA paused), NATS"
}

agent-runtime-kube-start-all() {
  echo "Starting NATS..."
  kubectl scale statefulset/agent-runtime-nats -n gentic-system --replicas=1
  kubectl rollout status statefulset/agent-runtime-nats -n gentic-system --timeout=180s
  echo "Resuming KEDA ScaledObjects (restores min replicas from spec)..."
  kubectl annotate scaledobject agent-runtime-super -n gentic-super \
    autoscaling.keda.sh/paused- autoscaling.keda.sh/paused-replicas- 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-system -n gentic-system \
    autoscaling.keda.sh/paused- autoscaling.keda.sh/paused-replicas- 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-worker -n gentic-workers \
    autoscaling.keda.sh/paused- autoscaling.keda.sh/paused-replicas- 2>/dev/null || true
  kubectl annotate scaledobject agent-runtime-wm-dispatch-bridge -n gentic-workers \
    autoscaling.keda.sh/paused- autoscaling.keda.sh/paused-replicas- 2>/dev/null || true
  agent-runtime-kube-rollout-all
}

# --- Internal LoadBalancers (super .16, Firecrawl .36, Askable Cloud Run .21) ---
# Does not touch NAT, supabase-ip, or the proxy-only subnet.

_agent_runtime_repo_root() {
  local here="${${(%):-%x}:A:h}"
  echo "${here}/../../.."
}

agent-runtime-ilb-delete() {
  "$(_agent_runtime_repo_root)/scripts/gke/delete-internal-load-balancers.sh"
}

agent-runtime-ilb-create() {
  "$(_agent_runtime_repo_root)/scripts/gke/create-internal-load-balancers.sh"
}

agent-runtime-keda-delete() {
  "$(_agent_runtime_repo_root)/scripts/gke/delete-keda.sh"
}

agent-runtime-keda-install() {
  "$(_agent_runtime_repo_root)/scripts/gke/install-keda.sh"
}

# --- GKE cluster stop / start (saves control-plane + node cost; ~5–10 min each way) ---
# Override: export GENTIC_GKE_CLUSTER=... GENTIC_GKE_REGION=... GENTIC_GCP_PROJECT=...

agent-runtime-gke-stop() {
  local cluster="${GENTIC_GKE_CLUSTER:-gentic-cluster}"
  local region="${GENTIC_GKE_REGION:-us-central1}"
  local project="${GENTIC_GCP_PROJECT:-gentic-451209}"
  gcloud container clusters stop "${cluster}" --region="${region}" --project="${project}"
}

agent-runtime-gke-start() {
  local cluster="${GENTIC_GKE_CLUSTER:-gentic-cluster}"
  local region="${GENTIC_GKE_REGION:-us-central1}"
  local project="${GENTIC_GCP_PROJECT:-gentic-451209}"
  gcloud container clusters start "${cluster}" --region="${region}" --project="${project}"
  echo "Waiting for API server..."
  kubectl cluster-info
  agent-runtime-kube-start-all
}

# --- Logs (snapshot) ---

alias agent-runtime-kube-logs-super='kubectl logs -n gentic-super deploy/agent-runtime-super --tail=120'
alias agent-runtime-kube-logs-system='kubectl logs -n gentic-system deploy/agent-runtime-system --tail=120'
alias agent-runtime-kube-logs-nats='kubectl logs -n gentic-system statefulset/agent-runtime-nats --tail=120'
alias agent-runtime-kube-logs-worker='kubectl logs -n gentic-workers deploy/agent-runtime-worker --tail=120'
alias agent-runtime-kube-logs-workers='kubectl logs -n gentic-workers -l app=agent-runtime-worker --tail=120 --prefix=true'
alias agent-runtime-kube-logs-bridge='kubectl logs -n gentic-workers deploy/agent-runtime-wm-dispatch-bridge --tail=120'
alias agent-runtime-kube-logs-wm-bridge='agent-runtime-kube-logs-bridge'

# --- Logs (follow) ---

alias agent-runtime-kube-logs-super-f='kubectl logs -n gentic-super deploy/agent-runtime-super -f'
alias agent-runtime-kube-logs-system-f='kubectl logs -n gentic-system deploy/agent-runtime-system -f'
alias agent-runtime-kube-logs-nats-f='kubectl logs -n gentic-system statefulset/agent-runtime-nats -f'
alias agent-runtime-kube-logs-worker-f='kubectl logs -n gentic-workers deploy/agent-runtime-worker -f'
alias agent-runtime-kube-logs-workers-f='kubectl logs -n gentic-workers -l app=agent-runtime-worker -f --prefix=true'
alias agent-runtime-kube-logs-bridge-f='kubectl logs -n gentic-workers deploy/agent-runtime-wm-dispatch-bridge -f'
alias agent-runtime-kube-logs-wm-bridge-f='agent-runtime-kube-logs-bridge-f'

# --- WM pipeline (grep) ---

agent-runtime-kube-logs-wm() {
  {
    kubectl logs -n gentic-workers deploy/agent-runtime-wm-dispatch-bridge --tail="${1:-80}" 2>/dev/null
    kubectl logs -n gentic-workers -l app=agent-runtime-worker --tail="${1:-80}" --prefix=true 2>/dev/null
  } | grep -E 'wm_step_dispatch|wm-dispatch-bridge|settle=|workflow-llm|workflow-completions|→ NATS' || true
}

# Follow bridge + all workers (two streams; Ctrl+C stops both)
agent-runtime-kube-logs-wm-f() {
  agent-runtime-kube-logs-bridge-f & local p=$!
  agent-runtime-kube-logs-workers-f
  kill "${p}" 2>/dev/null || true
}

# --- Describe / debug ---

alias agent-runtime-kube-describe-super='kubectl describe deploy/agent-runtime-super -n gentic-super'
alias agent-runtime-kube-describe-system='kubectl describe deploy/agent-runtime-system -n gentic-system'
alias agent-runtime-kube-describe-worker='kubectl describe deploy/agent-runtime-worker -n gentic-workers'
alias agent-runtime-kube-describe-bridge='kubectl describe deploy/agent-runtime-wm-dispatch-bridge -n gentic-workers'

alias agent-runtime-kube-exec-worker='kubectl exec -n gentic-workers deploy/agent-runtime-worker -it -- sh'

# --- Private VPC probes (from a worker pod) ---

agent-runtime-kube-probe-wm() {
  local ip="${1:-10.128.0.22}"
  kubectl exec -n gentic-workers deploy/agent-runtime-worker -- \
    wget -q -S -O- --timeout=5 "http://${ip}/api/health" 2>&1 | head -10
}

agent-runtime-kube-probe-askable-llm() {
  local ip="${1:-10.128.0.21}"
  local token="${AGENT_MEM_API_TOKEN:-}"
  if [[ -z "${token}" ]]; then
    echo "Set AGENT_MEM_API_TOKEN in your shell for POST probe" >&2
    return 1
  fi
  kubectl exec -n gentic-workers deploy/agent-runtime-worker -- \
    wget -q -S -O- --timeout=15 \
    --header="Content-Type: application/json" \
    --header="Authorization: Bearer ${token}" \
    --post-data='{"tenantId":"probe","purpose":"wm_step","systemPrompt":"ping","userPrompt":"ping"}' \
    "http://${ip}/api/agent-mem/workflow-llm" 2>&1 | head -15
}

agent-runtime-kube-printenv-worker() {
  kubectl exec -n gentic-workers deploy/agent-runtime-worker -- \
    printenv | grep -E 'AGENT_MEM_WORKFLOW_LLM|WORKFLOW_MANAGER|AGENT_RUNTIME|ASKABLE|NATS_' | sort
}
