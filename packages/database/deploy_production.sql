-- CreateTable
CREATE TABLE "public"."AskbWidgetAnalyticsEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "askbAgentId" TEXT,
    "sessionId" TEXT,
    "widgetType" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "properties" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbWidgetAnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AskbWidgetAnalyticsEvent_askbAgentId_idx" ON "public"."AskbWidgetAnalyticsEvent"("askbAgentId" ASC);

-- CreateIndex
CREATE INDEX "AskbWidgetAnalyticsEvent_eventType_timestamp_idx" ON "public"."AskbWidgetAnalyticsEvent"("eventType" ASC, "timestamp" ASC);

-- CreateIndex
CREATE INDEX "AskbWidgetAnalyticsEvent_tenantId_idx" ON "public"."AskbWidgetAnalyticsEvent"("tenantId" ASC);

-- CreateIndex
CREATE INDEX "AskbWidgetAnalyticsEvent_userId_idx" ON "public"."AskbWidgetAnalyticsEvent"("userId" ASC);

-- CreateIndex
CREATE INDEX "AskbWidgetAnalyticsEvent_widgetType_timestamp_idx" ON "public"."AskbWidgetAnalyticsEvent"("widgetType" ASC, "timestamp" ASC);

