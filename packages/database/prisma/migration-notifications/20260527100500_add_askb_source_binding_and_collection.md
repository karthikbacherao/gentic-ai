# Migration `20260527100500_add_askb_source_binding_and_collection`

## Summary

Adds Phase 1 ingestion contract tables:

- `AskbKnowledgeCollection` for tenant-scoped knowledge collections.
- `AskbSourceBinding` as canonical source binding rows for ingestion (`FILE_UPLOAD`, `WEBSITE_URL`).
- Enums `AskbSourceType` and `AskbCrawlMode`.

## Risk / impact

- **Low to medium**: new tables + enums only; no existing column rewrites.
- Introduces new unique constraints:
  - `AskbKnowledgeCollection (tenantId, key)`
  - `AskbSourceBinding (tenantId, sourceType, recordId)`
- No backfill required.

## Data considerations

- Multi-tenancy is explicit with `tenantId` and `userId` on both new tables.
- `AskbSourceBinding.knowledgeCollectionId` is nullable and uses `ON DELETE SET NULL`, so deleting a collection does not delete source bindings.

## SQL (review)

See `prisma/migrations/20260527100500_add_askb_source_binding_and_collection/migration.sql`.

**Note:** `prisma migrate diff` / `check_this.sql` generation was skipped for this migration (staging migration-history drift). Review the migration SQL file directly before apply.

