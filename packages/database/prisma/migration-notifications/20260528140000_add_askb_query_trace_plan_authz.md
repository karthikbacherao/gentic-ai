# Migration: add_askb_query_trace_plan_authz

**Id:** `20260528140000_add_askb_query_trace_plan_authz`

## Summary

Adds G6/G7 fields on `AskbKnowledgeQueryTrace`:

- `planJson` — persisted `KnowledgeQueryPlan` + chunk attributions
- `authzJson` — authz scope + denial audit
- `deniedRead` — query blocked by AuthZ

## Risk / impact

- Low: additive nullable columns and index only.
- Existing traces remain valid; new queries populate structured plan/authz JSON.

## Backfill / cleanup

- No backfill required.
