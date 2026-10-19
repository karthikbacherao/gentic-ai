# GKE / networking park and restore

Project: **`gentic-451209`**. Region: **`us-central1`**. Cluster: Autopilot **`gentic-cluster`**.

This folder parks idle GKE and VPC load-balancing so Cloud Run can still reach **Redis** and **Postgres**. It does not stop those data VMs or Cloud Run apps.

Run all commands from the **repo root**.

```bash
export GENTIC_GCP_PROJECT=gentic-451209
export GENTIC_GKE_REGION=us-central1
gcloud container clusters get-credentials gentic-cluster \
  --region=us-central1 --project=gentic-451209
```

---

## What stayed up (do not delete)

| Resource | Why |
|---|---|
| `gentic-cluster` (Autopilot, `RUNNING`) | First Autopilot cluster management fee is offset by the $74.40/month GKE credit. There is no `gcloud container clusters stop`. |
| VM `askable-redis-stack` (`e2-medium`, `10.128.0.4`, no public IP) | Redis Stack |
| VM `supabase-prod` (`e2-medium`, `10.128.0.5` + `supabase-ip` `34.71.133.18`) | Postgres |
| Cloud Run (`askable-app`, `askable-ws`, `askable-wm`, `dashboard-app`, `knowledge-source-app`, `knowledge-graph`, `gentic-studio`, `gentic-app`) | Production apps |
| VPC peering `google-managed-services-default` (`172.27.0.0/16`) | Private Google APIs range |
| Proxy-only subnet `us-central1-proxy-subnet` (`10.127.0.0/23`) | Needed to recreate the Askable internal HTTP LB. Idle with no forwarding rules. |
| Router `gentic-router` | NAT was removed from it; router can stay |

`redis-bridge` was already `TERMINATED` and was left that way.

---

## What was taken down

### 1. Agent-runtime workloads (paused, not deleted)

KEDA ScaledObjects were paused at 0 replicas; NATS was scaled to 0.

| Namespace | Workload |
|---|---|
| `gentic-super` | `agent-runtime-super` |
| `gentic-system` | `agent-runtime-system`, StatefulSet `agent-runtime-nats` |
| `gentic-workers` | `agent-runtime-worker`, `agent-runtime-wm-dispatch-bridge` |

Manifests remain under `apps/agent-runtime/k8s/autopilot/`.

### 2. GKE internal TCP load balancers

| Service | Namespace | VPC IP | Port | Manifest |
|---|---|---|---|---|
| `agent-runtime-super-ilb` | `gentic-super` | `10.128.0.16` | 80 | `apps/agent-runtime/k8s/autopilot/super-ilb.yaml` |
| `firecrawl-api-internal` | `firecrawl` | `10.128.0.36` | 3002 | `apps/knowledge-source/k8s/firecrawl-internal-lb.yaml` |

`gentic-secrets` still expects super at `http://10.128.0.16:80` (`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`).

### 3. Cloud Run regional internal Application Load Balancer

VIP **`10.128.0.21`**, HTTP port 80, scheme `INTERNAL_MANAGED`, network/subnet `default`.

| GCP resource | Name |
|---|---|
| Forwarding rule | `askable-app-internal-rule` |
| Target HTTP proxy | `askable-app-internal-proxy` |
| URL map | `askable-app-internal-map` |
| Backends / NEGs | `askable-app-internal-*` → Cloud Run `askable-app` |
| | `askable-wm-internal-*` → Cloud Run `askable-wm` |
| | `knowledge-source-internal-*` → Cloud Run `knowledge-source-app` |

Host routing: `app.internal` → Askable, `wm.internal` → WM, `knowledge.internal` → knowledge-source. Default host → Askable.

`gentic-secrets` still expects:

- `ASKABLE_BASE_URL=http://10.128.0.21`
- `AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL=http://10.128.0.21/api/agent-mem/workflow-llm`

Cloud Run env does **not** use this VIP. Only GKE workers need it.

### 4. Cloud NAT

Deleted NAT **`gentic-nat`** on router **`gentic-router`** (was `AUTO_ONLY`, all subnets, `ENDPOINT_TYPE_VM`). The auto NAT IP (`nat-auto-ip-…`) went with it.

Not required for Cloud Run → Redis on `10.128.0.4`. Restore only if the Redis VM needs **outbound** internet (updates).

### 5. KEDA operator

