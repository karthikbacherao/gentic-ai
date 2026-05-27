-- I5: Markdown extraction output from quick-extract (Phase 1).

CREATE TABLE IF NOT EXISTS "AskbIngestExtraction" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ingestArtifactId" TEXT NOT NULL,
  "ingestJobId" TEXT,
  "documentClass" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "markdown" TEXT NOT NULL,
  "geminiFileName" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestExtraction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_extraction_artifact"
  ON "AskbIngestExtraction"("ingestArtifactId");
CREATE INDEX IF NOT EXISTS "AskbIngestExtraction_tenantId_documentClass_idx"
  ON "AskbIngestExtraction"("tenantId", "documentClass");
CREATE INDEX IF NOT EXISTS "AskbIngestExtraction_ingestJobId_idx"
  ON "AskbIngestExtraction"("ingestJobId");

DO $$ BEGIN
  ALTER TABLE "AskbIngestExtraction"
  ADD CONSTRAINT "AskbIngestExtraction_ingestArtifactId_fkey"
  FOREIGN KEY ("ingestArtifactId") REFERENCES "AskbIngestArtifact"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestExtraction"
  ADD CONSTRAINT "AskbIngestExtraction_ingestJobId_fkey"
  FOREIGN KEY ("ingestJobId") REFERENCES "AskbIngestJob"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
