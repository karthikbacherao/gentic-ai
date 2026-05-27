# Migration `20260527130000_add_askb_ingest_extraction`

## Summary

Adds `AskbIngestExtraction` for Phase 1 quick-extract markdown output keyed by
`ingestArtifactId` (one extraction row per artifact version).

## Risk / impact

- **Low**: new table only; cascade delete when artifact is removed.
- `markdown` is unbounded `TEXT`; monitor row size for very large extracts.

## SQL (review)

See `prisma/migrations/20260527130000_add_askb_ingest_extraction/migration.sql`.

**Note:** `prisma migrate diff` skipped.
