# Migration `20260527121500_add_askb_ingest_job`

## Summary

Adds `AskbIngestJob` for durable ingest orchestration (file, page, site crawl) with parent/child links, correlation id, and optional idempotency key.

## Risk / impact

- **Low**: new table and enums only.
- Partial unique index on `(tenantId, idempotencyKey)` allows multiple NULL keys per tenant.

## SQL (review)

See `prisma/migrations/20260527121500_add_askb_ingest_job/migration.sql`.

**Note:** `prisma migrate diff` skipped.
