-- CreateTable
CREATE TABLE "AskbAgentActivityLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "sessionId" TEXT,
    "eventType" TEXT NOT NULL,
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbAgentActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbAgentSchedulerLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "scheduleType" TEXT,
    "status" TEXT NOT NULL,
    "runAt" TIMESTAMP(3),
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbAgentSchedulerLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AskbAgentActivityLog_tenantId_idx" ON "AskbAgentActivityLog"("tenantId");

-- CreateIndex
CREATE INDEX "AskbAgentActivityLog_userId_idx" ON "AskbAgentActivityLog"("userId");

-- CreateIndex
CREATE INDEX "AskbAgentActivityLog_agentId_idx" ON "AskbAgentActivityLog"("agentId");

-- CreateIndex
CREATE INDEX "AskbAgentActivityLog_eventType_idx" ON "AskbAgentActivityLog"("eventType");

-- CreateIndex
CREATE INDEX "AskbAgentActivityLog_createdAt_idx" ON "AskbAgentActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_tenantId_idx" ON "AskbAgentSchedulerLog"("tenantId");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_userId_idx" ON "AskbAgentSchedulerLog"("userId");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_agentId_idx" ON "AskbAgentSchedulerLog"("agentId");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_status_idx" ON "AskbAgentSchedulerLog"("status");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_runAt_idx" ON "AskbAgentSchedulerLog"("runAt");

-- CreateIndex
CREATE INDEX "AskbAgentSchedulerLog_createdAt_idx" ON "AskbAgentSchedulerLog"("createdAt");
