# Agent Runtime (`apps/agent-runtime`)

Minimal **three-process** dispatcher built for Phase 1 cluster wiring and latency validation:

| Role | Binary / entry | Responsibility |
|------|----------------|----------------|
| **`super`** | **`src/super.ts`** → **`dist/super.js`** | Public HTTP: **`POST /jobs`**, **`GET /jobs/:id`**. Proxies to **`system`**. |
| **`system`** | **`src/system.ts`** | JetStream publish + consolidated job status (**`internal/jobs`** APIs). |
| **`worker`** | **`src/worker.ts`** | Consumer for task stream; optional **Redis-backed memory workflows** via **`@repo/lib`**; **`wm_step_dispatch`** jobs (**JetStream**) run WM sequential steps (**`workflow-completions`** + Redis **XACK**). |
| **`wm-dispatch-bridge`** | **`src/wm-dispatch-bridge.ts`** | Reads **`askable:wm:dispatch:v1`** (consumer group **`askable-wm-dispatch-agent-runtime`**) and enqueues **`RuntimeJob`** payloads for workers. |

NATS JetStream is the backbone: tasks and status streams are configurable via env (see **`src/config.ts`**).

---

## What this buys you

1. **Durable-ish job handoff**: super accepts a job envelope, workers compete fairly, status evolves **`queued`** → **`processing`** → **`done`** / **`failed`**.
2. **Latency instrumentation**: **`queueLatencyMs`**, **`processingLatencyMs`**, **`totalLatencyMs`** on terminal records (**`GET /jobs/:id`**).
3. **Optional Gentic Mem sidecar**: when **`AGENT_MEM_REDIS_URL`** is set on the worker, each task payload may be interpreted as a **`MemWorkflowEvent`** (`mem.node.added`, link events, sweep telemetry, …) and **`MemService.processWorkflowEvent`** runs against the **same Redis dataset** your **`apps/agent-mem`** instance uses — enabling **conversation distillation**, preference extraction, link projections, and reinforce/suppress propagation without blocking the synchronous mem API.
4. **Workflow Manager step execution**: run **`npm run start:wm-dispatch-bridge`** (or **`dev:wm-dispatch-bridge`**) beside NATS + Redis. Set **`AGENT_RUNTIME_WM_REDIS_URL`** or **`WORKFLOW_MANAGER_REDIS_URL`**. Set **`AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL`** or **`WORKFLOW_MANAGER_BASE_URL`** on the bridge (and on the worker for mem **`wmStepCompletion`**); bearer from **`AGENT_RUNTIME_WORKFLOW_MANAGER_BEARER`** or **`WORKFLOW_MANAGER_API_TOKEN`**. The bridge enqueues **`wm_step_dispatch`** jobs with embedded **`redisUrl`** / WM base URL. It forwards **`sequential`** and **`human_approval`**; **`parallelMap`** is **XACK**d without a worker. For **`human_approval`**, the worker calls Askable **`POST /api/wm/hitl/send-from-dispatch`** (**`ASKABLE_BASE_URL`** / **`AGENT_RUNTIME_ASKABLE_BASE_URL`**, **`ASKABLE_WM_HITL_INTERNAL_TOKEN`**) and **XACK**s Redis without posting **`STEP_COMPLETED`**. Sequential steps use **`wm-step-handler`** → **`runWmStepAgent`**, **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`**, then **`POST /api/v1/workflow-completions`** (**`STEP_COMPLETED`**, **`wm-dispatch-seq:`** dedupe). Set **`GENTIC_REGISTRY_DEFS_ROOT`** if packaged agent/skill/model YAML is not found from the monorepo layout.

If **`AGENT_MEM_REDIS_URL`** is **unset**, workers keep backward-compatible behavior: simulated processing delay (**`WORKER_DEFAULT_PROCESSING_MS`** + jitter) whenever the payload is **not** handled as memory work or a WM step job.

---

## Project layout

```text
apps/agent-runtime/
  src/
    super.ts           # POST /jobs, GET /jobs/:id (HTTP client to system)
    system.ts          # JetStream orchestration + /internal/jobs/*
    worker.ts          # Consumer loop, optional MemService invocation
    nats.ts            # Connect, codecs
    http.ts            # Small HTTP helpers (system only)
    config.ts          # Env → ports, NATS streams, jitter, REDIS toggle
    types.ts           # JobRecord / RuntimeJob shapes
    mem-processors.ts  # Bridges payload → MemService.processWorkflowEvent
    mem-runtime.ts     # Singleton Redis + StubMemSpaceResolver wiring
    wm-agent-runner.ts       # Hydrate catalog agent + workflow LLM for WM steps
    workflow-llm-provider.ts # HTTP client for Askable /api/agent-mem/workflow-llm
    wm-step-handler.ts       # WM sequential step: agent run → completions → Redis XACK
    wm-dispatch-bridge.ts  # Redis WM dispatch → JetStream RuntimeJob
    wm-dispatch-constants.ts
    wm-nats-publish-job.ts
    wm-step-dispatch-types.ts
    wm-step-completion.ts  # Optional POST workflow-completions after mem jobs (**W14**)
  k8s/autopilot/       # Namespaces, super/system/worker Deployments, config, netpol
  Dockerfile           # Typical monorepo build context
  Dockerfile.pruned    # Turbo-pruned installs — build context is **`out/`** only (see **`scripts/docker-build-pruned.sh`**)
  tsup.config.ts       # Bundle `super`, `system`, `worker`, `wm-dispatch-bridge`
