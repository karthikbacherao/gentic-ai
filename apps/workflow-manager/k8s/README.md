# Workflow Manager — Kubernetes internal ticks (**W6**)

Example **CronJob** manifests call the authenticated internal tick routes:

| File | Route | WM env |
|------|--------|--------|
| **`cronjob-completion-consumer-tick.yaml`** | **`POST /api/v1/internal/completion-consumer/tick`** | **`WORKFLOW_MANAGER_REDIS_URL`** |
| **`cronjob-dispatch-consumer-tick.yaml`** | **`POST /api/v1/internal/dispatch-consumer/tick`** (stub sequential apply) | **`WORKFLOW_MANAGER_REDIS_URL`**, **`WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB=1`** |
| **`cronjob-dispatch-worker-tick.yaml`** | **`POST /api/v1/internal/dispatch-worker/tick`** | **`WORKFLOW_MANAGER_REDIS_URL`**, **`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`** |
| **`cronjob-wm-scheduler-tick-example.yaml`** | **W19** — example **`POST /api/v1/instances`** with hourly **`Idempotency-Key`** (see manifest comments; multi-job / interrupt: **`npm run wm:scheduler-tick`**) | **`WORKFLOW_MANAGER_API_TOKEN`** when set on WM |

The **completion** / **dispatch** tick routes accept optional query **`count`** (default 20, max 100) and **`blockMs`** (default 5000, max 30000). The manifests use defaults.

## Long-running dispatch executor (**W6**)

**`deployment-dispatch-executor.yaml`** is a **Deployment** template that runs **`npm run wm:dispatch-executor`** (Node image built from this repo). It reads Redis dispatch and **`POST`s** **`/api/v1/workflow-completions`** — an alternative to enabling **`dispatch-worker/tick`** on the WM pod. Create secret **`workflow-manager-dispatch-executor`** with keys **`redis-url`**, **`wm-base-url`**, **`wm-api-token`** (empty string if WM has no static token). Edit **`image`** and **`workingDir`** to match your image layout.

## Prometheus metrics (**W16**)

**`GET /api/v1/internal/metrics`** returns Prometheus text when **`Authorization: Bearer …`** matches mutating auth, or when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`** is set on WM and the scrape sends **`X-WM-Metrics-Token: <token>`**. For **Prometheus Operator**, add a **ServiceMonitor** or scrape config with Bearer or the metrics-token header from a secret.

## Secret

Create a secret in the target namespace (names match the CronJob manifests):

```bash
kubectl create secret generic workflow-manager-internal-tick \
  --from-literal=wm-base-url='https://your-workflow-manager-host' \
  --from-literal=wm-api-token=''   # or Bearer value matching WORKFLOW_MANAGER_API_TOKEN when set on WM
```

If **`WORKFLOW_MANAGER_API_TOKEN`** is unset on the Workflow Manager process, **`wm-api-token`** may be an empty string; the curl job still runs without an **`Authorization`** header.

## Apply

```bash
kubectl apply -f apps/workflow-manager/k8s/cronjob-completion-consumer-tick.yaml
kubectl apply -f apps/workflow-manager/k8s/cronjob-dispatch-consumer-tick.yaml
kubectl apply -f apps/workflow-manager/k8s/cronjob-dispatch-worker-tick.yaml
# optional W19 example — create secret workflow-manager-scheduler-tick first (see k8s/cronjob-wm-scheduler-tick-example.yaml):
# kubectl apply -f apps/workflow-manager/k8s/cronjob-wm-scheduler-tick-example.yaml
# optional — after creating workflow-manager-dispatch-executor secret and fixing image:
# kubectl apply -f apps/workflow-manager/k8s/deployment-dispatch-executor.yaml
```

Edit **`metadata.namespace`** on each resource if you deploy outside the current context default.

## Schedule

The examples use **`"* * * * *"`** (every minute), which is a reasonable floor for **`CronJob`**. For sub-minute draining, run a small **Deployment** sidecar that loops **`POST …/tick`** instead.

See **`apps/workflow-manager/README.md`** (Redis dispatch, internal API table) for behaviour and dedupe notes.
