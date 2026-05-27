# Migration: add_askb_ingest_processor_run

**Id:** `20260527210000_add_askb_ingest_processor_run`

## Summary

Adds `AskbIngestProcessorRun` for idempotent I9 post-ingest processor tracking
(graph-project, tag, ner-re, regions, link-inference) per source document.

## Risk / impact

- Low: new table only; no column changes on existing tables.
- Safe to deploy before knowledge-source I9 API is enabled.

## Backfill

None required.
