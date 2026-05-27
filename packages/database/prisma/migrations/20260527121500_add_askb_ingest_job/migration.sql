-- I4: Durable ingest job store for file/page/crawl orchestration.

DO $$ BEGIN
  CREATE TYPE "AskbIngestJobType" AS ENUM ('INGEST_FILE', 'INGEST_PAGE', 'INGEST_SITE_CRAWL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "AskbIngestJobStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AskbIngestJob" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "jobType" "AskbIngestJobType" NOT NULL,
  "status" "AskbIngestJobStatus" NOT NULL DEFAULT 'PENDING',
  "parentJobId" TEXT,
  "correlationId" TEXT NOT NULL,
  "idempotencyKey" TEXT,
  "sourceBindingId" TEXT,
  "ingestArtifactId" TEXT,
  "payload" JSONB,
  "errorMessage" VARCHAR(2048),
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AskbIngestJob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "askb_ingest_job_tenant_idempotency"
  ON "AskbIngestJob"("tenantId", "idempotencyKey");
CREATE INDEX IF NOT EXISTS "AskbIngestJob_tenantId_status_idx"
  ON "AskbIngestJob"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "AskbIngestJob_tenantId_jobType_idx"
  ON "AskbIngestJob"("tenantId", "jobType");
CREATE INDEX IF NOT EXISTS "AskbIngestJob_parentJobId_idx"
  ON "AskbIngestJob"("parentJobId");
CREATE INDEX IF NOT EXISTS "AskbIngestJob_correlationId_idx"
  ON "AskbIngestJob"("correlationId");

DO $$ BEGIN
  ALTER TABLE "AskbIngestJob"
  ADD CONSTRAINT "AskbIngestJob_parentJobId_fkey"
  FOREIGN KEY ("parentJobId") REFERENCES "AskbIngestJob"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestJob"
  ADD CONSTRAINT "AskbIngestJob_sourceBindingId_fkey"
  FOREIGN KEY ("sourceBindingId") REFERENCES "AskbSourceBinding"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AskbIngestJob"
  ADD CONSTRAINT "AskbIngestJob_ingestArtifactId_fkey"
  FOREIGN KEY ("ingestArtifactId") REFERENCES "AskbIngestArtifact"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
