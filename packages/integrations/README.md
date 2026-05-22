# @repo/integrations

Askable **Phase 1** integration platform code (Design Spec §2, Build Plan **§H**).

## Credentials (H2 + H12)

Tenant secrets never live in application tables. Select backend per environment:

| `INTEGRATION_SECRET_BACKEND` | Provider | DB pointer |
|------------------------------|----------|--------------|
| `gcp_secret_manager` (**default**) | GCP Secret Manager | `secretResourceName` + `secretVersion` |
| `supabase_vault` | Supabase Vault (SQL) | Vault secret **uuid** in `secretResourceName` |

Each row stores **`secretBackend`**; resolver **fails closed** on env/row mismatch.

### Environment

| Variable | Purpose |
|----------|---------|
| `INTEGRATION_GCP_PROJECT_ID` | GCP project for new secrets (falls back to `GCP_PROJECT_ID` / `GOOGLE_CLOUD_PROJECT`) |
| Application Default Credentials | Workload identity / `gcloud auth application-default login` for local dev |

### Usage

```ts
import { createIntegrationStack } from '@repo/integrations';
import prisma from '@repo/database';

const { connectionCredentials } = createIntegrationStack(prisma);
// Provider resolved from INTEGRATION_SECRET_BACKEND

// Read (fail-closed if soft-deleted)
const { secretPlaintext } = await credentials.resolveActiveConnectionSecret(
  connectionId,
  tenantId,
);

// Save / rotate after vendor validate ping
await credentials.persistValidatedSecret({
  tenantId,
  vendor: 'hubspot',
  plaintext: apiKey,
  validate: async (secret) => hubspotPing(secret),
  gcpSecretId: 'askable-int-tenant-a-hubspot',
});
```

Soft delete stops new secret access; Secret Manager payloads are retained per compliance runbook (§4).

## Factory (H3)

```ts
import { createIntegrationStack } from '@repo/integrations';

const { credentialsProvider, connectionCredentials } =
  createIntegrationStack(prisma);
```

## Runner (H5)

Worker pods call `createIntegrationRunnerStack(prisma)` to wire credentials,
outbound HTTP, audit persistence, and the operation registry.

```ts
import { createIntegrationRunnerStack } from '@repo/integrations';

const { runner, audit, outbound } = createIntegrationRunnerStack(prisma);

// Register ops as they land (H6+)
runner.register(myOpModule);

const result = await runner.executeRun({
  tenantId,
  opId: 'crm.contacts.read',
  connectionId, // required when multiple connections match
  profileContentHash,
  input: { limit: 50 },
  correlationId,
  wmInstanceId,
});
```

`executeRun` enforces B7.3 tier ceilings, `profileContentHash` match, explicit
`connectionId` when ambiguous, and emits `IntegrationAuditEvent` + run metrics.

## Operations (H6)

Phase 1 catalog under `src/ops/` — one module per `opId` with Zod input schemas,
`access`, `cadenceContract` (reads), `mutatingRetryPolicy` (mutating ops), and
`connectorVersion` pins per vendor.

```ts
import {
  createIntegrationRunnerStack,
  registerPhase1Operations,
} from '@repo/integrations';

const { runner } = createIntegrationRunnerStack(prisma);
registerPhase1Operations(runner);
```

## Adapters (H7)

L7 vendor adapters under `src/adapters/`; `resolveAdapterRecord(vendor)` wires
`ctx.adapters` in the runner. All Phase 1 vendors are registered; **HubSpot**
implements `crm.contacts.read` / `crm.contacts.update` as the reference path.
Other vendors return `IntegrationVendorNotImplementedError` until expanded.

```ts
import { listRegisteredVendors, resolveAdapterRecord } from '@repo/integrations';
```

## Skills / tool dispatch (H10)

SkillsRegistry **`toolName`** values map to Phase 1 **`opId`** via
**`IntegrationToolDispatcher`**. Callers pass **`connectionId`** when multiple
active connections match; the resolver **fails closed** if ambiguous (§11).