```

Schemas for accepted workflow payloads:**`packages/lib/src/gentic/mem/workflow-events.ts`** (**`parseMemWorkflowEvent`**, **`memAddedWorkflowEventSchema`**, …). **`nodeId`** must be a **UUID string** matching the node persisted by agent-mem and **`tenantId`** must equal the **`MemService` context tenant** injected from the inbound payload (**`tenantId`** field).

---

## Unit tests

```bash
cd apps/agent-runtime
npm install
npm run test
```

**Vitest** covers **`wm-step-completion`** (**W14**), **`wm-agent-runner`** (hydration + LLM), and **`wm-step-handler`** (completions + NAK on missing LLM).

---

## Environment variables

### Ports and service discovery

| Variable | Default | Purpose |
|----------|---------|---------|
| **`SUPER_PORT`** | **`8080`** | Super HTTP listener. |
| **`SYSTEM_PORT`** | **`8081`** | System HTTP listener. |
| **`WORKER_METRICS_PORT`** | **`9090`** | Worker **`GET /health`** on **`0.0.0.0`**. |
| **`SYSTEM_BASE_URL`** | **`http://agent-runtime-system.gentic-system.svc.cluster.local:8081`** | Super → system HTTP |
| **`NATS_URL`** | cluster-local NATS hostname | **`nats://…:4222`** |

### NATS topology

**Production:** NATS runs as a **single StatefulSet replica** (`k8s/autopilot/system.yaml`). Each pod runs independent JetStream; do **not** scale the NATS StatefulSet above 1 without NATS cluster routes and JetStream replication.

| Variable | Default |
|----------|---------|
| **`NATS_TASK_STREAM`** | **`AGENT_RUNTIME_TASKS`** |
| **`NATS_TASK_SUBJECT`** | **`agent_runtime.jobs.submit`** |
| **`NATS_STATUS_STREAM`** | **`AGENT_RUNTIME_STATUS`** |
| **`NATS_STATUS_SUBJECT_PREFIX`** | **`agent_runtime.jobs.status`** |
| **`NATS_WORKER_CONSUMER_DURABLE`** | **`agent-runtime-worker`** |

### Latency shim (legacy / non-mem path)

| Variable | Default |
|----------|---------|
| **`WORKER_DEFAULT_PROCESSING_MS`** | **`120`** |
| **`WORKER_PROCESSING_JITTER_MS`** | **`30`** |

Used when **`AGENT_MEM_REDIS_URL`** is missing **or** the payload does not yield **`handled: true`** from **`processAgentMemWorkflowEvent`** (still marks job **`done`** after delay).

### Memory integration (workers only)

