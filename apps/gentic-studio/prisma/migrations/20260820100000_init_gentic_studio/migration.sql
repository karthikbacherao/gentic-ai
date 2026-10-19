-- Isolate Gentic Studio from other apps on a shared Postgres instance.
CREATE SCHEMA IF NOT EXISTS "gentic_studio";

CREATE TABLE "gentic_studio"."projects" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "pitch" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "githubRepo" TEXT,
    "githubUrl" TEXT,
    "pgSchema" TEXT NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'intake',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "platformAccessToken" TEXT,
    "platformTenantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_studio"."answers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "choiceId" TEXT,
    "freeText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "answers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_studio"."artifacts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "commitSha" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "artifacts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_studio"."agent_runs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "cursorAgentId" TEXT,
    "runId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "promptHash" TEXT,
    "error" TEXT,
    "prUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_studio"."build_tasks" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "taskKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "ownerAgent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "agentRunId" TEXT,
    "prUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "build_tasks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "projects_tenantId_slug_key" ON "gentic_studio"."projects"("tenantId", "slug");
CREATE INDEX "projects_tenantId_userId_idx" ON "gentic_studio"."projects"("tenantId", "userId");

CREATE INDEX "answers_tenantId_projectId_idx" ON "gentic_studio"."answers"("tenantId", "projectId");

CREATE INDEX "artifacts_tenantId_projectId_kind_idx" ON "gentic_studio"."artifacts"("tenantId", "projectId", "kind");

CREATE INDEX "agent_runs_tenantId_projectId_stage_idx" ON "gentic_studio"."agent_runs"("tenantId", "projectId", "stage");

CREATE UNIQUE INDEX "build_tasks_projectId_taskKey_key" ON "gentic_studio"."build_tasks"("projectId", "taskKey");
CREATE INDEX "build_tasks_tenantId_projectId_idx" ON "gentic_studio"."build_tasks"("tenantId", "projectId");

ALTER TABLE "gentic_studio"."answers" ADD CONSTRAINT "answers_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gentic_studio"."artifacts" ADD CONSTRAINT "artifacts_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gentic_studio"."agent_runs" ADD CONSTRAINT "agent_runs_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gentic_studio"."build_tasks" ADD CONSTRAINT "build_tasks_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "gentic_studio"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