```ts
import { createIntegrationPullSyncStack } from '@repo/integrations';

const { toolDispatcher } = createIntegrationPullSyncStack(prisma);
await toolDispatcher.dispatch({
  tenantId,
  toolName: 'crm.update_contact',
  connectionId: '…',
  args: { tenantId, connectionId: '…', contactId: '…', updates: {} },
});
```

Worker routes: **`POST /api/internal/integrations/tool-dispatch`**,
**`GET /api/internal/integrations/eligible-connections?tenantId=&toolName=`**.

## Tests and runbooks (H11)

```bash
cd packages/integrations && npm test
```

Regression suite covers `profileContentHash`, profile validation, outbound
error classification, metrics label cardinality, Phase 1 `mutatingRetryPolicy`
matrix, GCP SM credential lifecycle (mocked), connection resolution, and tool
dispatch.

Ops runbooks: [`docs/runbooks/README.md`](./docs/runbooks/README.md) — start with
[**Phase 1 operator E2E**](./docs/runbooks/phase1-operator-e2e.md) (tenant, Admin UI,
console verification); also GCP SM, Supabase Vault, worker routes, metrics/alerts.

## Pull sync + cadence (H9)

Worker dispatch uses a normative **`PullSyncJobEnvelope`** (`tenantId`, `connectionId`,
`opId`, `profileContentHash`, `connectorVersion`, `idempotencyKey`). Phase 1
implements **`crm.contacts.read`** pull: cursor persistence in
**`IntegrationSyncState`**, upsert facts in **`IntegrationChangelogFact`**, and
**`IntegrationCadenceScheduler.runTick`** for profile cron.

```ts
import { createIntegrationPullSyncStack } from '@repo/integrations';

const { pullSyncExecutor, cadenceScheduler } =
  createIntegrationPullSyncStack(prisma);

await pullSyncExecutor.execute(envelope, vendor);
await cadenceScheduler.runTick();
```

Askable worker routes (Bearer **`INTEGRATION_WORKER_CRON_SECRET`**):

- `POST /api/internal/integrations/pull-sync`
- `POST /api/internal/integrations/scheduler-tick`

## Outbound HTTP (H4)

`IntegrationOutboundClient` centralizes vendor HTTP with env tunables, per-tenant limits, read/mutating retry policy, and Phase 1 metrics hooks (Design Spec §8–§9.2).

### Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `INTEGRATION_HTTP_CONNECT_TIMEOUT_MS` | `5000` | Connect timeout |
| `INTEGRATION_HTTP_READ_TIMEOUT_MS` | `25000` | Read / total lane timeout |
| `INTEGRATION_READ_MAX_ATTEMPTS` | `4` | Idempotent retry attempts |
| `INTEGRATION_READ_BACKOFF_MS` | `250` | Read backoff base |
| `INTEGRATION_READ_BACKOFF_MAX_MS` | `8000` | Read backoff cap |
| `INTEGRATION_TENANT_MAX_CONCURRENCY` | `8` | Per-tenant in-flight cap |
| `INTEGRATION_TENANT_MAX_RPM` | `120` | Per-tenant soft RPM window |
| `INTEGRATION_RETRY_AFTER_MAX_MS` | `60000` | `Retry-After` ceiling |

### Usage

```ts
import {
  createIntegrationOutboundClient,
  NO_MUTATING_RETRY,
} from '@repo/integrations';

const outbound = createIntegrationOutboundClient();

const response = await outbound.fetch({
  tenantId,
  connectionId,
  opId: 'google.calendar.events.list',
  vendor: 'google',
  method: 'GET',
  url: calendarListUrl,
  headers: { Authorization: `Bearer ${token}` },
});

// Mutating op with exported retry policy
await outbound.fetch({
  tenantId,
  connectionId,
  opId: 'hubspot.contacts.create',
  vendor: 'hubspot',
  method: 'POST',
  url: createUrl,
  body: JSON.stringify(payload),
  idempotent: false,
  mutatingRetryPolicy: {
    allowRetry: true,
    maxAttempts: 2,
    retryableHttpStatuses: [502, 503],
    backoff: { baseMs: 250, maxMs: 4000, jitterMs: 100 },
  },
});
```
