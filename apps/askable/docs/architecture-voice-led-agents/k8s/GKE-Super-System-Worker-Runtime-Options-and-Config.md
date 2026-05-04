# GKE runtime options: Super, System, and Worker tiers — comparison, rationale, and deployment draft

| Field | Value |
|--------|--------|
| **Purpose** | Compare hosting and networking options for Askable/Gentic Phase 1 Kubernetes topology; record **rationale** and **draft manifests** for **super**, **system**, and **worker** pod classes. |
| **Status** | Draft |
| **Audience** | Platform engineering, SRE, security |
| **Related** | [Askable-Platform-Phase-1-Build-Plan.md](../Askable-Platform-Phase-1-Build-Plan.md) — table A (Runtime — Kubernetes) |

This document bridges **agent sandbox execution**, **control-plane messaging**, and **data-plane** concerns. Implementation details must be validated against **current** Google Cloud documentation (GKE versions, Agent Sandbox APIs, and pricing).

---

## 0. Placement and network boundary requirements (mandatory)

For Phase 1, deployments must satisfy the following placement and access constraints:

- Run cluster resources in the **same region/zone locality** as **self-hosted Redis**, **self-hosted Supabase**, and other Gentic platform apps used by the runtime path.
- Keep all runtime tiers in the **same VPC** (or explicitly peered private networks) as those data services.
- Prefer private connectivity and internal DNS/service discovery over public ingress for data-path traffic.
- Enforce **least-privilege** data reachability per tier: each tier gets only the minimum network and identity permissions needed.

Tier-specific data access intent:

| Tier | Allowed data access (minimum) | Disallowed by default |
|------|-------------------------------|------------------------|
| **Super** | Workflow metadata, submission/status paths, system-tier messaging endpoints | Direct broad access to worker-only execution stores; unrestricted tenant data reads |
| **System** | Control messaging stores (NATS/Redis Streams), workflow state/checkpoints, ingestion pipeline stores as needed | Unscoped access to unrelated tenant corpora |
| **Worker** | Task-scoped references for execution (Redis/vector/Supabase paths required for assigned job only) | Cluster-admin APIs, broad cross-tenant data scans, direct access to super-tier internals |

Implementation controls should combine **NetworkPolicy**, namespace isolation, service accounts/Workload Identity, and narrowly scoped credentials/roles so nodes and pods can access only the right data for the specific runtime role.

---

## 1. Three-layer model: sandbox, data plane, control messaging

Agentic workflows often run **untrusted or elevated-risk** code. A practical architecture separates:

| Layer | Component (illustrative) | Function |
|-------|---------------------------|----------|
| **Execution** | **Agent sandbox** (gVisor via GKE Agent Sandbox / `RuntimeClass`) | Secure, **low-latency** container startup for running agent code and tools with stronger isolation than default runc-only pods. |
| **Transport (data plane)** | **eBPF CNI (e.g. Cilium)** — *Phase 2/3 per build plan* | High-throughput, low-latency **east–west** pod networking; can reduce kube-proxy hop overhead when adopted. **Phase 1** uses default GKE VPC-native networking; plan migration in ADR. |
| **Orchestration (control messaging)** | **NATS JetStream** and/or **Redis Streams** — *choose per environment* | Durable or ephemeral **control events**: workflow triggers, step status, agent “thoughts” / events for other consumers. Keeps **control payloads small** (see build plan: under ~1 KB typical, max 3 KB). |

**Why three layers:** Sandbox cost and syscall semantics differ from the orchestration API tier. Splitting **super** (orchestration + ingress to jobs), **system** (messaging + stateful platform services), and **worker** (sandboxed execution) preserves **privilege separation** and **blast-radius** limits (see network topology below).

---

## 2. Sandbox runtime options

### 2.1 Problem statement

Standard **containerd/runc** isolation is often **insufficient** for untrusted agent toolchains, and **cold-start** latency matters for interactive agents.

