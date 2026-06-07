# Migration: `20260605160000_askb_source_chunk_pgvector_hnsw`

## Summary

Adds `AskbSourceChunk.embeddingVector` (`vector(1536)`) with an HNSW cosine index for
KaaS ANN retrieval (spec §13 P1). Uses **1536** because pgvector HNSW indexes support
**at most 2000 dimensions** (a `vector(3072)` column cannot be indexed).

## Risk / impact

- **Medium**: requires `pgvector` extension on Postgres (Supabase supports this).
- **Low** for reads: ANN path falls back to P0 full-scan when `embeddingVector` is empty
  or query dimension mismatches.
- If a prior deploy failed on the 3072 index, this migration drops the partial column
  and recreates at 1536.

## Required runtime alignment

Set on `knowledge-source` (and ingest embedding jobs):

```bash
KNOWLEDGE_CHUNK_VECTOR_DIM=1536
GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY=1536   # when using gemini-embedding-2
```

Existing chunks embedded at 3072 (or other dims) must be **re-ingested** or backfilled
after re-embedding at 1536 for ANN to index them.

## Recovery after failed deploy

If Prisma reports `P3018` for this migration:

```bash
cd packages/database
dotenv -e .env.development -- prisma migrate resolve --rolled-back 20260605160000_askb_source_chunk_pgvector_hnsw
npm run deploy:dev
```

## Env

- `KNOWLEDGE_CHUNK_VECTOR_DIM` — must be `1536` (default) and ≤ 2000 for HNSW.
- `KNOWLEDGE_CHUNK_ANN_ENABLED` — set `false` to force P0 scan path.
