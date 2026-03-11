-- CreateEnum
CREATE TYPE "WorkflowStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'PAUSED');

-- CreateEnum
CREATE TYPE "WorkflowStepStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "WorkflowUpdateType" AS ENUM ('INFO', 'SUCCESS', 'WARNING', 'ERROR', 'PROGRESS', 'DEBUG');

-- CreateEnum
CREATE TYPE "IndexingStatus" AS ENUM ('DISCOVERED', 'PROCESSING', 'INDEXED', 'ERROR', 'DISABLED');

-- CreateTable
CREATE TABLE "Account" (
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
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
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
CREATE TABLE "Customers" (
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
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "Task" (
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
CREATE TABLE "TaskBilling" (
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
CREATE TABLE "Config" (
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Files" (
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
CREATE TABLE "ApiKey" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agent" (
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
CREATE TABLE "AgentTask" (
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
CREATE TABLE "UserSettings" (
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
CREATE TABLE "ServiceToken" (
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
CREATE TABLE "Workflow" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "WorkflowStatus" NOT NULL DEFAULT 'PENDING',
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
CREATE TABLE "WorkflowStep" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "WorkflowStepStatus" NOT NULL DEFAULT 'PENDING',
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
CREATE TABLE "WorkflowUpdate" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "stepId" TEXT,
    "userId" TEXT NOT NULL,
    "type" "WorkflowUpdateType" NOT NULL,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkflowUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TESTCustomer" (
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
CREATE TABLE "TESTProduct" (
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
CREATE TABLE "TESTTransaction" (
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
CREATE TABLE "TESTCustomerReview" (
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
CREATE TABLE "BearerToken" (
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
CREATE TABLE "WAAgent" (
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
CREATE TABLE "WAKnowledgeSource" (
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
CREATE TABLE "WAConversation" (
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
CREATE TABLE "WAWorkflow" (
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
CREATE TABLE "WAAnalytics" (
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
CREATE TABLE "WARole" (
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
CREATE TABLE "WAPermission" (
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
CREATE TABLE "WAUserRole" (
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
CREATE TABLE "WACompany" (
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
CREATE TABLE "WAUser" (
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
CREATE TABLE "AskbWebsite" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbWebsite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbKnowledgeSource" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Processing',
    "lastIndexed" TIMESTAMP(3),
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "source" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbKnowledgeSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbAgent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "knowledgeSourceIds" TEXT[],
    "configuration" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbAgent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbSettings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbUserRole" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbUserRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbDiscoveredUrl" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "websiteId" TEXT,
    "status" "IndexingStatus" NOT NULL DEFAULT 'DISCOVERED',
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "lastIndexed" TIMESTAMP(3),
    "firstSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeen" TIMESTAMP(3) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbDiscoveredUrl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbDocument" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" DOUBLE PRECISION[],
    "metadata" JSONB,
    "tenantId" TEXT NOT NULL,
    "urlId" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "provider" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Waitlist" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'askable',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Waitlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ask-cd-business-leads" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "criteria" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "industry" TEXT,
    "subIndustry" TEXT,
    "country" TEXT,
    "region" TEXT,
    "city" TEXT,
    "revenueMin" BIGINT,
    "revenueMax" BIGINT,
    "employeeCount" INTEGER,
    "companyEmail" TEXT,
    "companyPhone" TEXT,
    "rawData" JSONB,
    "enrichmentData" JSONB,
    "status" TEXT NOT NULL DEFAULT 'new',
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ask-cd-business-leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ask-cd-person-leads" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessLeadId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "roleTitle" TEXT,
    "seniority" TEXT,
    "department" TEXT,
    "email" TEXT,
    "phoneNumber" TEXT,
    "linkedinUrl" TEXT,
    "twitterHandle" TEXT,
    "relevanceReason" TEXT,
    "rawData" JSONB,
    "status" TEXT NOT NULL DEFAULT 'new',
    "leadScore" INTEGER NOT NULL DEFAULT 0,
    "lastProvider" TEXT,
    "lastProviderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ask-cd-person-leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ask-cd-email-events" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "personLeadId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerEventId" TEXT,
    "messageId" TEXT,
    "campaignId" TEXT,
    "eventType" TEXT NOT NULL,
    "eventAt" TIMESTAMP(3),
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ask-cd-email-events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "templateId" TEXT,
    "configuration" JSONB NOT NULL,
    "knowledgeSourceIds" TEXT[],
    "introductionContent" JSONB,
    "avatarUrl" TEXT,
    "videoUrl" TEXT,
    "brandColors" JSONB,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "allowedDomains" TEXT[],
    "totalSessions" INTEGER NOT NULL DEFAULT 0,
    "completedSessions" INTEGER NOT NULL DEFAULT 0,
    "averageCompletionTime" INTEGER,
    "satisfactionScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgentQuestion" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "placeholder" TEXT,
    "helpText" TEXT,
    "options" JSONB,
    "conditionalRules" JSONB,
    "displayConfig" JSONB,
    "validationRules" JSONB,
    "slotName" TEXT,
    "slotType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgentQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgentSession" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "visitorId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "currentStep" INTEGER NOT NULL DEFAULT 0,
    "userInfo" JSONB,
    "metadata" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "conversationHistory" JSONB,
    "collectedData" JSONB,
    "satisfactionRating" INTEGER,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgentSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgentResponse" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "answerType" TEXT NOT NULL,
    "metadata" JSONB,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "timeToAnswer" INTEGER,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "validationErrors" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgentResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgentAnalytics" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "sessionId" TEXT,
    "metricType" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "metricValue" DOUBLE PRECISION NOT NULL,
    "metricUnit" TEXT,
    "dimensions" JSONB,
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgentAnalytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OBAgentTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "configuration" JSONB NOT NULL,
    "questions" JSONB NOT NULL,
    "displayConfig" JSONB NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "isPremium" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT[],
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OBAgentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_AgentKnowledgeSources" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AgentKnowledgeSources_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_AgentWorkflows" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AgentWorkflows_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_stripeCustomerId_key" ON "User"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Customers_stripeCustomerId_key" ON "Customers"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE INDEX "TaskBilling_taskId_idx" ON "TaskBilling"("taskId");

-- CreateIndex
CREATE INDEX "TaskBilling_userId_idx" ON "TaskBilling"("userId");

-- CreateIndex
CREATE INDEX "TaskBilling_tenantId_idx" ON "TaskBilling"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Config_tenantId_userId_key_key" ON "Config"("tenantId", "userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Files_fileId_key" ON "Files"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_key_key" ON "ApiKey"("key");

-- CreateIndex
CREATE INDEX "UserSettings_userId_idx" ON "UserSettings"("userId");

-- CreateIndex
CREATE INDEX "UserSettings_tenantId_idx" ON "UserSettings"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_tenantId_userId_key_key" ON "UserSettings"("tenantId", "userId", "key");

-- CreateIndex
CREATE INDEX "ServiceToken_tenantId_idx" ON "ServiceToken"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceToken_tenantId_userId_service_key" ON "ServiceToken"("tenantId", "userId", "service");

-- CreateIndex
CREATE INDEX "Workflow_tenantId_idx" ON "Workflow"("tenantId");

-- CreateIndex
CREATE INDEX "Workflow_userId_idx" ON "Workflow"("userId");

-- CreateIndex
CREATE INDEX "Workflow_status_idx" ON "Workflow"("status");

-- CreateIndex
CREATE INDEX "Workflow_type_idx" ON "Workflow"("type");

-- CreateIndex
CREATE INDEX "Workflow_startTime_idx" ON "Workflow"("startTime");

-- CreateIndex
CREATE INDEX "WorkflowStep_workflowId_idx" ON "WorkflowStep"("workflowId");

-- CreateIndex
CREATE INDEX "WorkflowStep_stepId_idx" ON "WorkflowStep"("stepId");

-- CreateIndex
CREATE INDEX "WorkflowStep_status_idx" ON "WorkflowStep"("status");

-- CreateIndex
CREATE INDEX "WorkflowStep_order_idx" ON "WorkflowStep"("order");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_workflowId_idx" ON "WorkflowUpdate"("workflowId");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_stepId_idx" ON "WorkflowUpdate"("stepId");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_type_idx" ON "WorkflowUpdate"("type");

-- CreateIndex
CREATE INDEX "WorkflowUpdate_timestamp_idx" ON "WorkflowUpdate"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "TESTCustomer_email_key" ON "TESTCustomer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "TESTProduct_sku_key" ON "TESTProduct"("sku");

-- CreateIndex
CREATE INDEX "WAAgent_tenantId_idx" ON "WAAgent"("tenantId");

-- CreateIndex
CREATE INDEX "WAAgent_userId_idx" ON "WAAgent"("userId");

-- CreateIndex
CREATE INDEX "WAAgent_status_idx" ON "WAAgent"("status");

-- CreateIndex
CREATE INDEX "WAAgent_type_idx" ON "WAAgent"("type");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_tenantId_idx" ON "WAKnowledgeSource"("tenantId");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_userId_idx" ON "WAKnowledgeSource"("userId");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_status_idx" ON "WAKnowledgeSource"("status");

-- CreateIndex
CREATE INDEX "WAKnowledgeSource_type_idx" ON "WAKnowledgeSource"("type");

-- CreateIndex
CREATE INDEX "WAConversation_tenantId_idx" ON "WAConversation"("tenantId");

-- CreateIndex
CREATE INDEX "WAConversation_userId_idx" ON "WAConversation"("userId");

-- CreateIndex
CREATE INDEX "WAConversation_agentId_idx" ON "WAConversation"("agentId");

-- CreateIndex
CREATE INDEX "WAConversation_status_idx" ON "WAConversation"("status");

-- CreateIndex
CREATE INDEX "WAConversation_sessionId_idx" ON "WAConversation"("sessionId");

-- CreateIndex
CREATE INDEX "WAWorkflow_tenantId_idx" ON "WAWorkflow"("tenantId");

-- CreateIndex
CREATE INDEX "WAWorkflow_userId_idx" ON "WAWorkflow"("userId");

-- CreateIndex
CREATE INDEX "WAWorkflow_status_idx" ON "WAWorkflow"("status");

-- CreateIndex
CREATE INDEX "WAWorkflow_type_idx" ON "WAWorkflow"("type");

-- CreateIndex
CREATE INDEX "WAAnalytics_tenantId_idx" ON "WAAnalytics"("tenantId");

-- CreateIndex
CREATE INDEX "WAAnalytics_userId_idx" ON "WAAnalytics"("userId");

-- CreateIndex
CREATE INDEX "WAAnalytics_agentId_idx" ON "WAAnalytics"("agentId");

-- CreateIndex
CREATE INDEX "WAAnalytics_conversationId_idx" ON "WAAnalytics"("conversationId");

-- CreateIndex
CREATE INDEX "WAAnalytics_metricType_idx" ON "WAAnalytics"("metricType");

-- CreateIndex
CREATE INDEX "WAAnalytics_timestamp_idx" ON "WAAnalytics"("timestamp");

-- CreateIndex
CREATE INDEX "WARole_tenantId_idx" ON "WARole"("tenantId");

-- CreateIndex
CREATE INDEX "WARole_userId_idx" ON "WARole"("userId");

-- CreateIndex
CREATE INDEX "WARole_isSystem_idx" ON "WARole"("isSystem");

-- CreateIndex
CREATE INDEX "WAPermission_tenantId_idx" ON "WAPermission"("tenantId");

-- CreateIndex
CREATE INDEX "WAPermission_userId_idx" ON "WAPermission"("userId");

-- CreateIndex
CREATE INDEX "WAPermission_category_idx" ON "WAPermission"("category");

-- CreateIndex
CREATE INDEX "WAPermission_resource_idx" ON "WAPermission"("resource");

-- CreateIndex
CREATE INDEX "WAPermission_action_idx" ON "WAPermission"("action");

-- CreateIndex
CREATE INDEX "WAUserRole_tenantId_idx" ON "WAUserRole"("tenantId");

-- CreateIndex
CREATE INDEX "WAUserRole_userId_idx" ON "WAUserRole"("userId");

-- CreateIndex
CREATE INDEX "WAUserRole_roleId_idx" ON "WAUserRole"("roleId");

-- CreateIndex
CREATE INDEX "WAUserRole_isActive_idx" ON "WAUserRole"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "WACompany_tenantId_key" ON "WACompany"("tenantId");

-- CreateIndex
CREATE INDEX "WACompany_tenantId_idx" ON "WACompany"("tenantId");

-- CreateIndex
CREATE INDEX "WACompany_status_idx" ON "WACompany"("status");

-- CreateIndex
CREATE INDEX "WAUser_tenantId_idx" ON "WAUser"("tenantId");

-- CreateIndex
CREATE INDEX "WAUser_userId_idx" ON "WAUser"("userId");

-- CreateIndex
CREATE INDEX "WAUser_role_idx" ON "WAUser"("role");

-- CreateIndex
CREATE INDEX "WAUser_status_idx" ON "WAUser"("status");

-- CreateIndex
CREATE UNIQUE INDEX "WAUser_tenantId_userId_key" ON "WAUser"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "AskbWebsite_tenantId_idx" ON "AskbWebsite"("tenantId");

-- CreateIndex
CREATE INDEX "AskbWebsite_userId_idx" ON "AskbWebsite"("userId");

-- CreateIndex
CREATE INDEX "AskbWebsite_status_idx" ON "AskbWebsite"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AskbWebsite_tenantId_url_key" ON "AskbWebsite"("tenantId", "url");

-- CreateIndex
CREATE INDEX "AskbKnowledgeSource_tenantId_idx" ON "AskbKnowledgeSource"("tenantId");

-- CreateIndex
CREATE INDEX "AskbKnowledgeSource_userId_idx" ON "AskbKnowledgeSource"("userId");

-- CreateIndex
CREATE INDEX "AskbKnowledgeSource_status_idx" ON "AskbKnowledgeSource"("status");

-- CreateIndex
CREATE INDEX "AskbAgent_tenantId_idx" ON "AskbAgent"("tenantId");

-- CreateIndex
CREATE INDEX "AskbAgent_userId_idx" ON "AskbAgent"("userId");

-- CreateIndex
CREATE INDEX "AskbAgent_status_idx" ON "AskbAgent"("status");

-- CreateIndex
CREATE INDEX "AskbSettings_tenantId_idx" ON "AskbSettings"("tenantId");

-- CreateIndex
CREATE INDEX "AskbSettings_userId_idx" ON "AskbSettings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AskbSettings_tenantId_userId_key_key" ON "AskbSettings"("tenantId", "userId", "key");

-- CreateIndex
CREATE INDEX "AskbUserRole_email_idx" ON "AskbUserRole"("email");

-- CreateIndex
CREATE INDEX "AskbUserRole_tenantId_idx" ON "AskbUserRole"("tenantId");

-- CreateIndex
CREATE INDEX "AskbUserRole_role_idx" ON "AskbUserRole"("role");

-- CreateIndex
CREATE UNIQUE INDEX "AskbUserRole_email_tenantId_key" ON "AskbUserRole"("email", "tenantId");

-- CreateIndex
CREATE INDEX "AskbDiscoveredUrl_tenantId_idx" ON "AskbDiscoveredUrl"("tenantId");

-- CreateIndex
CREATE INDEX "AskbDiscoveredUrl_userId_idx" ON "AskbDiscoveredUrl"("userId");

-- CreateIndex
CREATE INDEX "AskbDiscoveredUrl_websiteId_idx" ON "AskbDiscoveredUrl"("websiteId");

-- CreateIndex
CREATE INDEX "AskbDiscoveredUrl_status_idx" ON "AskbDiscoveredUrl"("status");

-- CreateIndex
CREATE INDEX "AskbDiscoveredUrl_isEnabled_idx" ON "AskbDiscoveredUrl"("isEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "AskbDiscoveredUrl_tenantId_url_key" ON "AskbDiscoveredUrl"("tenantId", "url");

-- CreateIndex
CREATE INDEX "AskbDocument_tenantId_idx" ON "AskbDocument"("tenantId");

-- CreateIndex
CREATE INDEX "AskbDocument_urlId_idx" ON "AskbDocument"("urlId");

-- CreateIndex
CREATE INDEX "AskbDocument_websiteId_idx" ON "AskbDocument"("websiteId");

-- CreateIndex
CREATE INDEX "AskbDocument_provider_idx" ON "AskbDocument"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "Waitlist_email_key" ON "Waitlist"("email");

-- CreateIndex
CREATE INDEX "Waitlist_email_idx" ON "Waitlist"("email");

-- CreateIndex
CREATE INDEX "Waitlist_tenantId_idx" ON "Waitlist"("tenantId");

-- CreateIndex
CREATE INDEX "Waitlist_status_idx" ON "Waitlist"("status");

-- CreateIndex
CREATE INDEX "ask-cd-business-leads_tenantId_idx" ON "ask-cd-business-leads"("tenantId");

-- CreateIndex
CREATE INDEX "ask-cd-business-leads_userId_idx" ON "ask-cd-business-leads"("userId");

-- CreateIndex
CREATE INDEX "ask-cd-business-leads_status_idx" ON "ask-cd-business-leads"("status");

-- CreateIndex
CREATE INDEX "ask-cd-person-leads_tenantId_idx" ON "ask-cd-person-leads"("tenantId");

-- CreateIndex
CREATE INDEX "ask-cd-person-leads_userId_idx" ON "ask-cd-person-leads"("userId");

-- CreateIndex
CREATE INDEX "ask-cd-person-leads_businessLeadId_idx" ON "ask-cd-person-leads"("businessLeadId");

-- CreateIndex
CREATE INDEX "ask-cd-person-leads_status_idx" ON "ask-cd-person-leads"("status");

-- CreateIndex
CREATE INDEX "ask-cd-email-events_tenantId_idx" ON "ask-cd-email-events"("tenantId");

-- CreateIndex
CREATE INDEX "ask-cd-email-events_userId_idx" ON "ask-cd-email-events"("userId");

-- CreateIndex
CREATE INDEX "ask-cd-email-events_personLeadId_idx" ON "ask-cd-email-events"("personLeadId");

-- CreateIndex
CREATE INDEX "ask-cd-email-events_provider_eventType_idx" ON "ask-cd-email-events"("provider", "eventType");

-- CreateIndex
CREATE INDEX "OBAgent_tenantId_idx" ON "OBAgent"("tenantId");

-- CreateIndex
CREATE INDEX "OBAgent_userId_idx" ON "OBAgent"("userId");

-- CreateIndex
CREATE INDEX "OBAgent_status_idx" ON "OBAgent"("status");

-- CreateIndex
CREATE INDEX "OBAgent_type_idx" ON "OBAgent"("type");

-- CreateIndex
CREATE INDEX "OBAgent_isPublic_idx" ON "OBAgent"("isPublic");

-- CreateIndex
CREATE INDEX "OBAgentQuestion_agentId_idx" ON "OBAgentQuestion"("agentId");

-- CreateIndex
CREATE INDEX "OBAgentQuestion_order_idx" ON "OBAgentQuestion"("order");

-- CreateIndex
CREATE INDEX "OBAgentQuestion_slotName_idx" ON "OBAgentQuestion"("slotName");

-- CreateIndex
CREATE UNIQUE INDEX "OBAgentSession_sessionId_key" ON "OBAgentSession"("sessionId");

-- CreateIndex
CREATE INDEX "OBAgentSession_agentId_idx" ON "OBAgentSession"("agentId");

-- CreateIndex
CREATE INDEX "OBAgentSession_sessionId_idx" ON "OBAgentSession"("sessionId");

-- CreateIndex
CREATE INDEX "OBAgentSession_status_idx" ON "OBAgentSession"("status");

-- CreateIndex
CREATE INDEX "OBAgentSession_startedAt_idx" ON "OBAgentSession"("startedAt");

-- CreateIndex
CREATE INDEX "OBAgentResponse_sessionId_idx" ON "OBAgentResponse"("sessionId");

-- CreateIndex
CREATE INDEX "OBAgentResponse_questionId_idx" ON "OBAgentResponse"("questionId");

-- CreateIndex
CREATE INDEX "OBAgentResponse_agentId_idx" ON "OBAgentResponse"("agentId");

-- CreateIndex
CREATE INDEX "OBAgentResponse_answeredAt_idx" ON "OBAgentResponse"("answeredAt");

-- CreateIndex
CREATE INDEX "OBAgentAnalytics_agentId_idx" ON "OBAgentAnalytics"("agentId");

-- CreateIndex
CREATE INDEX "OBAgentAnalytics_sessionId_idx" ON "OBAgentAnalytics"("sessionId");

-- CreateIndex
CREATE INDEX "OBAgentAnalytics_metricType_idx" ON "OBAgentAnalytics"("metricType");

-- CreateIndex
CREATE INDEX "OBAgentAnalytics_timestamp_idx" ON "OBAgentAnalytics"("timestamp");

-- CreateIndex
CREATE INDEX "OBAgentTemplate_category_idx" ON "OBAgentTemplate"("category");

-- CreateIndex
CREATE INDEX "OBAgentTemplate_isPublic_idx" ON "OBAgentTemplate"("isPublic");

-- CreateIndex
CREATE INDEX "OBAgentTemplate_isPremium_idx" ON "OBAgentTemplate"("isPremium");

-- CreateIndex
CREATE INDEX "OBAgentTemplate_tags_idx" ON "OBAgentTemplate"("tags");

-- CreateIndex
CREATE INDEX "_AgentKnowledgeSources_B_index" ON "_AgentKnowledgeSources"("B");

-- CreateIndex
CREATE INDEX "_AgentWorkflows_B_index" ON "_AgentWorkflows"("B");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskBilling" ADD CONSTRAINT "TaskBilling_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskBilling" ADD CONSTRAINT "TaskBilling_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Config" ADD CONSTRAINT "Config_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Files" ADD CONSTRAINT "Files_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agent" ADD CONSTRAINT "Agent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentTask" ADD CONSTRAINT "AgentTask_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentTask" ADD CONSTRAINT "AgentTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workflow" ADD CONSTRAINT "Workflow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowStep" ADD CONSTRAINT "WorkflowStep_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowStep" ADD CONSTRAINT "WorkflowStep_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "WorkflowStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowUpdate" ADD CONSTRAINT "WorkflowUpdate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TESTTransaction" ADD CONSTRAINT "TESTTransaction_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "TESTCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TESTTransaction" ADD CONSTRAINT "TESTTransaction_productId_fkey" FOREIGN KEY ("productId") REFERENCES "TESTProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TESTCustomerReview" ADD CONSTRAINT "TESTCustomerReview_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "TESTCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TESTCustomerReview" ADD CONSTRAINT "TESTCustomerReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "TESTProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAgent" ADD CONSTRAINT "WAAgent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAgent" ADD CONSTRAINT "WAAgent_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAKnowledgeSource" ADD CONSTRAINT "WAKnowledgeSource_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAKnowledgeSource" ADD CONSTRAINT "WAKnowledgeSource_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAConversation" ADD CONSTRAINT "WAConversation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAConversation" ADD CONSTRAINT "WAConversation_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAConversation" ADD CONSTRAINT "WAConversation_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "WAAgent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAWorkflow" ADD CONSTRAINT "WAWorkflow_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAWorkflow" ADD CONSTRAINT "WAWorkflow_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAnalytics" ADD CONSTRAINT "WAAnalytics_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAnalytics" ADD CONSTRAINT "WAAnalytics_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAnalytics" ADD CONSTRAINT "WAAnalytics_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "WAAgent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAAnalytics" ADD CONSTRAINT "WAAnalytics_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "WAConversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WARole" ADD CONSTRAINT "WARole_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WARole" ADD CONSTRAINT "WARole_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAPermission" ADD CONSTRAINT "WAPermission_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAPermission" ADD CONSTRAINT "WAPermission_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAUserRole" ADD CONSTRAINT "WAUserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "WARole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAUserRole" ADD CONSTRAINT "WAUserRole_tenantId_userId_fkey" FOREIGN KEY ("tenantId", "userId") REFERENCES "WAUser"("tenantId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAUserRole" ADD CONSTRAINT "WAUserRole_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WAUser" ADD CONSTRAINT "WAUser_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "WACompany"("tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AskbDiscoveredUrl" ADD CONSTRAINT "AskbDiscoveredUrl_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "AskbWebsite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AskbDocument" ADD CONSTRAINT "AskbDocument_urlId_fkey" FOREIGN KEY ("urlId") REFERENCES "AskbDiscoveredUrl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AskbDocument" ADD CONSTRAINT "AskbDocument_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "AskbWebsite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask-cd-person-leads" ADD CONSTRAINT "ask-cd-person-leads_businessLeadId_fkey" FOREIGN KEY ("businessLeadId") REFERENCES "ask-cd-business-leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask-cd-email-events" ADD CONSTRAINT "ask-cd-email-events_personLeadId_fkey" FOREIGN KEY ("personLeadId") REFERENCES "ask-cd-person-leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentQuestion" ADD CONSTRAINT "OBAgentQuestion_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "OBAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentSession" ADD CONSTRAINT "OBAgentSession_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "OBAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentResponse" ADD CONSTRAINT "OBAgentResponse_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "OBAgentSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentResponse" ADD CONSTRAINT "OBAgentResponse_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "OBAgentQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentResponse" ADD CONSTRAINT "OBAgentResponse_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "OBAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentAnalytics" ADD CONSTRAINT "OBAgentAnalytics_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "OBAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OBAgentAnalytics" ADD CONSTRAINT "OBAgentAnalytics_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "OBAgentSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AgentKnowledgeSources" ADD CONSTRAINT "_AgentKnowledgeSources_A_fkey" FOREIGN KEY ("A") REFERENCES "WAAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AgentKnowledgeSources" ADD CONSTRAINT "_AgentKnowledgeSources_B_fkey" FOREIGN KEY ("B") REFERENCES "WAKnowledgeSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AgentWorkflows" ADD CONSTRAINT "_AgentWorkflows_A_fkey" FOREIGN KEY ("A") REFERENCES "WAAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AgentWorkflows" ADD CONSTRAINT "_AgentWorkflows_B_fkey" FOREIGN KEY ("B") REFERENCES "WAWorkflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