### 2.2 Sandboxed runtimes

| Option | Role | Notes |
|--------|------|--------|
| **gVisor** | User-space kernel intercepting syscalls | **GKE Agent Sandbox** (gVisor) is tuned for high churn: on the order of **hundreds of sandboxes per second** and **sub-second** startup when combined with **warm pools** (Google-documented figures—re-validate for your SKU/region). |
| **Kata** | Lightweight VM per pod | Stronger isolation boundary; typically **higher** overhead than gVisor; useful for regulated subsets. |
| **Namespace + seccomp + policies** | Baseline hardening | Not a substitute for gVisor/Kata when untrusted code is arbitrary. |

### 2.3 `RuntimeClass`

Define a **`RuntimeClass`** (or GKE-equivalent **Agent Sandbox** profile) for **worker** pods so they **automatically** use the hardened sandbox, while **super** and **system** tiers remain on **default runc** for predictable orchestration and messaging performance.

---

## 3. GKE mode comparison: Standard vs Autopilot

### 3.1 Node cost — Standard + Sandbox (conceptual)

On **GKE Standard**, you pay for **Compute Engine VMs** (nodes). **GKE Sandbox (gVisor)** is a **software** feature on those nodes.

| Item | Standard node (example class) | GKE Sandbox (gVisor) on same VM |
|------|------------------------------|----------------------------------|
| vCPU / RAM cost | Example: on the order of **~$0.19/hr** per **n2-standard-4**-class VM (varies by region, CUD, spot—**verify in pricing calculator**) | **Same node bill** as Standard; Sandbox is not a separate “VM SKU” |
| Feature premium | Base | **No extra license fee** for Sandbox (verify current Google pricing) |
| Performance under overload | Minimal (full Linux kernel on node) | Typical **~5–10%** CPU overhead for syscall-heavy workloads (workload-dependent) |
| Sustained use discounts | Up to **~30%** off eligible usage | Applies to underlying **same** VM spend |

### 3.2 Control plane fee and operating model

| Feature | GKE Standard + Sandbox | GKE Autopilot + Sandbox |
|---------|------------------------|-------------------------|
| Control plane fee | **$0** per cluster in typical current offers (confirm; subject to change) | **$0** per cluster in typical current offers (confirm) |
| Node / pod economics | You pay for **provisioned nodes** (e.g. **~$144/node/month** order-of-magnitude for a mid VM—**must quote from calculator**) | You pay for **requested** pod resources (per vCPU-hour, GiB-hour) |
| Sandbox premium | **$0** extra license (feature on node) | **$0** extra license (feature) |
| **Best for** | **Low-latency** tuning, **custom CNI** (e.g. Cilium in Phase 2/3), **compact placement**, **local SSD** options | **Rapid scale** from near-zero to **many** short-lived agents |
| **Efficiency** | Often better for **sustained** high load on fixed footprint | Often better for **bursty / ephemeral** agent fleets |

### 3.3 Recommended tiers and resource profiles (Autopilot-style *requested* resources)

These ratios are **illustrative** for teams that choose **Autopilot** and bill by **requests**. **Phase 1 build plan** currently targets **super 2 / system 3 / worker 5** replicas on a **minimum 3-node Standard** pool—adjust requests/limits to match your SKU.

| Tier | Role | Replicas (illustrative) | Runtime | CPU (request) | RAM (request) | Latency goal |
|------|------|-------------------------|---------|----------------|---------------|--------------|
| **Super** | Orchestration & API | **2** | runc | **1.0** | **2.0 GiB** | **under 50 ms** API (internal) |
| **System** | NATS / state / logs | **3** | runc | **0.5** | **1.0 GiB** | **under 5 ms** internal hop |
| **Worker** | Agent execution | **5+** (plan: **5** Phase 1) | **gVisor** | **0.5** | **512 MiB** | **under 1 s** warm start |

