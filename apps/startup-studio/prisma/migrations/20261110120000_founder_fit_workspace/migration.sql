-- Founder Fit dashboard: auth users/sessions + stage progress/artifacts/uploads + workspace memory.

CREATE TABLE "gentic_startup_studio"."users" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'founder',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userPk" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."founder_stage_progress" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "currentStep" TEXT,
    "currentScreen" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founder_stage_progress_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."founder_stage_artifact" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "artifactKey" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),

    CONSTRAINT "founder_stage_artifact_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."founder_upload" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "parseStatus" TEXT NOT NULL DEFAULT 'pending',
    "parseJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founder_upload_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."founder_workspace_fact" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "factKey" TEXT NOT NULL,
    "namespace" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "sourceArtifactKey" TEXT,
    "sourceVersion" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founder_workspace_fact_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_startup_studio"."founder_workspace_event" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founder_workspace_event_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_tenantId_email_key" ON "gentic_startup_studio"."users"("tenantId", "email");
CREATE UNIQUE INDEX "users_tenantId_userId_key" ON "gentic_startup_studio"."users"("tenantId", "userId");
CREATE INDEX "users_tenantId_idx" ON "gentic_startup_studio"."users"("tenantId");

CREATE UNIQUE INDEX "sessions_token_key" ON "gentic_startup_studio"."sessions"("token");
CREATE INDEX "sessions_tenantId_userId_idx" ON "gentic_startup_studio"."sessions"("tenantId", "userId");

CREATE UNIQUE INDEX "founder_stage_progress_tenantId_userId_stageId_key" ON "gentic_startup_studio"."founder_stage_progress"("tenantId", "userId", "stageId");
CREATE INDEX "founder_stage_progress_tenantId_userId_idx" ON "gentic_startup_studio"."founder_stage_progress"("tenantId", "userId");

CREATE INDEX "founder_stage_artifact_tenantId_userId_artifactKey_idx" ON "gentic_startup_studio"."founder_stage_artifact"("tenantId", "userId", "artifactKey");
CREATE INDEX "founder_stage_artifact_tenantId_userId_stageId_status_idx" ON "gentic_startup_studio"."founder_stage_artifact"("tenantId", "userId", "stageId", "status");

CREATE INDEX "founder_upload_tenantId_userId_idx" ON "gentic_startup_studio"."founder_upload"("tenantId", "userId");

CREATE UNIQUE INDEX "founder_workspace_fact_tenantId_userId_factKey_key" ON "gentic_startup_studio"."founder_workspace_fact"("tenantId", "userId", "factKey");
CREATE INDEX "founder_workspace_fact_tenantId_userId_namespace_idx" ON "gentic_startup_studio"."founder_workspace_fact"("tenantId", "userId", "namespace");
CREATE INDEX "founder_workspace_fact_tenantId_userId_status_idx" ON "gentic_startup_studio"."founder_workspace_fact"("tenantId", "userId", "status");

CREATE INDEX "founder_workspace_event_tenantId_userId_createdAt_idx" ON "gentic_startup_studio"."founder_workspace_event"("tenantId", "userId", "createdAt");
CREATE INDEX "founder_workspace_event_tenantId_userId_eventType_idx" ON "gentic_startup_studio"."founder_workspace_event"("tenantId", "userId", "eventType");

ALTER TABLE "gentic_startup_studio"."sessions" ADD CONSTRAINT "sessions_userPk_fkey" FOREIGN KEY ("userPk") REFERENCES "gentic_startup_studio"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
