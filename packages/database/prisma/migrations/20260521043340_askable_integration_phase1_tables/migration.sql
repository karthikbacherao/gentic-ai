-- CreateEnum
CREATE TYPE "IntegrationAuthType" AS ENUM ('API_KEY', 'OAUTH', 'SMTP', 'SERVICE_ACCOUNT');

-- CreateEnum
CREATE TYPE "IntegrationConnectionStatus" AS ENUM ('ACTIVE', 'SOFT_DELETED');

-- CreateEnum
CREATE TYPE "IntegrationChangelogSource" AS ENUM ('PULL', 'MANUAL', 'WEBHOOK');

-- CreateEnum
CREATE TYPE "IntegrationChangelogChangeType" AS ENUM ('UPSERT', 'TOMBSTONE');

-- CreateEnum
CREATE TYPE "IntegrationAuditOutcome" AS ENUM ('SUCCESS', 'FAILURE');

-- CreateEnum
CREATE TYPE "IntegrationSecretBackend" AS ENUM ('GCP_SECRET_MANAGER', 'SUPABASE_VAULT');

-- CreateTable
CREATE TABLE "askable_integration_connections" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vendor" TEXT NOT NULL,
    "displayName" TEXT,
    "authType" "IntegrationAuthType" NOT NULL DEFAULT 'API_KEY',
    "secretBackend" "IntegrationSecretBackend" NOT NULL DEFAULT 'GCP_SECRET_MANAGER',
    "secretResourceName" TEXT NOT NULL,
    "secretVersion" TEXT NOT NULL DEFAULT 'latest',
    "keyFingerprintSuffix" VARCHAR(16),
    "oauthIssuer" TEXT,
    "oauthClientRef" TEXT,
    "webhookSubscriptionId" TEXT,
    "status" "IntegrationConnectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_integration_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "askable_integration_profiles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "cron" TEXT,
    "timeZone" TEXT DEFAULT 'UTC',
    "dedupeKeyTemplate" TEXT,
    "profileContentHash" TEXT NOT NULL,
    "connectorVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_integration_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "askable_integration_profile_op_configs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "opId" TEXT NOT NULL,
    "fieldMap" JSONB NOT NULL,
    "filters" JSONB,
    "writeAllowlist" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_integration_profile_op_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "askable_integration_sync_states" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "opId" TEXT NOT NULL,
    "cursor" TEXT,
    "updatedSince" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" VARCHAR(1024),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_integration_sync_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "askable_integration_changelog_facts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "opId" TEXT NOT NULL,
    "source" "IntegrationChangelogSource" NOT NULL,
    "externalId" TEXT NOT NULL,
    "changeType" "IntegrationChangelogChangeType" NOT NULL,
    "profileContentHash" TEXT NOT NULL,
    "payloadFingerprint" VARCHAR(128),
    "changelogBatchId" TEXT,
    "ingestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "askable_integration_changelog_facts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "askable_integration_audit_events" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "opId" TEXT NOT NULL,
    "capabilityTier" INTEGER,
    "outcome" "IntegrationAuditOutcome" NOT NULL,
    "latencyMs" INTEGER NOT NULL,
    "correlationId" TEXT,
    "wmInstanceId" TEXT,
    "wmStepId" TEXT,
    "httpStatus" INTEGER,
    "vendorErrorCode" VARCHAR(64),
    "recordCount" INTEGER,
    "changelogBatchId" TEXT,
    "errorClass" VARCHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "askable_integration_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "askable_integration_connections_tenantId_status_idx" ON "askable_integration_connections"("tenantId", "status");

-- CreateIndex
CREATE INDEX "askable_integration_connections_tenantId_vendor_idx" ON "askable_integration_connections"("tenantId", "vendor");

-- CreateIndex
CREATE UNIQUE INDEX "askable_integration_profiles_connectionId_key" ON "askable_integration_profiles"("connectionId");

-- CreateIndex
CREATE INDEX "askable_integration_profiles_tenantId_idx" ON "askable_integration_profiles"("tenantId");

-- CreateIndex
CREATE INDEX "askable_integration_profile_op_configs_tenantId_connectionI_idx" ON "askable_integration_profile_op_configs"("tenantId", "connectionId", "opId");

-- CreateIndex
CREATE UNIQUE INDEX "askable_integration_profile_op_configs_profileId_opId_key" ON "askable_integration_profile_op_configs"("profileId", "opId");

-- CreateIndex
CREATE INDEX "askable_integration_sync_states_tenantId_connectionId_idx" ON "askable_integration_sync_states"("tenantId", "connectionId");

-- CreateIndex
CREATE UNIQUE INDEX "askable_integration_sync_states_connectionId_opId_key" ON "askable_integration_sync_states"("connectionId", "opId");

-- CreateIndex
CREATE INDEX "askable_integration_changelog_facts_tenantId_connectionId_o_idx" ON "askable_integration_changelog_facts"("tenantId", "connectionId", "opId", "ingestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "askable_integration_changelog_facts_tenantId_connectionId_e_key" ON "askable_integration_changelog_facts"("tenantId", "connectionId", "externalId", "changeType");

-- CreateIndex
CREATE INDEX "askable_integration_audit_events_tenantId_connectionId_crea_idx" ON "askable_integration_audit_events"("tenantId", "connectionId", "createdAt");

-- CreateIndex
CREATE INDEX "askable_integration_audit_events_tenantId_opId_outcome_crea_idx" ON "askable_integration_audit_events"("tenantId", "opId", "outcome", "createdAt");

-- CreateIndex
CREATE INDEX "askable_integration_audit_events_correlationId_idx" ON "askable_integration_audit_events"("correlationId");

-- AddForeignKey
ALTER TABLE "askable_integration_profiles" ADD CONSTRAINT "askable_integration_profiles_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "askable_integration_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "askable_integration_profile_op_configs" ADD CONSTRAINT "askable_integration_profile_op_configs_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "askable_integration_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "askable_integration_sync_states" ADD CONSTRAINT "askable_integration_sync_states_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "askable_integration_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "askable_integration_changelog_facts" ADD CONSTRAINT "askable_integration_changelog_facts_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "askable_integration_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "askable_integration_audit_events" ADD CONSTRAINT "askable_integration_audit_events_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "askable_integration_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
