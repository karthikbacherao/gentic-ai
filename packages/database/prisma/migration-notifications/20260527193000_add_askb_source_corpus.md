# Migration `20260527193000_add_askb_source_corpus`

## Summary

Adds I8 corpus tables `AskbSourceDocument` and `AskbSourceChunk` for graph
handoff and hybrid retrieval inputs.

## Risk / impact

- **Medium**: new tables with vector arrays; size scales with chunk count.
- One source document per artifact; chunks link 1:1 to `AskbIngestChunk`.

## SQL (review)

See `prisma/migrations/20260527193000_add_askb_source_corpus/migration.sql`.

**Note:** `prisma migrate diff` skipped.