---

## 4. Latency: tier behavior and Autopilot vs Standard

### 4.1 Tier latency matrix (qualitative targets)

| Tier | Runtime | Internal network latency (order) | Process startup | Execution overhead |
|------|---------|----------------------------------|-----------------|--------------------|
| **Super** | runc | **under 1 ms** (same zone, VPC-native) | **~100 ms** class | **0%** (native kernel path) |
| **System** | runc | **under 0.5 ms** | **~50 ms** class | **0%** |
| **Worker** | gVisor | **~1.5–2 ms** extra hop vs native | **under 1 s** with **warm pool** | **5–15%** syscall tax (I/O heavy) |

#### Super tier — “thinking” latency

Runs on the **standard kernel** for native-grade orchestration. Dominant latency is usually **LLM / tool** latency, not the pod runtime.

#### System tier — “nervous system” latency

**Pub/sub** (e.g. NATS) in the same zone often lands in the **sub-millisecond** range for ephemeral signals. **JetStream** persistence adds disk-dependent latency (**~2–5 ms** class depending on disk class).

#### Worker tier — “isolation” latency

**Cold** sandbox start can be **seconds** without warm pools; **warm pools** target **sub-second** ready sandboxes. **gVisor** intercepts syscalls—expect **throughput** reduction vs runc on file/network heavy paths.

### 4.2 Autopilot (base) vs Standard (optimized)

| Latency type | GKE Autopilot (typical base) | GKE Standard (optimized) | Benefit of Standard + tuning |
|--------------|------------------------------|---------------------------|-------------------------------|
| Inter-pod (east–west) | **~1.0 ms** (managed fabric) | **~0.2–0.3 ms** with **compact placement** + advanced CNI (e.g. **Cilium** in later phase) | Faster **control-signal** transfer between tiers |
| p99 tail | More variable (shared fleet behavior) | Often **more stable** with dedicated nodes | Fewer “stuttering” agents under load |
| Disk I/O (local cache) | Network PD **~1–5 ms** class | **Local NVMe** **~0.1 ms** class | System tier backing store can avoid messaging stalls on bursts |
| API server / orchestration | Fully managed | More **tunable** | Faster coordination for **sandbox** lifecycle at scale |

**Cilium note:** The build plan places **Cilium** in **Phase 2/3**. Until then, document **default** GKE networking and avoid assuming eBPF kube-proxy replacement in Phase 1 SLOs.

---

## 5. Phase 1 deployment choices (platform-admin selectable)

For Phase 1, **both** cluster modes are allowed. Platform admins can choose the mode per environment (for example: Standard in staging, Autopilot in a bursty trial tenant).

### 5.1 Shared decisions across both modes

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Worker isolation** | **gVisor** / **GKE Agent Sandbox** for **worker** pods | Untrusted agent code; warm pool or equivalent pre-warm model for startup SLO. |
| **Super / system runtime** | **runc** (default runtime) | Lowest orchestration and messaging overhead. |
| **Control messaging** | **NATS JetStream** in system tier (primary draft); **Redis Streams** acceptable where ops already standardized | Keeps control events durable and low-latency with small payload contracts. |
| **Control-plane payload contract** | **under 1 KB** typical, **hard max 3 KB** | Aligns with Phase 1 build plan and strict control/data separation. |
| **CNI strategy** | **Default GKE VPC-native** for Phase 1; **Cilium** in Phase 2/3 | Matches current build-plan decision and reduces Phase 1 rollout risk. |
| **Logical replica targets** | Super **2**, System **3**, Worker **5** | Baseline target from build plan; actual autoscaling differs by mode. |

### 5.2 Cluster mode options in Phase 1

