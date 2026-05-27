# Migration: add_askb_kaas_publication_and_trace

**Id:** `20260527223000_add_askb_kaas_publication_and_trace`

## Summary

Adds I10 durability tables:

- `AskbKnowledgePublication` for collection publication manifest, freshness lag,
  and degraded-read status.
- `AskbKnowledgeQueryTrace` for KaaS query and retrieval observability.

## Risk / impact

- Low: additive tables and indexes only.
- No backfill required; publication rows are created lazily by refresh API.

## Backfill / cleanup

- Optional: run publication refresh once per active collection.
- No destructive cleanup steps.
