-- P1: pgvector ANN column + HNSW index for AskbSourceChunk hybrid retrieval.
-- Uses vector(1536): pgvector HNSW supports at most 2000 dimensions (3072 fails).
-- Set KNOWLEDGE_CHUNK_VECTOR_DIM=1536 and GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY=1536.

CREATE EXTENSION IF NOT EXISTS vector;

-- Recover from a failed 3072-dimension attempt (partial apply before HNSW build).
DROP INDEX IF EXISTS "askb_source_chunk_embedding_hnsw_idx";
DROP INDEX IF EXISTS "askb_source_chunk_tenant_embedding_idx";
ALTER TABLE "AskbSourceChunk" DROP COLUMN IF EXISTS "embeddingVector";

ALTER TABLE "AskbSourceChunk"
  ADD COLUMN "embeddingVector" vector(1536);

-- Backfill rows whose float[] length matches the indexed dimension.
UPDATE "AskbSourceChunk"
SET "embeddingVector" = (
  '[' || array_to_string(embedding, ',') || ']'
)::vector(1536)
WHERE "embeddingVector" IS NULL
  AND cardinality(embedding) = 1536;

CREATE INDEX "askb_source_chunk_embedding_hnsw_idx"
  ON "AskbSourceChunk"
  USING hnsw ("embeddingVector" vector_cosine_ops)
  WITH (m = 16, ef_construction = 64)
  WHERE "embeddingVector" IS NOT NULL;

CREATE INDEX "askb_source_chunk_tenant_embedding_idx"
  ON "AskbSourceChunk" ("tenantId")
  WHERE "embeddingVector" IS NOT NULL;
