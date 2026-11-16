-- Experiment Landing durable store (multi-instance safe)

CREATE TABLE IF NOT EXISTS "gentic_studio"."experiment_landings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "founderUserId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'scaffolding',
    "appUrl" TEXT,
    "repoUrl" TEXT,
    "vercelProjectId" TEXT,
    "agentId" TEXT,
    "runId" TEXT,
    "errorMessage" TEXT,
    "buildComplete" BOOLEAN NOT NULL DEFAULT false,
    "armsJson" JSONB NOT NULL DEFAULT '[]',
    "briefJson" JSONB NOT NULL,
    "scaffoldSummary" JSONB,
    "lastPromptPreview" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "experiment_landings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "experiment_landings_slug_key"
  ON "gentic_studio"."experiment_landings"("slug");

CREATE INDEX IF NOT EXISTS "experiment_landings_tenantId_founderUserId_idx"
  ON "gentic_studio"."experiment_landings"("tenantId", "founderUserId");

CREATE INDEX IF NOT EXISTS "experiment_landings_tenantId_status_idx"
  ON "gentic_studio"."experiment_landings"("tenantId", "status");
