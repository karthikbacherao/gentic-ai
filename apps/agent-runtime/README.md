# Agent Runtime (Phase 1 latency baseline)

This app provides a minimal 3-tier runtime for Kubernetes testing:

- `super` service: job submission API
- `system` service: task ingress + status API backed by NATS JetStream
- `worker` service: JetStream consumer and latency recorder

## Local run

```bash
npm install
NATS_URL=nats://localhost:4222 npm run dev:system
NATS_URL=nats://localhost:4222 npm run dev:super
NATS_URL=nats://localhost:4222 npm run dev:worker
```

Submit a job:

```bash
curl -X POST http://localhost:8080/jobs -H "Content-Type: application/json" -d '{"payload":{"msg":"test"}}'
```

Check status:

```bash
curl http://localhost:8080/jobs/<jobId>
```

## Kubernetes (GKE Autopilot)

Manifests are in `k8s/autopilot`.

Set `NATS_URL` in `runtime-config` ConfigMap to the NATS service in `gentic-system`.

Apply:

```bash
kubectl apply -f k8s/autopilot/namespaces.yaml
kubectl apply -f k8s/autopilot/configmap.yaml
kubectl apply -f k8s/autopilot/network-policies.yaml
kubectl apply -f k8s/autopilot/system.yaml
kubectl apply -f k8s/autopilot/super.yaml
kubectl apply -f k8s/autopilot/worker.yaml
```

Expose super API:

```bash
kubectl -n gentic-super port-forward svc/agent-runtime-super 8080:8080
```

Then submit and check jobs via localhost as shown above.
