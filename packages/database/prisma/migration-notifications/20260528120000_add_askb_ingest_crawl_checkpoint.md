# Migration: add_askb_ingest_crawl_checkpoint

**Id:** `20260528120000_add_askb_ingest_crawl_checkpoint`

## Summary

Adds `AskbIngestCrawlCheckpoint` for I3 website crawl discovery state, URL lists,
and fan-out progress per parent `INGEST_SITE_CRAWL` job.

## Risk / impact

- Low: additive table with FK to existing ingest jobs.
- No backfill required.
