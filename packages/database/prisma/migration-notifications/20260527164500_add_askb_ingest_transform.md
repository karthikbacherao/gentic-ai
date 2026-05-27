# Migration `20260527164500_add_askb_ingest_transform`

## Summary

Adds I6 transform persistence:

- `AskbIngestTransform` for de-identified markdown output per extraction.
- `AskbIngestDeidMapping` for token-to-original mapping rows.

## Risk / impact

- **Low to medium**: two new tables with cascade links to ingest tables.
- `originalValue` stores sensitive plaintext; API access must stay tenant-scoped
  and policy-controlled.

## SQL (review)

See
`prisma/migrations/20260527164500_add_askb_ingest_transform/migration.sql`.

**Note:** `prisma migrate diff` skipped.
