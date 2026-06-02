# Manual patch: `knowledge.ingest.site.crawl` v1 → sequential `fan_out_pages`

## Summary

Existing WM definitions compiled `fan_out_pages` as **`parallelMap`** (maxShards 1000). The dispatch bridge skip-acks those steps without shard join, leaving parent instances stuck on **`fan_out_pages`** while KS auto-advance already finished fan-out.

Apply the SQL below to set **`compiledGraphJson`** on **v1** rows to the pinned sequential graph (same as code registration **v2**).

## When to run

- After deploying knowledge-source with site-crawl WM reconcile + v2 registration.
- On each environment where `knowledge.ingest.site.crawl` **v1** exists (e.g. `dev-tenant` on prod WM DB).

## Repair stuck instances

After the graph patch, call:

```bash
curl -sS "$KS/api/ingest/jobs/<CRAWL_JOB_ID>/workflow?tenantId=dev-tenant"
```

That sync runs `reconcileSiteCrawlWmAfterFanOut` and posts `STEP_COMPLETED` for `fan_out_pages`.

Or re-run crawl advance:

```bash
curl -sS -X POST "$KS/api/ingest/crawl/<CRAWL_JOB_ID>/advance?tenantId=dev-tenant"
```

## Risk

- **Low**: JSON replace on one definition key/version per tenant; does not change instance rows.
- New crawls should use **v2** definition from `register-definitions` after deploy.
