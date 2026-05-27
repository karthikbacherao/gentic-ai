-- I1: SourceBinding + KnowledgeCollection contracts for ingestion.
-- Phase 1 source types: FILE_UPLOAD, WEBSITE_URL.

DO $$ BEGIN
  CREATE TYPE "AskbSourceType" AS ENUM ('FILE_UPLOAD', 'WEBSITE_URL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "AskbCrawlMode" AS ENUM ('BASIC', 'SITEMAP', 'FULL_SITE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AskbKnowledgeCollection" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "crawlMode" "AskbCrawlMode" NOT NULL DEFAULT 'BASIC',
  "maxPages" INTEGER,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbKnowledgeCollection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AskbSourceBinding" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "knowledgeCollectionId" TEXT,
  "sourceType" "AskbSourceType" NOT NULL,
  "syncMode" TEXT NOT NULL DEFAULT 'manual',
  "sourceId" TEXT,
  "recordId" TEXT NOT NULL,
  "canonicalUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "crawlMode" "AskbCrawlMode",
  "maxPages" INTEGER,
  "metadata" JSONB,
  "lastSyncedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbSourceBinding_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AskbKnowledgeCollection_tenantId_key_key"
  ON "AskbKnowledgeCollection"("tenantId", "key");
CREATE INDEX IF NOT EXISTS "AskbKnowledgeCollection_tenantId_status_idx"
  ON "AskbKnowledgeCollection"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "AskbKnowledgeCollection_tenantId_isDefault_idx"
  ON "AskbKnowledgeCollection"("tenantId", "isDefault");

CREATE UNIQUE INDEX IF NOT EXISTS "askb_source_binding_tenant_source_record"
  ON "AskbSourceBinding"("tenantId", "sourceType", "recordId");
CREATE INDEX IF NOT EXISTS "AskbSourceBinding_tenantId_status_idx"
  ON "AskbSourceBinding"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "AskbSourceBinding_tenantId_sourceType_idx"
  ON "AskbSourceBinding"("tenantId", "sourceType");
CREATE INDEX IF NOT EXISTS "AskbSourceBinding_knowledgeCollectionId_idx"
  ON "AskbSourceBinding"("knowledgeCollectionId");

DO $$ BEGIN
  ALTER TABLE "AskbSourceBinding"
  ADD CONSTRAINT "AskbSourceBinding_knowledgeCollectionId_fkey"
  FOREIGN KEY ("knowledgeCollectionId")
  REFERENCES "AskbKnowledgeCollection"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