| Option | When to choose | Trade-offs | Phase 1 status |
|--------|----------------|-----------|----------------|
| **GKE Standard + Sandbox** | Predictable sustained load, tighter infrastructure tuning, explicit node control | More ops overhead (node pools, upgrades, capacity planning) | **Supported** |
| **GKE Autopilot + Sandbox** | Bursty agent workloads, faster ops with lower node-management overhead | Less low-level tuning control than Standard | **Supported** |

### 5.3 Default recommendation

Default to **GKE Standard** for the first end-to-end platform baseline (because existing plan assumptions already include a minimum node footprint), but keep **Autopilot** as a first-class configurable option for platform admins in Phase 1.

---

## 6. Network topology

Use **namespaces** and **default-deny** `NetworkPolicy`, then allow only required egress/ingress.

| Namespace | Purpose | Egress (summary) |
|-----------|---------|------------------|
| **gentic-super** | Orchestration, job ingress, monitoring, management | To **gentic-system** (e.g. NATS **4222**); to **internet** / VPC for LLM and managed APIs **as required**; **not** to arbitrary worker internals |
| **gentic-system** | NATS, internal platform services | **Internal only**; accept from **gentic-super** and **gentic-workers** on defined ports only |
| **gentic-workers** | Sandboxed agent execution | **Egress only to gentic-system** (messaging, data-plane refs); **no** direct egress to **gentic-super**; **no** Kubernetes **API** access for default agent SA (`automountServiceAccountToken: false` pattern) |

**Default deny:** each namespace starts with **deny-all**; add explicit policies per port/protocol.

---

## 7. Draft deployment configurations (both Phase 1 options)

> **Disclaimer:** API groups such as `extensions.agents.x-k8s.io` and **SandboxWarmPool** / **SandboxTemplate** evolve with **GKE Agent Sandbox** releases. Treat the worker samples as **structural templates**—validate kinds, versions, and fields against **your** GKE version before `kubectl apply`.

### 7.1 Option A: GKE Standard baseline config

Use this when platform admins select **GKE Standard**.

#### Tier 1 — `gentic-super` (orchestrator)

High-availability **Deployment** for job submission and orchestration APIs.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orchestrator
  namespace: gentic-super
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orchestrator
  template:
    metadata:
      labels:
        app: orchestrator
    spec:
      serviceAccountName: super-sa   # RBAC: limited CRDs / workflow resources only
      containers:
        - name: brain
          image: gcr.io/gentic-ai/orchestrator:latest   # replace with your registry
          resources:
            requests:
              cpu: "1000m"
              memory: "2Gi"
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
```

#### Tier 2 — `gentic-system` (NATS JetStream)

**StatefulSet** for NATS with JetStream enabled (control + durable step signals).

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: nats
  namespace: gentic-system
spec:
  replicas: 3
  serviceName: nats
  selector:
    matchLabels:
      app: nats
  template:
    metadata:
      labels:
        app: nats
    spec:
      containers:
        - name: nats
          image: nats:2.10-alpine
          args: ["-js"]
          ports:
            - containerPort: 4222
              name: client
          resources:
            requests:
              cpu: "500m"
              memory: "1Gi"
```

Add **Services**, **JetStream PVCs** (if persistent), and **NetworkPolicies** in the same chart.

#### Tier 3 — `gentic-workers` (sandboxed fleet)

Prefer **GKE Agent Sandbox** patterns (**RuntimeClass** + warm pool / claim APIs where available) over plain `Deployment` for latency-sensitive, untrusted agents.

**Illustrative** Agent Sandbox objects (verify names and versions):

```yaml
# Blueprint for sandboxed worker pods (illustrative API)
apiVersion: extensions.agents.x-k8s.io/v1alpha1
kind: SandboxTemplate
metadata:
  name: agent-worker-template
  namespace: gentic-workers
spec:
  podTemplate:
    spec:
      runtimeClassName: gvisor
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        capabilities:
          drop: ["ALL"]
      containers:
        - name: agent-runtime
          image: gcr.io/gentic-ai/worker-runtime:latest
          resources:
            requests:
              cpu: "500m"
              memory: "512Mi"
            limits:
              cpu: "1500m"
              memory: "2Gi"
---
apiVersion: extensions.agents.x-k8s.io/v1alpha1
kind: SandboxWarmPool
metadata:
  name: agent-worker-pool
  namespace: gentic-workers
spec:
  replicas: 5
  sandboxTemplateRef:
    name: agent-worker-template
```

