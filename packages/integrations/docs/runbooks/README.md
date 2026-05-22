# Integrations ops runbooks (Phase 1)

Operational guides for `@repo/integrations` and Askable worker routes. Normative
design: [Askable Integrations Design Specification](../../../apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Design-Specification.md).

| Runbook | When to use |
|---------|-------------|
| **[phase1-operator-e2e.md](./phase1-operator-e2e.md)** | **Tenant setup, Admin UI connection + profile, curl E2E verification** |
| [secrets-gcp-sm.md](./secrets-gcp-sm.md) | API key save, rotation, soft delete (default backend) |
| [supabase-vault.md](./supabase-vault.md) | **H12** — Supabase Vault alternative |
| [worker-operations.md](./worker-operations.md) | Scheduler tick, pull-sync, tool dispatch |
| [metrics-and-alerts.md](./metrics-and-alerts.md) | Dashboards, error-code spike alerts (§9.2) |

## Regression tests

From `packages/integrations`:

```bash
npm test
```

Covers profile hash, outbound classification, metrics label cardinality,
`mutatingRetryPolicy` matrix, credential lifecycle (mocked GCP SM), connection
resolution, and tool dispatch.

### Opt-in integration tests (H13)

Requires applied Phase 1 integration migrations and a reachable Postgres URL:

```bash
export INTEGRATIONS_PHASE1_INTEGRATION=1
export DATABASE_URL='postgresql://...'
export PRISMA_REDIS_CACHE=false

# Package: Prisma fixtures + cadence scheduler
cd packages/integrations && npm run test:integration

# Askable: HTTP worker + admin scoping routes
cd apps/askable && npm run test:integration -- src/__tests__/integration/integrations/
```

Skipped when `INTEGRATIONS_PHASE1_INTEGRATION` is unset (default CI).