| Variable | Purpose |
|----------|---------|
| **`AGENT_MEM_REDIS_URL`** | When present (non-empty trimmed string), **`worker.ts`** instantiates **`getRuntimeMemService(url)`** and runs **`MemService.processWorkflowEvent`** against **`createRedisMemRepository`**. Uses **`StubMemSpaceResolver`** and **`PermissiveMemPolicyGuard`** — same shapes as **`apps/agent-mem`** in-process service; **Redis instance must align** with **`apps/agent-mem`**’s **`REDIS_URL`** so reads/writes observe the same graph. |
| **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`** | Optional. **`POST`** target (e.g. Askable **`/api/agent-mem/workflow-llm`**) for mem **`processor: 'llm'`** rows and WM step execution (**`purpose: wm_step`**). Without it, mem summaries fall back to **short extract**; WM steps with **`agentId`** **NAK** for retry until configured. |
| **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER`** | Bearer token for the LLM URL (typically same as **`AGENT_MEM_API_TOKEN`** on Askable). |
| **`AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS`** | HTTP timeout when calling the workflow LLM provider (default 30s). |

### Workflow Manager step completion (**W14**)

When **`AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL`** is set on the **worker**, a successfully handled mem job whose **`payload`** includes **`wmStepCompletion`** triggers **`POST /api/v1/workflow-completions`** (**`STEP_COMPLETED`**, **`actorType`**: **`executor`**). Use this when WM started an instance and the mem ingest step should complete after **`MemService.processWorkflowEvent`** succeeds.

| Field on **`payload.wmStepCompletion`** | Required | Purpose |
|------------------------------------------|----------|---------|
| **`tenantId`** | yes | WM tenant. |
| **`instanceId`** | yes | WM instance id. |
| **`stepId`** | yes | Step to complete (e.g. **`ingest_event`**). |
| **`completionDedupeKey`** | no | Defaults to **`agent-runtime:<instanceId>:<stepId>`**; align with **`wm-dispatch-seq:`** if a dispatch executor may also complete the same step. |
| **`correlationId`** | no | Sets **`X-Correlation-Id`** on **`POST /workflow-completions`**; if omitted, top-level **`payload.correlationId`** is used when present (**W14**). |

Set **`AGENT_RUNTIME_WORKFLOW_MANAGER_BEARER`** when **`WORKFLOW_MANAGER_API_TOKEN`** is configured on WM.

| Variable | Purpose |
|----------|---------|
| **`AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL`** | WM origin (**no trailing slash** required; stripped). When unset, **`wmStepCompletion`** is ignored. Also accepts **`WORKFLOW_MANAGER_BASE_URL`** (see **`config.ts`**). **`wm-dispatch-bridge`** embeds the resolved base URL on **`wm_step_dispatch`** jobs. |
| **`AGENT_RUNTIME_WORKFLOW_MANAGER_BEARER`** | Optional **`Authorization: Bearer`** for **`POST /api/v1/workflow-completions`**. |

Operational tip: **`GET /jobs/:id`** can show **`status: done`** even when **`handled`** was **`false`** (e.g. invalid Zod-safe payload → parse returns **`null`**). Cross-check distilled spaces with keyed queries on agent-mem when debugging.

---

## Local development

### Prerequisites

- **Node.js 20+**
- NATS server with JetStream (**`nats-server -js`**) listening on **`4222`** (or export **`NATS_URL`**).

**Env files:** Unlike Next.js, plain Node does not read **`.env.development`**. The **`dev:*`** scripts use **`dotenv-cli`** with **`-c development`**, which only cascades when **`-e`** points at a **`.env` file path** (not a directory). Order: **`../../.env`** (repo root), **`../askable/.env`**, **`.env`** in **`apps/agent-runtime`** — each anchor loads **`.env`**, **`.env.development`**, **`.env.local`**, **`.env.development.local`** next to that anchor. You do **not** need a committed **`../../.env`** file; a missing anchor file is skipped and **`.env.development`** beside it still loads. Later anchors override earlier keys.

### Three terminals

**Super** proxies HTTP to **system**; set **`SYSTEM_BASE_URL`** so it targets your local system process (defaults in **`config.ts`** point at in-cluster DNS and will fail on a laptop).

```bash
cd apps/agent-runtime
npm install

# Terminal A — system (JetStream)
NATS_URL=nats://localhost:4222 npm run dev:system

# Terminal B — super (POST /jobs, GET /jobs/:id on port 8080 by default)
export SYSTEM_BASE_URL='http://127.0.0.1:8081'
NATS_URL=nats://localhost:4222 npm run dev:super

# Terminal C — worker; Redis must match apps/agent-mem REDIS_URL to process mem events
export AGENT_MEM_REDIS_URL='redis://127.0.0.1:6380'
NATS_URL=nats://localhost:4222 npm run dev:worker
```

