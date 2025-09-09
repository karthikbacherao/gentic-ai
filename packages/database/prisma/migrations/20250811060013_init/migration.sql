-- CreateEnum
CREATE TYPE "public"."WorkflowStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'PAUSED');

-- CreateEnum
CREATE TYPE "public"."WorkflowStepStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "public"."WorkflowUpdateType" AS ENUM ('INFO', 'SUCCESS', 'WARNING', 'ERROR', 'PROGRESS', 'DEBUG');

-- CreateTable
CREATE TABLE "public"."Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    "refresh_token_expires_in" INTEGER,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "stripeCustomerId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "credits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Customers" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "websiteId" TEXT,
    "stripeCustomerId" TEXT,
    "subscribed" BOOLEAN NOT NULL DEFAULT false,
    "credits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "public"."Task" (
    "id" TEXT NOT NULL,
    "parentTaskId" TEXT,
    "userId" TEXT NOT NULL DEFAULT 'clxwy0kqc0016m3wsnaf8lma6',
    "task" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "node" TEXT NOT NULL DEFAULT 'Super',
    "model" TEXT NOT NULL,
    "ctxRef" TEXT NOT NULL DEFAULT '{ctxLink: null, msgLink: null}',
    "result" TEXT,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3),

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TaskBilling" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "tokenInput" INTEGER NOT NULL,
    "tokenOutput" INTEGER NOT NULL,
    "tokenTotal" INTEGER NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "parameters" JSONB,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskBilling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Config" (
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "public"."Files" (
    "fileId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileService" TEXT NOT NULL,
    "collection" TEXT NOT NULL,
    "createdOn" TIMESTAMP(3) NOT NULL,
    "updatedOn" TIMESTAMP(3) NOT NULL,
    "ownerId" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "ownerEmail" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Files_pkey" PRIMARY KEY ("fileId")
);

-- CreateTable
CREATE TABLE "public"."ApiKey" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Agent" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "capabilities" TEXT[],
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AgentTask" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "result" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgentTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserSettings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ServiceToken" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "service" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "clientSecret" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "accessToken" TEXT,
    "accessTokenExpiry" TIMESTAMP(3),
    "scopes" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Workflow" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "public"."WorkflowStatus" NOT NULL DEFAULT 'PENDING',
    "type" TEXT NOT NULL,
    "config" JSONB,
    "result" JSONB,
    "metadata" JSONB,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "totalDuration" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workflow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WorkflowStep" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "public"."WorkflowStepStatus" NOT NULL DEFAULT 'PENDING',
    "startTime" TIMESTAMP(3),
    "endTime" TIMESTAMP(3),
    "duration" INTEGER,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "result" JSONB,
    "error" TEXT,
    "metadata" JSONB,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkflowStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WorkflowUpdate" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "stepId" TEXT,
    "userId" TEXT NOT NULL,
    "type" "public"."WorkflowUpdateType" NOT NULL,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkflowUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TESTCustomer" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TESTCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TESTProduct" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DOUBLE PRECISION NOT NULL,
    "sku" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TESTProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TESTTransaction" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TESTTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TESTCustomerReview" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TESTCustomerReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."BearerToken" (
    "token" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BearerToken_pkey" PRIMARY KEY ("token")
);

