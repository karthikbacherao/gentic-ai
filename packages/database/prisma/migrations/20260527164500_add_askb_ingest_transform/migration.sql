-- I6: Transform lane with de-identification mapping store.

CREATE TABLE IF NOT EXISTS "AskbIngestTransform" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ingestExtractionId" TEXT NOT NULL,
  "ingestArtifactId" TEXT NOT NULL,
  "ingestJobId" TEXT,
  "transformedMarkdown" TEXT NOT NULL,
  "redactionCount" INTEGER NOT NULL DEFAULT 0,
  "mappingCount" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestTransform_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AskbIngestDeidMapping" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ingestTransformId" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "originalValue" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestDeidMapping_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_transform_extraction"
  ON "AskbIngestTransform"("ingestExtractionId");
CREATE INDEX IF NOT EXISTS "AskbIngestTransform_tenantId_ingestArtifactId_idx"
  ON "AskbIngestTransform"("tenantId", "ingestArtifactId");
CREATE INDEX IF NOT EXISTS "AskbIngestTransform_ingestJobId_idx"
  ON "AskbIngestTransform"("ingestJobId");

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_deid_mapping_token"
  ON "AskbIngestDeidMapping"("ingestTransformId", "token");
CREATE INDEX IF NOT EXISTS "AskbIngestDeidMapping_tenantId_kind_idx"
  ON "AskbIngestDeidMapping"("tenantId", "kind");

DO $$ BEGIN
  ALTER TABLE "AskbIngestTransform"
  ADD CONSTRAINT "AskbIngestTransform_ingestExtractionId_fkey"
  FOREIGN KEY ("ingestExtractionId") REFERENCES "AskbIngestExtraction"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestTransform"
  ADD CONSTRAINT "AskbIngestTransform_ingestArtifactId_fkey"
  FOREIGN KEY ("ingestArtifactId") REFERENCES "AskbIngestArtifact"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestTransform"
  ADD CONSTRAINT "AskbIngestTransform_ingestJobId_fkey"
  FOREIGN KEY ("ingestJobId") REFERENCES "AskbIngestJob"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestDeidMapping"
  ADD CONSTRAINT "AskbIngestDeidMapping_ingestTransformId_fkey"
  FOREIGN KEY ("ingestTransformId") REFERENCES "AskbIngestTransform"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
