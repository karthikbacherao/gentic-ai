# knowledge.ingest.site.crawl

Site crawl orchestrator (I3): discovery, checkpoint, parallel page fan-out.

1. **discover_pages** — Discover URLs (BASIC / SITEMAP / FULL_SITE) and persist checkpoint.
2. **fan_out_pages** — Create child page jobs and start `knowledge.ingest.page` workflows.
