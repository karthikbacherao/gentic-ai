-- Isolate LaunchOS / Startup Studio from other apps on a shared Postgres instance.
CREATE SCHEMA IF NOT EXISTS "gentic_startup_studio";

-- Priority-access waitlist + qualifier survey answers for ICP validation.
CREATE TABLE "gentic_startup_studio"."waitlist" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sessionId" TEXT,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "background" TEXT,
    "stage" TEXT,
    "bottleneck" TEXT,
    "surveyCompletedAt" TIMESTAMP(3),
    "source" TEXT DEFAULT 'landing',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "waitlist_pkey" PRIMARY KEY ("id")
);

-- Anonymous funnel events for conversion analytics.
CREATE TABLE "gentic_startup_studio"."events" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sessionId" TEXT,
    "eventType" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "path" TEXT,
    "referrer" TEXT,
    "userAgent" TEXT,
    "properties" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "waitlist_tenantId_email_key" ON "gentic_startup_studio"."waitlist"("tenantId", "email");
CREATE INDEX "waitlist_tenantId_idx" ON "gentic_startup_studio"."waitlist"("tenantId");
CREATE INDEX "waitlist_tenantId_status_idx" ON "gentic_startup_studio"."waitlist"("tenantId", "status");
CREATE INDEX "waitlist_tenantId_sessionId_idx" ON "gentic_startup_studio"."waitlist"("tenantId", "sessionId");
CREATE INDEX "waitlist_createdAt_idx" ON "gentic_startup_studio"."waitlist"("createdAt");

CREATE INDEX "events_tenantId_eventType_idx" ON "gentic_startup_studio"."events"("tenantId", "eventType");
CREATE INDEX "events_tenantId_sessionId_idx" ON "gentic_startup_studio"."events"("tenantId", "sessionId");
CREATE INDEX "events_tenantId_createdAt_idx" ON "gentic_startup_studio"."events"("tenantId", "createdAt");
CREATE INDEX "events_eventName_idx" ON "gentic_startup_studio"."events"("eventName");
