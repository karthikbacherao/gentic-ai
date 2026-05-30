# Knowledge Source Ingestion + KG Runbook

This runbook is the practical, end-to-end guide for:

- uploading files and ingesting them into source chunks
- crawling websites and fanning out page ingestion
- running Workflow Manager (WM) steps (auto and manual)
- querying the knowledge source via KaaS

It intentionally does **not** replace `README.md`; it complements it.

## 1) Prerequisites

- Node 18+
- Valid database connection (`DATABASE_URL`)
- Supabase project and a storage bucket for ingest blobs
- Firecrawl API key (for website crawl/scrape)
- Google or OpenAI embedding credentials
- Agent runtime services running for full WM automation

## 2) Required Environment Variables

Set these in `apps/knowledge-source/.env.local` (or your local equivalent):

```env
# Core
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=...

# Supabase storage (service key required for uploads)
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_KEY=<service-role-key>
KNOWLEDGE_INGEST_STORAGE_BUCKET=knowledge-ingest

# Crawl/scrape
FIRECRAWL_BASE_URL=https://api.firecrawl.dev
FIRECRAWL_API_KEY=<firecrawl-key>

# Embeddings (recommended default)
EMBEDDING_PROVIDER=google
GOOGLE_AI_API_KEY=<google-key>
GOOGLE_EMBEDDING_MODEL=gemini-embedding-2
# optional
GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY=3072

# Extract model
KNOWLEDGE_EXTRACT_MODEL=gemini-3.5-flash
```

Notes:

- `SUPABASE_SERVICE_KEY` must be the service role key, not anon/publishable.
- Ensure the bucket in `KNOWLEDGE_INGEST_STORAGE_BUCKET` exists.

## 3) Start Local Services

From repo root:

```bash
pnpm --filter knowledge-source dev
```

For full WM automation, start agent runtimes (recommended via tmux script):

```bash
./scripts/tmux/gentic-dev-session.sh
```

Expected runtime components:

- `apps/agent-runtime/super`
- `apps/agent-runtime/system`
- `apps/agent-runtime/worker`
- `apps/agent-runtime/wm-dispatch-bridge`

## 4) Register WM Definitions (one-time per tenant/environment)

```bash
curl -X POST http://localhost:3000/api/wm/knowledge/register-definitions \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId":"tenant-dev"
  }'
```

If this fails, WM may not be reachable or configured for this environment.

## 5) File Upload Ingestion Flow

### 5.1 Upload file (creates artifact + ingest job)

```bash
curl -X POST http://localhost:3000/api/ingest/uploads \
  -F "file=@/absolute/path/to/sample.pdf" \
  -F "tenantId=tenant-dev" \
  -F "userId=user-dev" \
  -F "collectionKey=docs" \
  -F "collectionName=Docs"
```

Response includes:

- `artifact.id`
- `ingestJob.id`
- `sourceBinding` (if created)

### 5.2 Start file WM workflow

```bash
curl -X POST "http://localhost:3000/api/ingest/jobs/<INGEST_JOB_ID>/workflow?tenantId=tenant-dev"
```

### 5.3 Poll job status

```bash
curl "http://localhost:3000/api/ingest/jobs/<INGEST_JOB_ID>?tenantId=tenant-dev"
```

When successful:

- `job.status` becomes `COMPLETED`
- payload contains stage progression (`extracted`, `transformed`, `loaded`, `handed_off`)

## 6) Website Crawl Ingestion Flow

### 6.1 Create/update source binding

```bash
curl -X POST http://localhost:3000/api/source-bindings \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId":"tenant-dev",
    "userId":"user-dev",
    "sourceType":"WEBSITE_URL",
    "recordId":"example.com",
    "sourceId":"example.com",
    "canonicalUrl":"https://example.com",
    "collectionKey":"site",
    "collectionName":"Website",
    "crawlMode":"BASIC",
    "maxPages":20
  }'
```

### 6.2 Start crawl

```bash
curl -X POST http://localhost:3000/api/ingest/crawl \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId":"tenant-dev",
    "userId":"user-dev",
    "siteRootUrl":"https://example.com",
    "crawlMode":"BASIC",
    "maxPages":20,
    "startWm":true
  }'
```

Response includes parent crawl `job.id`.

### 6.3 Poll crawl status

