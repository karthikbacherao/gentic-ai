-- I8: Source document/chunk corpus rows for graph handoff.

CREATE TABLE IF NOT EXISTS "AskbSourceDocument" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ingestArtifactId" TEXT NOT NULL,
  "ingestTransformId" TEXT NOT NULL,
  "ingestJobId" TEXT,
  "knowledgeCollectionId" TEXT,
  "documentClass" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "contentHash" TEXT NOT NULL,
  "artifactVersion" INTEGER NOT NULL,
  "metadata" JSONB,
  "handedOffAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbSourceDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AskbSourceChunk" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "sourceDocumentId" TEXT NOT NULL,
  "ingestChunkId" TEXT NOT NULL,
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
  CONSTRAINT "AskbSourceChunk_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_source_document_artifact"
  ON "AskbSourceDocument"("ingestArtifactId");
CREATE UNIQUE INDEX IF NOT EXISTS "askb_source_document_transform"
  ON "AskbSourceDocument"("ingestTransformId");
CREATE UNIQUE INDEX IF NOT EXISTS "AskbSourceDocument_ingestJobId_key"
  ON "AskbSourceDocument"("ingestJobId");
CREATE INDEX IF NOT EXISTS "AskbSourceDocument_tenantId_knowledgeCollectionId_idx"
  ON "AskbSourceDocument"("tenantId", "knowledgeCollectionId");

CREATE UNIQUE INDEX IF NOT EXISTS "askb_source_chunk_ingest_chunk"
  ON "AskbSourceChunk"("ingestChunkId");
CREATE UNIQUE INDEX IF NOT EXISTS "askb_source_chunk_doc_index"
  ON "AskbSourceChunk"("sourceDocumentId", "chunkIndex");
CREATE INDEX IF NOT EXISTS "AskbSourceChunk_tenantId_sourceDocumentId_idx"
  ON "AskbSourceChunk"("tenantId", "sourceDocumentId");

DO $$ BEGIN
  ALTER TABLE "AskbSourceDocument"
  ADD CONSTRAINT "AskbSourceDocument_ingestArtifactId_fkey"
  FOREIGN KEY ("ingestArtifactId") REFERENCES "AskbIngestArtifact"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbSourceDocument"
  ADD CONSTRAINT "AskbSourceDocument_ingestTransformId_fkey"
  FOREIGN KEY ("ingestTransformId") REFERENCES "AskbIngestTransform"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbSourceDocument"
  ADD CONSTRAINT "AskbSourceDocument_ingestJobId_fkey"
  FOREIGN KEY ("ingestJobId") REFERENCES "AskbIngestJob"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbSourceChunk"
  ADD CONSTRAINT "AskbSourceChunk_sourceDocumentId_fkey"
  FOREIGN KEY ("sourceDocumentId") REFERENCES "AskbSourceDocument"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbSourceChunk"
  ADD CONSTRAINT "AskbSourceChunk_ingestChunkId_fkey"
  FOREIGN KEY ("ingestChunkId") REFERENCES "AskbIngestChunk"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
