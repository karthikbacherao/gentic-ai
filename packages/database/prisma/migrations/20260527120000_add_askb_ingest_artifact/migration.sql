-- I2: Durable ingest artifact metadata (blob bytes in Supabase Storage).

CREATE TABLE IF NOT EXISTS "AskbIngestArtifact" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "knowledgeCollectionId" TEXT,
  "sourceBindingId" TEXT,
  "contentRef" TEXT NOT NULL,
  "contentHash" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT,
  "sizeBytes" INTEGER NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "supersedesId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'stored',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestArtifact_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_artifact_tenant_hash_version"
  ON "AskbIngestArtifact"("tenantId", "contentHash", "version");
CREATE INDEX IF NOT EXISTS "AskbIngestArtifact_tenantId_contentHash_idx"
  ON "AskbIngestArtifact"("tenantId", "contentHash");
CREATE INDEX IF NOT EXISTS "AskbIngestArtifact_sourceBindingId_idx"
  ON "AskbIngestArtifact"("sourceBindingId");
CREATE INDEX IF NOT EXISTS "AskbIngestArtifact_knowledgeCollectionId_idx"
  ON "AskbIngestArtifact"("knowledgeCollectionId");

DO $$ BEGIN
  ALTER TABLE "AskbIngestArtifact"
  ADD CONSTRAINT "AskbIngestArtifact_knowledgeCollectionId_fkey"
  FOREIGN KEY ("knowledgeCollectionId")
  REFERENCES "AskbKnowledgeCollection"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestArtifact"
  ADD CONSTRAINT "AskbIngestArtifact_sourceBindingId_fkey"
  FOREIGN KEY ("sourceBindingId")
  REFERENCES "AskbSourceBinding"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestArtifact"
  ADD CONSTRAINT "AskbIngestArtifact_supersedesId_fkey"
  FOREIGN KEY ("supersedesId")
  REFERENCES "AskbIngestArtifact"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