Point **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`** (Askable / agent-mem) at **`http://127.0.0.1:8080`** (or your **`SUPER_PORT`**) so **`POST /jobs`** reaches super.

Production-style run after build:

```bash
npm run build
NODE_ENV=production NATS_URL=... npm run start:system
NODE_ENV=production NATS_URL=... npm run start:super
AGENT_MEM_REDIS_URL=... NATS_URL=... npm run start:worker
```

---

## Integration with **`apps/agent-mem`**

1. **`agent-mem`** sends **`POST { "payload": { …MemWorkflowEvent } }`** to **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL/jobs`** (see **`apps/agent-mem/src/lib/workflow-runtime-client.ts`**).
2. **Super** forwards to **`system`**, worker receives **`task.payload`** as the envelope.
3. **Worker** calls **`parseMemWorkflowEvent`** indirectly via **`MemService.processWorkflowEvent`** (see **`packages/lib/src/gentic/mem/mem-service.ts`**): successful **`mem.node.added`** for **`conversation:summary`** materializes **`mem-graph.schema`** distillations and derivations (facts, preferences, insights, rollup, derived **`summary`**, collective). Optional LLM triggers require **`workflowLlmProvider`** on **`MemService`** (see **agent-mem** **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`**).

**Misconfiguration checklist**

- **`AGENT_MEM_REDIS_URL`** on workers ≠ **`REDIS_URL`** used by **`agent-mem`** → distillations invisible to API queries.
- Payload placeholder **`nodeId`** (not UUID) → parse fails **`handled: false`**.
- Workflow Manager **`accepted`** stops runtime path — WM must drain or **`agent-mem`** never hits runtime.

---

## HTTP contract (super)

### Submit

```http
POST /jobs
Content-Type: application/json

{ "payload": { /* arbitrary JSON; mem workflows use MemWorkflowEvent shape */ } }
```

**`202`** body:

```json
{
  "accepted": true,
  "jobId": "<uuid>",
  "submittedAt": 1715200000000,
  "statusUrl": "/jobs/<uuid>"
}
```

### Poll

```http
GET /jobs/<jobId>
```

Returns latest **`JobRecord`** published on the status subject (shape in **`src/types.ts`**): **`status`**, **`queueLatencyMs`**, **`processingLatencyMs`**, **`totalLatencyMs`**, optional **`error`**.

---

## Deploy to GKE Autopilot

Manifests live under **`k8s/autopilot`**.

### Build and push image

From repo root or app directory per your CI (multi-arch example):

```bash
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t us-central1-docker.pkg.dev/<project>/<repo>/agent-runtime:<tag> \
  -f apps/agent-runtime/Dockerfile \
  --push .
```

**Pruned build** (`Dockerfile.pruned`): Docker context is only **`out/`** from **`turbo prune`**, not the monorepo root — do not `COPY packages/...` from context root. From **`apps/agent-runtime`**:

```bash
./scripts/docker-build-pruned.sh \
  us-central1-docker.pkg.dev/<project>/<repo>/agent-runtime:<tag>
```

Ensure worker pods receive **`AGENT_MEM_REDIS_URL`** (Secret/ConfigMap) **and** roll out after secret edits (**`kubectl rollout restart`**).

### Shell aliases (zsh)

Source **`scripts/kube-aliases.zsh`** for **`agent-runtime-kube-*`** and **`gentic-sync-secrets`** helpers (logs, restart, rollout, WM grep, VPC probes):

```bash
source apps/agent-runtime/scripts/kube-aliases.zsh

agent-runtime-kube-status
gentic-sync-secrets
agent-runtime-kube-restart-all
agent-runtime-kube-rollout-all
agent-runtime-kube-logs-super
agent-runtime-kube-logs-workers-f
agent-runtime-kube-logs-wm-f
```

Add the same **`source`** line to **`~/.zshrc`** to keep aliases in every terminal.

### Install KEDA (one-time)

Autoscaling uses **KEDA `ScaledObject`s** on queue depth (NATS JetStream lag + Redis dispatch PEL), not CPU-only HPAs.

