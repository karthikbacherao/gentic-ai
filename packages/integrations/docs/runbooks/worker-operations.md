# Worker operations — pull sync and tool dispatch

Worker routes live on Askable (or integration worker deployment). All require:

```http
Authorization: Bearer <INTEGRATION_WORKER_CRON_SECRET>
```

## Scheduler tick (H9)

```http
POST /api/internal/integrations/scheduler-tick
Content-Type: application/json

{ "tickAt": "2026-05-20T12:00:00.000Z" }
```

- Discovers profiles with `cron` + pull op configs (`crm.contacts.read`).
- Executes due jobs; persists cursors + `IntegrationChangelogFact`.
- Wire to WM `wm:scheduler-tick` CronJob (hourly idempotency bucket in envelope).

## Single pull job

```http
POST /api/internal/integrations/pull-sync
```

Body: `PullSyncJobEnvelope` — `tenantId`, `connectionId`, `opId`, `profileContentHash`, `connectorVersion`, `idempotencyKey`.

## Tool dispatch (H10)

```http
POST /api/internal/integrations/tool-dispatch
```

Body: `tenantId`, `toolName`, `args` (include `connectionId` when multiple CRM connections exist).

```http
GET /api/internal/integrations/eligible-connections?tenantId=&toolName=
```

Returns `requiresExplicitConnectionId: true` when count > 1.

## Stack wiring

```ts
import { createIntegrationPullSyncStack } from '@repo/integrations';

const { pullSyncExecutor, cadenceScheduler, toolDispatcher, runner } =
  createIntegrationPullSyncStack(prisma);
registerPhase1Operations(runner); // already called inside factory
```