-- CreateTable
CREATE TABLE "public"."WAAgent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "configuration" JSONB NOT NULL,
    "knowledgeSourceIds" TEXT[],
    "workflowIds" TEXT[],
    "deploymentSettings" JSONB NOT NULL,
    "performanceMetrics" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAAgent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAKnowledgeSource" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "source" JSONB NOT NULL,
    "metadata" JSONB NOT NULL,
    "indexing" JSONB NOT NULL,
    "accessControl" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAKnowledgeSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAConversation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "visitorUserId" TEXT,
    "visitorInfo" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "messages" JSONB[],
    "metadata" JSONB NOT NULL,
    "tags" TEXT[],
    "intent" TEXT NOT NULL,
    "sentiment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAWorkflow" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "triggers" JSONB[],
    "steps" JSONB[],
    "conditions" JSONB[],
    "actions" JSONB[],
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAWorkflow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAAnalytics" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "agentId" TEXT,
    "conversationId" TEXT,
    "metricType" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "metricValue" DOUBLE PRECISION NOT NULL,
    "metricUnit" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dimensions" JSONB NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAAnalytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WARole" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "permissions" TEXT[],
    "userCount" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WARole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAPermission" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAUserRole" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "assignedBy" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WAUserRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WACompany" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "domain" TEXT,
    "logo" TEXT,
    "settings" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT NOT NULL,

    CONSTRAINT "WACompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WAUser" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'user',
    "status" TEXT NOT NULL DEFAULT 'active',
    "department" TEXT,
    "avatar" TEXT,
    "preferences" JSONB NOT NULL,
    "lastLogin" TIMESTAMP(3),
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT NOT NULL,

    CONSTRAINT "WAUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_AgentKnowledgeSources" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AgentKnowledgeSources_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "public"."_AgentWorkflows" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AgentWorkflows_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "public"."Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "public"."Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "public"."Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_stripeCustomerId_key" ON "public"."User"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Customers_stripeCustomerId_key" ON "public"."Customers"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "public"."VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "public"."VerificationToken"("identifier", "token");

-- CreateIndex
CREATE INDEX "TaskBilling_taskId_idx" ON "public"."TaskBilling"("taskId");

-- CreateIndex
CREATE INDEX "TaskBilling_userId_idx" ON "public"."TaskBilling"("userId");

-- CreateIndex
CREATE INDEX "TaskBilling_tenantId_idx" ON "public"."TaskBilling"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Config_tenantId_userId_key_key" ON "public"."Config"("tenantId", "userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Files_fileId_key" ON "public"."Files"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_key_key" ON "public"."ApiKey"("key");

-- CreateIndex
CREATE INDEX "UserSettings_userId_idx" ON "public"."UserSettings"("userId");

-- CreateIndex
CREATE INDEX "UserSettings_tenantId_idx" ON "public"."UserSettings"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_tenantId_userId_key_key" ON "public"."UserSettings"("tenantId", "userId", "key");

-- CreateIndex
CREATE INDEX "ServiceToken_tenantId_idx" ON "public"."ServiceToken"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceToken_tenantId_userId_service_key" ON "public"."ServiceToken"("tenantId", "userId", "service");

-- CreateIndex
CREATE INDEX "Workflow_tenantId_idx" ON "public"."Workflow"("tenantId");

-- CreateIndex
CREATE INDEX "Workflow_userId_idx" ON "public"."Workflow"("userId");

-- CreateIndex
CREATE INDEX "Workflow_status_idx" ON "public"."Workflow"("status");

-- CreateIndex
CREATE INDEX "Workflow_type_idx" ON "public"."Workflow"("type");

-- CreateIndex
CREATE INDEX "Workflow_startTime_idx" ON "public"."Workflow"("startTime");

-- CreateIndex
CREATE INDEX "WorkflowStep_workflowId_idx" ON "public"."WorkflowStep"("workflowId");

-- CreateIndex
CREATE INDEX "WorkflowStep_stepId_idx" ON "public"."WorkflowStep"("stepId");

-- CreateIndex
CREATE INDEX "WorkflowStep_status_idx" ON "public"."WorkflowStep"("status");

-- CreateIndex
CREATE INDEX "WorkflowStep_order_idx" ON "public"."WorkflowStep"("order");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_workflowId_idx" ON "public"."WorkflowUpdate"("workflowId");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_stepId_idx" ON "public"."WorkflowUpdate"("stepId");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_type_idx" ON "public"."WorkflowUpdate"("type");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_timestamp_idx" ON "public"."WorkflowUpdate"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "TESTCustomer_email_key" ON "public"."TESTCustomer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "TESTProduct_sku_key" ON "public"."TESTProduct"("sku");

-- CreateIndex
CREATE INDEX "WAAgent_tenantId_idx" ON "public"."WAAgent"("tenantId");

-- CreateIndex
CREATE INDEX "WAAgent_userId_idx" ON "public"."WAAgent"("userId");

