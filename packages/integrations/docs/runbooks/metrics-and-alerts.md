# Metrics and alerts (§9.2)

Phase 1 metrics are **count-heavy**, **minimal latency**, **granular errors**.

## Required counters

| Metric / event | Labels (bounded) | Purpose |
|----------------|------------------|---------|
| `integration_run_complete` | `tenantId`, `connectionId`, `opId`, `vendor`, `capabilityTier`, `outcome`, `durationMs` | Per `run*` wall clock |
| API attempt / outcome | `tenantId`, `connectionId`, `opId`, `vendor`, `httpMethod`, `httpStatus`, `errorClass`, `vendorErrorCode` | Outbound L6 |
| `integration_outbound_retry_total` | Same as API | Retry storms |
| `integration_tenant_limit_rejected_total` | `tenantId` only | RPM / concurrency cap |

**Do not** label with: full URLs, path segments, API keys, email addresses, or raw CRM bodies.

## Alert recommendations

| Alert | Condition | Action |
|-------|-----------|--------|
| Auth spike | `errorClass=auth` rate ↑ per `tenantId` + `vendor` | Check key rotation / scopes (CMS scoping panel) |
| Vendor error code spike | `vendorErrorCode` label ↑ (e.g. `HUBSPOT_429`) | Rate limits; backoff tuning |
| 401 cluster | `httpStatus=401` on outbound | Invalid or revoked secret |
| Run failure ratio | `outcome=failure` / total runs > SLO | Inspect `IntegrationAuditEvent`, `lastError` on sync state |
| Tenant limit | `tenant_limit_rejected` sustained | Raise `INTEGRATION_TENANT_MAX_RPM` or throttle scheduler |

## Audit correlation

Join `IntegrationAuditEvent` on `correlationId`, `wmInstanceId`, `changelogBatchId` for pull batches.

## Local verification

```bash
cd packages/integrations && npm test
```

See `src/outbound/metrics-cardinality.test.ts` for label guardrails enforced in CI.
