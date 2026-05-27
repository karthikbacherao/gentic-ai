# Migration `20260527120000_add_askb_ingest_artifact`

## Summary

Adds `AskbIngestArtifact` for Phase 1 file-upload durability:

- Stores `contentRef` (Supabase Storage object path), `contentHash`, versioning, and `supersedesId`.
- Links optionally to `AskbKnowledgeCollection` and `AskbSourceBinding`.

## Risk / impact

- **Low**: new table only; no changes to existing columns.
- Unique constraint: `(tenantId, contentHash, version)`.

## SQL (review)

See `prisma/migrations/20260527120000_add_askb_ingest_artifact/migration.sql`.

**Note:** `prisma migrate diff` skipped (same as prior ingestion migrations).
