-- CreateTable
CREATE TABLE "gentic_startup_studio"."ideation_research_job" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "externalId" TEXT,
    "parentExternalId" TEXT,
    "lastEventId" TEXT,
    "taskSnapshot" JSONB NOT NULL,
    "researchBrief" TEXT NOT NULL,
    "planText" TEXT,
    "reportText" TEXT,
    "reportCitations" JSONB,
    "providerMeta" JSONB,
    "extractedIdeaIds" JSONB NOT NULL DEFAULT '[]',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ideation_research_job_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ideation_research_job_tenantId_userId_status_idx" ON "gentic_startup_studio"."ideation_research_job"("tenantId", "userId", "status");

-- CreateIndex
CREATE INDEX "ideation_research_job_tenantId_userId_createdAt_idx" ON "gentic_startup_studio"."ideation_research_job"("tenantId", "userId", "createdAt");
