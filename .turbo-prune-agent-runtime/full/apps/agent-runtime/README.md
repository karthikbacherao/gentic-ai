# Agent Runtime

Minimal 3-tier runtime for Askable/Gentic Phase 1 deployment and latency validation.

## What this app does

- `super` service: public entrypoint for job submission (`POST /jobs`) and status lookup (`GET /jobs/:id`)
- `system` service: internal API that publishes tasks and status to NATS JetStream
- `worker` service: consumes tasks from JetStream, simulates task processing, updates status and latency fields

This is intentionally lightweight and meant to validate:
- cluster/runtime wiring (super/system/worker pod classes),
- NATS JetStream messaging flow,
- end-to-end and queue/processing latency behavior.

## Job lifecycle and latency fields

1. `super` accepts job and forwards to `system`.
2. `system` publishes to JetStream task stream and writes initial status event.
3. `worker` consumes task, processes it, publishes status updates.
4. `super` reads status via `system`.

Status payload fields:
- `queueLatencyMs`: time from enqueue to worker start (best proxy for super->worker dispatch path)
- `processingLatencyMs`: worker processing time
- `totalLatencyMs`: submitted->done end-to-end latency

`processingLatencyMs` currently includes a small simulated delay in `worker.ts`:
- `WORKER_DEFAULT_PROCESSING_MS` (default `120`)
- plus random jitter `WORKER_PROCESSING_JITTER_MS` (default `30`)

## Project structure

```text
apps/agent-runtime/
  src/
    super.ts
    system.ts
    worker.ts
    nats.ts
    config.ts
    http.ts
    types.ts
  k8s/autopilot/
    namespaces.yaml
    priority.yaml
    configmap.yaml
    data-bridge.yaml
    network-policies.yaml
    system.yaml
    super.yaml
    worker.yaml
    kustomization.yaml
```

## Local development

### Prerequisites

- Node 20+
- NATS with JetStream enabled locally (example: `nats-server -js`)

### Run services

```bash
npm install
NATS_URL=nats://localhost:4222 npm run dev:system
NATS_URL=nats://localhost:4222 npm run dev:super
NATS_URL=nats://localhost:4222 npm run dev:worker
```

## Deploy to GKE Autopilot

Kubernetes manifests live under `k8s/autopilot`.

### 1) Build and push image (multi-arch)

```bash
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t us-central1-docker.pkg.dev/gentic-451209/gentic-repo/agent-runtime:latest \
  --push .
```

### 2) Sync secrets

`super`, `system`, and `worker` load environment values from `gentic-secrets`.
Ensure the secret exists in all three namespaces:
- `gentic-super`
- `gentic-system`
- `gentic-workers`

### 3) Configure data bridge

`k8s/autopilot/data-bridge.yaml` maps stable in-cluster service names to internal VM IPs:
- Redis: `redis-internal` -> `10.128.0.4`
- Supabase: `supabase-internal` -> `10.128.0.5`

### 4) Apply manifests

```bash
kubectl apply -k k8s/autopilot
```

### 5) Restart workloads after image/config updates

```bash
kubectl rollout restart deploy/agent-runtime-super -n gentic-super
kubectl rollout restart deploy/agent-runtime-system -n gentic-system
kubectl rollout restart deploy/agent-runtime-worker -n gentic-workers
```

### 6) Check rollout

```bash
kubectl get pods -A | grep gentic
kubectl rollout status deploy/agent-runtime-super -n gentic-super --timeout=180s
kubectl rollout status deploy/agent-runtime-system -n gentic-system --timeout=180s
kubectl rollout status deploy/agent-runtime-worker -n gentic-workers --timeout=180s
```

## End-to-end latency test

### Port-forward super API

```bash
kubectl -n gentic-super port-forward svc/agent-runtime-super 8080:8080
```

### Submit + poll (zsh-safe)

```bash
resp=$(curl -s -X POST http://localhost:8080/jobs -H "Content-Type: application/json" -d '{"payload":{"task":"latency-test"}}')
echo "$resp"
job_id=$(echo "$resp" | jq -r '.jobId')
echo "job_id=$job_id"

while true; do
  out=$(curl -s "http://localhost:8080/jobs/$job_id")
  job_status=$(echo "$out" | jq -r '.status // empty')
  echo "$out" | jq
  if [ "$job_status" = "done" ] || [ "$job_status" = "failed" ]; then
    break
  fi
  sleep 0.5
done
```

Interpretation:
- super->worker dispatch proxy: `queueLatencyMs`
- worker compute: `processingLatencyMs`
- end-to-end: `totalLatencyMs`

## Operational notes

- All runtime Deployments use `imagePullPolicy: Always` to avoid stale `:latest` cache issues.
- `worker` and `system` include startup retry logic for transient DNS/NATS errors.
- `priorityClassName: gentic-critical` is used for `super` and `system`.
- `revisionHistoryLimit: 2` with constrained rolling update strategy is configured for `system` and `worker`.

## Troubleshooting quick commands

```bash
kubectl get pods -A | grep gentic
kubectl get rs -n gentic-system -l app=agent-runtime-system
kubectl get rs -n gentic-workers -l app=agent-runtime-worker
kubectl logs -n gentic-system deploy/agent-runtime-system --tail=120
kubectl logs -n gentic-workers deploy/agent-runtime-worker --tail=120
kubectl describe pod -n gentic-workers <pod-name>
```

Common issues:
- `no match for platform in manifest`: image pushed without `linux/amd64`; rebuild with buildx multi-arch.
- `EAI_AGAIN ...svc.cluster.local`: transient DNS; verify DNS egress policy and ensure new image with retry logic is deployed.
- rollout stuck with multiple old ReplicaSets active: scale old RS to `0`, then restart deployment.