-- CreateIndex
CREATE INDEX "WAAgent_status_idx" ON "public"."WAAgent"("status");

-- CreateIndex
CREATE INDEX "WAAgent_type_idx" ON "public"."WAAgent"("type");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_tenantId_idx" ON "public"."WAKnowledgeSource"("tenantId");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_userId_idx" ON "public"."WAKnowledgeSource"("userId");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_status_idx" ON "public"."WAKnowledgeSource"("status");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_type_idx" ON "public"."WAKnowledgeSource"("type");

-- CreateIndex
CREATE INDEX "WAConversation_tenantId_idx" ON "public"."WAConversation"("tenantId");

-- CreateIndex
CREATE INDEX "WAConversation_userId_idx" ON "public"."WAConversation"("userId");

-- CreateIndex
CREATE INDEX "WAConversation_agentId_idx" ON "public"."WAConversation"("agentId");

-- CreateIndex
CREATE INDEX "WAConversation_status_idx" ON "public"."WAConversation"("status");

-- CreateIndex
CREATE INDEX "WAConversation_sessionId_idx" ON "public"."WAConversation"("sessionId");

-- CreateIndex
CREATE INDEX "WAWorkflow_tenantId_idx" ON "public"."WAWorkflow"("tenantId");

-- CreateIndex
CREATE INDEX "WAWorkflow_userId_idx" ON "public"."WAWorkflow"("userId");

-- CreateIndex
CREATE INDEX "WAWorkflow_status_idx" ON "public"."WAWorkflow"("status");

-- CreateIndex
CREATE INDEX "WAWorkflow_type_idx" ON "public"."WAWorkflow"("type");

-- CreateIndex
CREATE INDEX "WAAnalytics_tenantId_idx" ON "public"."WAAnalytics"("tenantId");

-- CreateIndex
CREATE INDEX "WAAnalytics_userId_idx" ON "public"."WAAnalytics"("userId");

-- CreateIndex
CREATE INDEX "WAAnalytics_agentId_idx" ON "public"."WAAnalytics"("agentId");

-- CreateIndex
CREATE INDEX "WAAnalytics_conversationId_idx" ON "public"."WAAnalytics"("conversationId");

-- CreateIndex
CREATE INDEX "WAAnalytics_metricType_idx" ON "public"."WAAnalytics"("metricType");

-- CreateIndex
CREATE INDEX "WAAnalytics_timestamp_idx" ON "public"."WAAnalytics"("timestamp");

-- CreateIndex
CREATE INDEX "WARole_tenantId_idx" ON "public"."WARole"("tenantId");

-- CreateIndex
CREATE INDEX "WARole_userId_idx" ON "public"."WARole"("userId");

-- CreateIndex
CREATE INDEX "WARole_isSystem_idx" ON "public"."WARole"("isSystem");

-- CreateIndex
CREATE INDEX "WAPermission_tenantId_idx" ON "public"."WAPermission"("tenantId");

-- CreateIndex
CREATE INDEX "WAPermission_userId_idx" ON "public"."WAPermission"("userId");

-- CreateIndex
CREATE INDEX "WAPermission_category_idx" ON "public"."WAPermission"("category");

-- CreateIndex
CREATE INDEX "WAPermission_resource_idx" ON "public"."WAPermission"("resource");

-- CreateIndex
CREATE INDEX "WAPermission_action_idx" ON "public"."WAPermission"("action");

-- CreateIndex
CREATE INDEX "WAUserRole_tenantId_idx" ON "public"."WAUserRole"("tenantId");

-- CreateIndex
CREATE INDEX "WAUserRole_userId_idx" ON "public"."WAUserRole"("userId");

-- CreateIndex
CREATE INDEX "WAUserRole_roleId_idx" ON "public"."WAUserRole"("roleId");

-- CreateIndex
CREATE INDEX "WAUserRole_isActive_idx" ON "public"."WAUserRole"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "WACompany_tenantId_key" ON "public"."WACompany"("tenantId");

