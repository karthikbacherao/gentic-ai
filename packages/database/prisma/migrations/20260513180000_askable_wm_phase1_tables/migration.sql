-- Askable Workflow Manager Phase 1 durable store (W1).
-- See: Askable-Workflow-Manager-Design-Specification.md

CREATE TYPE "AskableWmWorkflowClass" AS ENUM ('SYSTEM', 'TENANT');

CREATE TYPE "AskableWmDefinitionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'DEPRECATED');

CREATE TYPE "AskableWmInstanceStatus" AS ENUM (
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'INTERRUPTED',
  'COMPENSATING',
  'AWAITING_HUMAN',
  'PAUSED'
);

CREATE TABLE "askable_wm_definitions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "definitionKey" TEXT NOT NULL,
    "definitionVersion" TEXT NOT NULL,
    "workflowClass" "AskableWmWorkflowClass" NOT NULL DEFAULT 'TENANT',
    "sourceMarkdown" TEXT,
    "sourceArtifactRef" TEXT,
    "compiledGraphJson" JSONB,
    "policySnapshotHash" TEXT NOT NULL DEFAULT '',
    "status" "AskableWmDefinitionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_wm_definitions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "askable_wm_def_tenant_key_version" ON "askable_wm_definitions" ("tenantId", "definitionKey", "definitionVersion");

CREATE INDEX "askable_wm_definitions_tenantId_definitionKey_idx" ON "askable_wm_definitions" ("tenantId", "definitionKey");

CREATE TABLE "askable_wm_instances" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "definitionKey" TEXT NOT NULL,
    "definitionVersion" TEXT NOT NULL,
    "status" "AskableWmInstanceStatus" NOT NULL DEFAULT 'PENDING',
    "currentStepId" TEXT,
    "inputPayloadRef" TEXT,
    "inputPayloadJson" JSONB,
    "correlationId" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "askable_wm_instances_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "askable_wm_instances_tenantId_status_idx" ON "askable_wm_instances" ("tenantId", "status");

CREATE INDEX "askable_wm_instances_tenantId_definitionKey_definitionVersion_idx" ON "askable_wm_instances" ("tenantId", "definitionKey", "definitionVersion");

CREATE INDEX "askable_wm_instances_correlationId_idx" ON "askable_wm_instances" ("correlationId");

CREATE INDEX "askable_wm_instances_tenantId_idempotencyKey_idx" ON "askable_wm_instances" ("tenantId", "idempotencyKey");

ALTER TABLE "askable_wm_instances"
ADD CONSTRAINT "askable_wm_instances_tenantId_definitionKey_definitionVersion_fkey"
FOREIGN KEY ("tenantId", "definitionKey", "definitionVersion")
REFERENCES "askable_wm_definitions" ("tenantId", "definitionKey", "definitionVersion")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "askable_wm_transitions" (
    "id" TEXT NOT NULL,
    "instanceId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "stepId" TEXT,
    "shardId" TEXT,
    "payloadJson" JSONB,
    "actorType" TEXT NOT NULL,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "askable_wm_transitions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "askable_wm_transition_instance_seq" ON "askable_wm_transitions" ("instanceId", "seq");

CREATE INDEX "askable_wm_transitions_instanceId_createdAt_idx" ON "askable_wm_transitions" ("instanceId", "createdAt");

ALTER TABLE "askable_wm_transitions"
ADD CONSTRAINT "askable_wm_transitions_instanceId_fkey"
FOREIGN KEY ("instanceId") REFERENCES "askable_wm_instances" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
