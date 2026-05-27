-- I7: Fixed-token chunks + embeddings for ingest load lane.

CREATE TABLE IF NOT EXISTS "AskbIngestChunk" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ingestTransformId" TEXT NOT NULL,
  "ingestArtifactId" TEXT NOT NULL,
  "ingestJobId" TEXT,
  "knowledgeCollectionId" TEXT,
  "chunkIndex" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "embedding" DOUBLE PRECISION[] NOT NULL,
  "tokenEstimate" INTEGER,
  "startOffset" INTEGER,
  "endOffset" INTEGER,
  "provider" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestChunk_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_chunk_transform_index"
  ON "AskbIngestChunk"("ingestTransformId", "chunkIndex");
CREATE INDEX IF NOT EXISTS "AskbIngestChunk_tenantId_ingestArtifactId_idx"
  ON "AskbIngestChunk"("tenantId", "ingestArtifactId");
CREATE INDEX IF NOT EXISTS "AskbIngestChunk_ingestJobId_idx"
  ON "AskbIngestChunk"("ingestJobId");

DO $$ BEGIN
  ALTER TABLE "AskbIngestChunk"
  ADD CONSTRAINT "AskbIngestChunk_ingestTransformId_fkey"
  FOREIGN KEY ("ingestTransformId") REFERENCES "AskbIngestTransform"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestChunk"
  ADD CONSTRAINT "AskbIngestChunk_ingestArtifactId_fkey"
  FOREIGN KEY ("ingestArtifactId") REFERENCES "AskbIngestArtifact"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestChunk"
  ADD CONSTRAINT "AskbIngestChunk_ingestJobId_fkey"
  FOREIGN KEY ("ingestJobId") REFERENCES "AskbIngestJob"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