-- CreateIndex
CREATE INDEX "WACompany_tenantId_idx" ON "public"."WACompany"("tenantId");

-- CreateIndex
CREATE INDEX "WACompany_status_idx" ON "public"."WACompany"("status");

-- CreateIndex
CREATE INDEX "WAUser_tenantId_idx" ON "public"."WAUser"("tenantId");

-- CreateIndex
CREATE INDEX "WAUser_userId_idx" ON "public"."WAUser"("userId");

-- CreateIndex
CREATE INDEX "WAUser_role_idx" ON "public"."WAUser"("role");

-- CreateIndex
CREATE INDEX "WAUser_status_idx" ON "public"."WAUser"("status");

-- CreateIndex
CREATE UNIQUE INDEX "WAUser_tenantId_userId_key" ON "public"."WAUser"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "_AgentKnowledgeSources_B_index" ON "public"."_AgentKnowledgeSources"("B");

-- CreateIndex
CREATE INDEX "_AgentWorkflows_B_index" ON "public"."_AgentWorkflows"("B");

-- AddForeignKey
ALTER TABLE "public"."Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Task" ADD CONSTRAINT "Task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TaskBilling" ADD CONSTRAINT "TaskBilling_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "public"."Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TaskBilling" ADD CONSTRAINT "TaskBilling_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Config" ADD CONSTRAINT "Config_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Files" ADD CONSTRAINT "Files_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ApiKey" ADD CONSTRAINT "ApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Agent" ADD CONSTRAINT "Agent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AgentTask" ADD CONSTRAINT "AgentTask_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AgentTask" ADD CONSTRAINT "AgentTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workflow" ADD CONSTRAINT "Workflow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkflowStep" ADD CONSTRAINT "WorkflowStep_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "public"."Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkflowStep" ADD CONSTRAINT "WorkflowStep_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "public"."Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "public"."WorkflowStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TESTTransaction" ADD CONSTRAINT "TESTTransaction_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "public"."TESTCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TESTTransaction" ADD CONSTRAINT "TESTTransaction_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."TESTProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TESTCustomerReview" ADD CONSTRAINT "TESTCustomerReview_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "public"."TESTCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TESTCustomerReview" ADD CONSTRAINT "TESTCustomerReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."TESTProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAgent" ADD CONSTRAINT "WAAgent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAgent" ADD CONSTRAINT "WAAgent_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAKnowledgeSource" ADD CONSTRAINT "WAKnowledgeSource_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAKnowledgeSource" ADD CONSTRAINT "WAKnowledgeSource_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAConversation" ADD CONSTRAINT "WAConversation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAConversation" ADD CONSTRAINT "WAConversation_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAConversation" ADD CONSTRAINT "WAConversation_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."WAAgent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAWorkflow" ADD CONSTRAINT "WAWorkflow_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAWorkflow" ADD CONSTRAINT "WAWorkflow_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAnalytics" ADD CONSTRAINT "WAAnalytics_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAnalytics" ADD CONSTRAINT "WAAnalytics_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAnalytics" ADD CONSTRAINT "WAAnalytics_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "public"."WAAgent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAAnalytics" ADD CONSTRAINT "WAAnalytics_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."WAConversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WARole" ADD CONSTRAINT "WARole_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WARole" ADD CONSTRAINT "WARole_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAPermission" ADD CONSTRAINT "WAPermission_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAPermission" ADD CONSTRAINT "WAPermission_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAUserRole" ADD CONSTRAINT "WAUserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "public"."WARole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAUserRole" ADD CONSTRAINT "WAUserRole_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "public"."WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAUserRole" ADD CONSTRAINT "WAUserRole_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WAUser" ADD CONSTRAINT "WAUser_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "public"."WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_AgentKnowledgeSources" ADD CONSTRAINT "_AgentKnowledgeSources_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."WAAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_AgentKnowledgeSources" ADD CONSTRAINT "_AgentKnowledgeSources_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."WAKnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_AgentWorkflows" ADD CONSTRAINT "_AgentWorkflows_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."WAAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_AgentWorkflows" ADD CONSTRAINT "_AgentWorkflows_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."WAWorkflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