```bash
helm repo add kedacore https://kedacore.github.io/charts
helm repo update
helm install keda kedacore/keda --namespace keda --create-namespace

kubectl get pods -n keda
```

### Apply and restart

Remove legacy CPU HPAs if they still exist (KEDA owns the same Deployments):

```bash
kubectl delete hpa agent-runtime-super -n gentic-super --ignore-not-found
kubectl delete hpa agent-runtime-system -n gentic-system --ignore-not-found
kubectl delete hpa agent-runtime-worker -n gentic-workers --ignore-not-found

kubectl apply -k apps/agent-runtime/k8s/autopilot

# NATS must expose monitoring :8222 for the worker NATS scaler
kubectl rollout restart statefulset/agent-runtime-nats -n gentic-system
kubectl rollout restart deploy/agent-runtime-super -n gentic-super
kubectl rollout restart deploy/agent-runtime-system -n gentic-system
kubectl rollout restart deploy/agent-runtime-worker -n gentic-workers
kubectl rollout restart deploy/agent-runtime-wm-dispatch-bridge -n gentic-workers
```

Verify KEDA picked up targets:

```bash
kubectl get scaledobject -A
kubectl describe scaledobject agent-runtime-worker -n gentic-workers
```

KEDA creates companion HPAs named **`keda-hpa-*`** — that is expected (not the old manual CPU HPAs). Worker NATS trigger requires **`account: "$G"`** for default JetStream accounts.

**Redis auth for KEDA:** redis-streams scalers use **`gentic-redis-auth`** → **`REDIS_PASSWORD`** in **`gentic-secrets`** (`gentic-workers` + `gentic-system`). If Redis has no password, add an empty **`REDIS_PASSWORD`** key or remove **`authenticationRef`** from **`keda-scaledobjects.yaml`**.

**Scaling signals** (`keda-scaledobjects.yaml`):

| Deployment | Triggers | Min–max |
|------------|----------|---------|
| **worker** | NATS `AGENT_RUNTIME_TASKS` / `agent-runtime-worker` lag (`lagThreshold: 1`; scale-up +10/60s) | 1–10 |
| **wm-dispatch-bridge** | Redis consumer-group **lag** (not PEL; Redis 7+) | 1–3 |
| **system** | CPU only | 1–3 |
| **super** | CPU only | 1–2 |

Tune thresholds after observing backlog: **`npm run dev:queues:status`** (from **`apps/agent-runtime`** with prod Redis/NATS env) or worker **`queueLatencyMs`** in logs.

**`wm-dispatch-bridge.yaml`** runs **`node dist/wm-dispatch-bridge.js`** in **`gentic-workers`** (same image/secrets as workers, **not** on **super** — super has no Redis egress in **`network-policies.yaml`**). Ensure **`gentic-secrets`** includes **`WORKFLOW_MANAGER_REDIS_URL`** (or **`AGENT_RUNTIME_WM_REDIS_URL`**) and **`WORKFLOW_MANAGER_BASE_URL`** / **`WORKFLOW_MANAGER_API_TOKEN`**. Multiple bridge replicas share consumer group **`askable-wm-dispatch-agent-runtime`** (KEDA scales on Redis **lag**, not PEL).

**PEL vs lag:** **`npm run dev:queues:status`** prints both. **PEL** = read-but-not-acked (stays high while work is on NATS/workers). **Lag** = unread in Redis. Using PEL for KEDA keeps workers/bridges scaled after crawls finish when **`lag=0`** but **`PEL>0`** — use **lag** for bridge and **NATS only** for workers.

**`data-bridge.yaml`** and related resources map stable in-cluster DNS to internal infra (Redis, etc.); tune for your VPC.

---

## Operational notes

- **`imagePullPolicy: Always`** avoids stale `:latest`.
- **`system`** and **`worker`** retry transient NATS/DNS failures on startup (**`worker` loop logs and sleeps on catastrophic errors).
- Prefer logging **multiple worker replicas** with label selectors (**`kubectl logs`** **`--prefix`**) — default single-pod tails miss concurrent consumers.
- Pruned Dockerfile path exists for **`turbo prune`** workspaces; verify **`dist/*.js`** layout matches **`start:*`** scripts in the image layer you ship.

---

## Troubleshooting commands