```bash
curl "http://localhost:3000/api/ingest/crawl/<CRAWL_JOB_ID>?tenantId=tenant-dev"
```

Checkpoint progression:

- `discovering` -> `discovered` -> `fan_out_complete`

Page child jobs are created and (with active runtimes) run through page ingest workflow.

## 7) Manual WM Step Triggering (Debug/Fallback)

If automation is not progressing, run steps directly:

```bash
curl -X POST http://localhost:3000/api/wm/ingest/run-step \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId":"tenant-dev",
    "userId":"user-dev",
    "definitionKey":"knowledge.ingest.site_crawl",
    "stepId":"discover_pages",
    "instanceId":"manual-debug-1",
    "inputPayloadJson":{
      "tenantId":"tenant-dev",
      "userId":"user-dev",
      "ingestJobId":"<CRAWL_JOB_ID>"
    }
  }'
```

For crawl:

- `discover_pages`
- `fan_out_pages`

For file/page ingest:

- `extract`
- `transform`
- `load`
- `handoff`

## 8) Querying Knowledge Sources (KaaS)

Use:

```bash
curl -X POST http://localhost:3000/api/kaas/query \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId":"tenant-dev",
    "userId":"user-dev",
    "knowledgeCollectionId":"<COLLECTION_ID>",
    "query":"What are the pricing terms?",
    "retrievalMode":"hybrid",
    "topK":8
  }'
```

Response includes:

- `results`
- `traceId`
- `queryClassification`
- `resolvedProfileId`

## 9) Operational Checks

- List ingest jobs:

```bash
curl "http://localhost:3000/api/ingest/jobs?tenantId=tenant-dev"
```

- Check one job:

```bash
curl "http://localhost:3000/api/ingest/jobs/<JOB_ID>?tenantId=tenant-dev"
```

- Sync file job from WM instance:

```bash
curl "http://localhost:3000/api/ingest/jobs/<JOB_ID>/workflow?tenantId=tenant-dev"
```

## 10) Agent-runtime must reach knowledge-source (not askable)

WM file/page steps are executed by **agent-runtime worker**, which POSTs to:

```text
{AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL}/api/wm/ingest/run-step
```

In tmux dev, **knowledge-source** runs on **`http://localhost:3050`**. **Askable** often runs on **`http://localhost:3000`**.

If agent-runtime points at the wrong host/port, you will see:

```text
wm knowledge step failed ... message=Knowledge step HTTP 404
```

Fix (worker pane / shell where agent-runtime runs):

```env
AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL=http://localhost:3050
```

Verify:

```bash
curl -sS -X POST http://localhost:3050/api/wm/ingest/run-step \
  -H "Content-Type: application/json" \
  -d '{"tenantId":"dev-tenant","userId":"dev-user","definitionKey":"knowledge.ingest.file","stepId":"extract","instanceId":"probe-1","inputPayloadJson":{"tenantId":"dev-tenant","userId":"dev-user","ingestJobId":"REPLACE"}}'
```

Expect **422** (validation/step error) or **200**, not **404**. Then restart agent-runtime worker after changing env.

## 11) Common Failure Modes

- `Bucket not found`
  - Create the bucket or fix `KNOWLEDGE_INGEST_STORAGE_BUCKET`.
- Prisma `findUnique` selector errors
  - Ensure latest code; tenant-scoped `findFirst` paths should be in place.
- Crawl stuck in `discovering`
  - Confirm runtime worker + dispatch bridge are active.
  - Confirm Firecrawl auth and reachable base URL.
- No chunks at handoff
  - Run/verify `load` step succeeded for same tenant/job.
- Wrong enum for source binding
  - `sourceType` must be `FILE_UPLOAD` or `WEBSITE_URL`; `crawlMode` must be uppercase enum.

## 12) Useful Test Commands

```bash
# Crawl + page wm integration tests
npx vitest run src/__tests__/integration/ingestion/knowledge-ingestion-crawl.integration.test.ts \
  src/__tests__/integration/ingestion/knowledge-ingestion-page-wm.integration.test.ts \
  src/__tests__/integration/ingestion/knowledge-ingestion-file-wm.integration.test.ts

# Firecrawl behavior unit tests
npx vitest run src/__tests__/unit/ingestion/page-discovery.test.ts \
  src/__tests__/unit/ingestion/page-scrape.test.ts
```