If Agent Sandbox CRDs are **unavailable** in your target version, use a **`Deployment`** + **`runtimeClassName: gvisor`** and a **horizontal pre-warm** strategy (extra idle replicas) until warm-pool APIs are GA for your environment.

### 7.2 Option B: GKE Autopilot baseline config

Use this when platform admins select **GKE Autopilot**.

Operational notes for Autopilot:

- Do not manage node pools directly; Autopilot schedules from pod requests/limits.
- Keep accurate requests for all tiers (especially system tier stateful services).
- Apply the same namespace and NetworkPolicy model (`gentic-super`, `gentic-system`, `gentic-workers`).
- Keep the same control-plane payload limits (under 1 KB typical, max 3 KB).

Autopilot cluster creation example:

```bash
gcloud container clusters create-auto gentic-phase1-auto \
  --region=us-central1 \
  --release-channel=regular
```

Autopilot can use the same workload manifests as Option A with request tuning. Example super tier deployment (same shape):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orchestrator
  namespace: gentic-super
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orchestrator
  template:
    metadata:
      labels:
        app: orchestrator
    spec:
      serviceAccountName: super-sa
      containers:
        - name: brain
          image: gcr.io/gentic-ai/orchestrator:latest
          resources:
            requests:
              cpu: "1000m"
              memory: "2Gi"
            limits:
              cpu: "1500m"
              memory: "3Gi"
```

Autopilot worker fallback (when warm-pool CRDs are unavailable):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: worker-runtime
  namespace: gentic-workers
spec:
  replicas: 5
  selector:
    matchLabels:
      app: worker-runtime
  template:
    metadata:
      labels:
        app: worker-runtime
    spec:
      runtimeClassName: gvisor
      automountServiceAccountToken: false
      containers:
        - name: agent-runtime
          image: gcr.io/gentic-ai/worker-runtime:latest
          resources:
            requests:
              cpu: "500m"
              memory: "512Mi"
            limits:
              cpu: "1500m"
              memory: "2Gi"
```

Autopilot selection checklist:

- Confirm region supports required sandbox/runtime features.
- Validate pod security policy equivalents, Workload Identity, and NetworkPolicy behavior.
- Run a burst test (worker scale-up + message fan-out) and compare p95/p99 against Standard baseline.

---

## 8. Next steps (platform checklist)

- [ ] Platform admin decision per environment: **GKE Standard** or **GKE Autopilot** for Phase 1 baseline.
- [ ] Confirm **GKE** version and **Agent Sandbox** feature availability in target region.
- [ ] Replace **placeholder images** and **service accounts** with real artifacts; wire **Workload Identity** for cloud APIs.
- [ ] Author **NetworkPolicies** (default deny + explicit allow) matching section 6.
- [ ] Apply **Phase 1** replica counts from build plan; load-test and adjust **requests/limits**.
- [ ] Track **Cilium** migration in Phase 2/3 ADR (eBPF data plane).
- [ ] Deploy **baseline stack** to a **non-prod** GKE project for the selected mode and record runbook in table A task.

---

## References

- [Askable-Platform-Phase-1-Build-Plan.md](../Askable-Platform-Phase-1-Build-Plan.md)
- [Askable-Gentic-AI-Platform-Architecture-Spec.md](../Askable-Gentic-AI-Platform-Architecture-Spec.md) — B7 execution runtime
- Google Cloud documentation: **GKE Sandbox**, **Agent Sandbox**, **Autopilot pricing**, **NetworkPolicy**
