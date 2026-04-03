# Migration: AS-PERF-2-5 — `AskbAgent` composite index `(tenantId, status, updatedAt)`

**Migration id:** `20260403180000_askb_agent_idx_tenant_status_updated_at`

## Summary

Adds a composite index on `AskbAgent` to optimise the tenant fallback path in `getAgentConfigBySiteId` (`tenantId` + `status = active` + `ORDER BY updatedAt DESC`).

## Risk / impact

- **Low risk**: additive index only; no data rewrite.
- **Build time**: `CREATE INDEX` may take noticeable time on large tables; run during a maintenance window if production is very large.

## Rollback

Drop the index:

```sql
DROP INDEX IF EXISTS "AskbAgent_tenantId_status_updatedAt_idx";
```

## Diff reference

SQL: `migrations/20260403180000_askb_agent_idx_tenant_status_updated_at/migration.sql` (relative to this `prisma/` directory)
