# Migration `20260527180000_add_askb_ingest_chunk`

## Summary

Adds `AskbIngestChunk` for Phase 1 load: fixed-token text segments with
pgvector-ready `embedding` arrays linked to `AskbIngestTransform`.

## Risk / impact

- **Medium**: `embedding` column size grows with chunk count per artifact.
- Re-running load for the same transform is idempotent (unique transform +
  chunk index).

## SQL (review)

See `prisma/migrations/20260527180000_add_askb_ingest_chunk/migration.sql`.

**Note:** `prisma migrate diff` skipped.