Helm release **`keda`** in namespace **`keda`**. Those three operator pods were the main leftover Autopilot **pod** bill.

ScaledObjects in `gentic-*` are kept (or re-applied on install) and left **paused**.

### Other IPs still in secrets (not LBs in this folder)

These were never forwarding rules in the park pass. Confirm they still exist before starting workers:

| Secret / use | Address |
|---|---|
| Redis | `10.128.0.4:6379` |
| Workflow Manager HTTP | `http://10.128.0.22` |
| Knowledge source HTTP | `http://10.128.0.35` |

---

## Scripts in this folder

| Script | Action |
|---|---|
| `delete-internal-load-balancers.sh` | Delete GKE super + Firecrawl ILBs, then the Askable Cloud Run ILB |
| `create-internal-load-balancers.sh` | Recreate GKE ILBs (pinned IPs) then the Askable ILB |
| `delete-askable-internal-ilb.sh` | Askable Cloud Run ILB only (`10.128.0.21`) |
| `create-askable-internal-ilb.sh` | Askable Cloud Run ILB only |
| `delete-keda.sh` | Helm uninstall + delete `keda` namespace |
| `install-keda.sh` | Helm install KEDA, apply ScaledObjects, **leave paused at 0** |

Helpers (after `source apps/agent-runtime/scripts/kube-aliases.zsh`):

- `agent-runtime-ilb-delete` / `agent-runtime-ilb-create`
- `agent-runtime-keda-delete` / `agent-runtime-keda-install`
- `agent-runtime-kube-stop-all` / `agent-runtime-kube-start-all`

---

## Bring everything back

Order matters: KEDA and the Askable ILB must exist **before** workers start, because workers call `10.128.0.21` and KEDA owns replica counts.

```bash
# 0. Credentials
gcloud container clusters get-credentials gentic-cluster \
  --region=us-central1 --project=gentic-451209

# 1. Optional: Redis VM outbound internet
gcloud compute routers nats create gentic-nat \
  --router=gentic-router \
  --region=us-central1 \
  --project=gentic-451209 \
  --nat-all-subnet-ip-ranges \
  --auto-allocate-nat-external-ips \
  --endpoint-types=ENDPOINT_TYPE_VM

# 2. Optional: proxy-only subnet (only if it was deleted)
gcloud compute networks subnets create us-central1-proxy-subnet \
  --purpose=REGIONAL_MANAGED_PROXY \
  --role=ACTIVE \
  --region=us-central1 \
  --network=default \
  --range=10.127.0.0/23 \
  --project=gentic-451209

# 3. KEDA operator (ScaledObjects stay paused)
./scripts/gke/install-keda.sh

# 4. Internal LBs: super .16, Firecrawl .36, Askable .21
./scripts/gke/create-internal-load-balancers.sh

# 5. Start NATS + unpause KEDA (min replicas from ScaledObject specs)
source apps/agent-runtime/scripts/kube-aliases.zsh
agent-runtime-kube-start-all

# 6. Check
agent-runtime-kube-status
kubectl get svc -A | grep LoadBalancer
gcloud compute forwarding-rules list --project=gentic-451209
```

If you only need the Askable VIP (GKE ILBs already exist):

```bash
./scripts/gke/create-askable-internal-ilb.sh
```

---

## Park again later

```bash
source apps/agent-runtime/scripts/kube-aliases.zsh
agent-runtime-kube-stop-all

./scripts/gke/delete-internal-load-balancers.sh
./scripts/gke/delete-keda.sh

# Optional — Redis VM loses outbound internet, not inbound VPC access
gcloud compute routers nats delete gentic-nat \
  --router=gentic-router --region=us-central1 --project=gentic-451209
```

Do not delete `gentic-cluster`, `askable-redis-stack`, `supabase-prod`, `supabase-ip`, or Cloud Run services.

---

## Verify parked state

```bash
gcloud container clusters list --project=gentic-451209
kubectl get pods -A
kubectl get scaledobject -A
gcloud compute forwarding-rules list --project=gentic-451209
gcloud compute addresses list --project=gentic-451209
gcloud compute routers nats list --router=gentic-router --region=us-central1 --project=gentic-451209
gcloud compute instances list --project=gentic-451209
```

Parked: cluster `RUNNING`, no `keda` pods, no LoadBalancer Services, no forwarding rules, Redis + `supabase-prod` `RUNNING`, `supabase-ip` `IN_USE`.
