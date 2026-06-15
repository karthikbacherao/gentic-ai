-- CreateTable
CREATE TABLE "AskbTaskSchedule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "agentId" TEXT,
    "workflowDefinitionKey" TEXT NOT NULL,
    "workflowDefinitionVersion" TEXT NOT NULL,
    "scheduleKind" TEXT NOT NULL,
    "cronExpression" TEXT,
    "runAt" TIMESTAMP(3),
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "payloadJson" JSONB,
    "taskDescription" VARCHAR(2048),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "nextRunAt" TIMESTAMP(3),
    "lastRunAt" TIMESTAMP(3),
    "lastRunInstanceId" TEXT,
    "idempotencyKeyTemplate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbTaskSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AskbTaskSchedule_tenantId_status_idx" ON "AskbTaskSchedule"("tenantId", "status");

-- CreateIndex
CREATE INDEX "AskbTaskSchedule_tenantId_agentId_idx" ON "AskbTaskSchedule"("tenantId", "agentId");

-- CreateIndex
CREATE INDEX "AskbTaskSchedule_nextRunAt_status_idx" ON "AskbTaskSchedule"("nextRunAt", "status");
