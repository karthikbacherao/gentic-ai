-- AS-PERF-2-5 C1: support getAgentConfigBySiteId(siteId) when siteId is tenantId — filter by status + order by updatedAt
CREATE INDEX "AskbAgent_tenantId_status_updatedAt_idx" ON "AskbAgent"("tenantId", "status", "updatedAt");
