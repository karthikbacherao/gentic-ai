-- Recursive Self Improvement (RSI) fields + feature backlog + release tracking

ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "recursiveSelfImprovement" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiTimezone" TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiReleaseVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiStatus" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiLastError" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiLastRunAt" TIMESTAMP(3);
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "rsiNextRunAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "projects_recursiveSelfImprovement_rsiNextRunAt_idx"
  ON "gentic_studio"."projects"("recursiveSelfImprovement", "rsiNextRunAt");

CREATE TABLE IF NOT EXISTS "gentic_studio"."features" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "featureKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "releaseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "features_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "features_projectId_featureKey_key"
  ON "gentic_studio"."features"("projectId", "featureKey");
CREATE INDEX IF NOT EXISTS "features_tenantId_projectId_status_idx"
  ON "gentic_studio"."features"("tenantId", "projectId", "status");

DO $$ BEGIN
  ALTER TABLE "gentic_studio"."features"
    ADD CONSTRAINT "features_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "gentic_studio"."rsi_releases" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "featureKeys" TEXT NOT NULL DEFAULT '[]',
    "releaseDocPath" TEXT,
    "agentRunId" TEXT,
    "prUrl" TEXT,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rsi_releases_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "rsi_releases_projectId_version_key"
  ON "gentic_studio"."rsi_releases"("projectId", "version");
CREATE INDEX IF NOT EXISTS "rsi_releases_tenantId_projectId_idx"
  ON "gentic_studio"."rsi_releases"("tenantId", "projectId");

DO $$ BEGIN
  ALTER TABLE "gentic_studio"."rsi_releases"
    ADD CONSTRAINT "rsi_releases_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