```bash
kubectl get pods -A | grep gentic
kubectl get scaledobject -A

kubectl logs -n gentic-super deploy/agent-runtime-super --tail=120
kubectl logs -n gentic-system deploy/agent-runtime-system --tail=120
kubectl logs -n gentic-workers deploy/agent-runtime-wm-dispatch-bridge --tail=120
kubectl logs -n gentic-workers -l app=agent-runtime-worker --tail=200 --prefix=true

kubectl describe deploy/agent-runtime-worker -n gentic-workers
```

Common issues:

- **`no match for platform in manifest`**: push **`linux/amd64`** for Autopilot nodes.
- **`EAI_AGAIN`** to **`.svc.cluster.local`**: DNS / netpol egress; redeploy retry-capable images.
- **`Packaged registry defs not found for "agents"`** on worker startup: the image is missing **`packages/lib/src/gentic/registry/**/defs`** or **`GENTIC_REGISTRY_DEFS_ROOT`**. Rebuild with **`Dockerfile`** or **`./scripts/docker-build-pruned.sh`** (copies registry YAML into the prune context). Verify: `kubectl exec -n gentic-workers deploy/agent-runtime-worker -- ls /repo/packages/lib/src/gentic/registry/agents/defs`.
- **`wm-dispatch-bridge` CrashLoopBackOff** — check **`kubectl logs -n gentic-workers deploy/agent-runtime-wm-dispatch-bridge --previous`**. Common causes: same missing registry YAML on an old image (**worker** and **bridge** share the **`agent-runtime`** image), or **`[wm-dispatch-bridge] Missing Redis URL`** → add **`WORKFLOW_MANAGER_REDIS_URL`** (or **`AGENT_RUNTIME_WM_REDIS_URL`**) to **`gentic-secrets`** in **`gentic-workers`** (same Redis URL Workflow Manager uses).
- **`workflow-llm network error` / `UND_ERR_CONNECT_TIMEOUT` to `askable.gentic.in`** — **`gentic-workers`** NetworkPolicy allows HTTP(S) only to **`10.128.0.0/20`**. Point **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`**, **`WORKFLOW_MANAGER_BASE_URL`**, and **`AGENT_RUNTIME_ASKABLE_BASE_URL`** at **internal** ILB/VPC URLs in **`gentic-secrets`** (see **`k8s/autopilot/configmap.yaml`** comments), then **`kubectl rollout restart deploy/agent-runtime-worker -n gentic-workers`**.
- **Jobs **`done`** but no distilled nodes**: **`AGENT_MEM_REDIS_URL`**, payload validation, or WM absorbing events — see **`apps/agent-mem/README.md`** workflow section.
- **Worker stays at 1 replica despite queue backlog** — check **`kubectl get scaledobject -n gentic-workers`** (KEDA installed? **`READY=True`**?). Old CPU HPAs conflict with ScaledObjects — delete them. NATS scaler needs monitoring **:8222** on **`agent-runtime-nats`** and netpol **`allow-keda-nats-monitoring`**. Redis scaler needs **`redis-internal.gentic-workers:6379`** reachable from the **`keda`** namespace.
- **Workers/bridges stay scaled up after crawl completes** — check **`dev:queues:status`**: if **`NATS pending=0`** and **`bridge lag=0`** but **`PEL>0`**, KEDA was likely using **`pendingEntriesCount`** (fixed in **`keda-scaledobjects.yaml`**: workers = NATS only, bridge = **`lagCount`**). Stale PEL from dead consumers may need **`XAUTOCLAIM`** / bridge restart.

---

## End-to-end latency probe (generic)

Port-forward **`super`** and submit a benign payload:

```bash
kubectl -n gentic-super port-forward svc/agent-runtime-super 8080:8080

resp=$(curl -s -X POST http://localhost:8080/jobs \
  -H "Content-Type: application/json" \
  -d '{"payload":{"task":"latency-test"}}')
job_id=$(echo "$resp" | jq -r '.jobId')

while true; do
  out=$(curl -s "http://localhost:8080/jobs/$job_id")
  st=$(echo "$out" | jq -r '.status // empty')
  echo "$out" | jq
  [ "$st" = "done" ] || [ "$st" = "failed" ] && break
  sleep 0.5
done
```

Interpret **`queueLatencyMs`** as super→worker dispatch proxy, **`processingLatencyMs`** as worker time (includes mem work or synthetic sleep).
