-- CreateTable
CREATE TABLE "AskbKnowledgePublication" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "knowledgeCollectionId" TEXT NOT NULL,
    "manifestJson" JSONB NOT NULL,
    "sourceDocumentCount" INTEGER NOT NULL DEFAULT 0,
    "sourceChunkCount" INTEGER NOT NULL DEFAULT 0,
    "latestHandedOffAt" TIMESTAMP(3),
    "latestProcessedAt" TIMESTAMP(3),
    "lagSeconds" INTEGER,
    "isDegradedRead" BOOLEAN NOT NULL DEFAULT false,
    "degradedReason" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbKnowledgePublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AskbKnowledgeQueryTrace" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "knowledgeCollectionId" TEXT,
    "queryText" TEXT NOT NULL,
    "queryHash" TEXT NOT NULL,
    "topK" INTEGER NOT NULL DEFAULT 8,
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER,
    "degradedRead" BOOLEAN NOT NULL DEFAULT false,
    "traceJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbKnowledgeQueryTrace_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AskbKnowledgePublication_knowledgeCollectionId_key" ON "AskbKnowledgePublication"("knowledgeCollectionId");

-- CreateIndex
CREATE INDEX "AskbKnowledgePublication_tenantId_publishedAt_idx" ON "AskbKnowledgePublication"("tenantId", "publishedAt");

-- CreateIndex
CREATE INDEX "AskbKnowledgePublication_tenantId_isDegradedRead_idx" ON "AskbKnowledgePublication"("tenantId", "isDegradedRead");

-- CreateIndex
CREATE INDEX "AskbKnowledgeQueryTrace_tenantId_knowledgeCollectionId_createdAt_idx" ON "AskbKnowledgeQueryTrace"("tenantId", "knowledgeCollectionId", "createdAt");

-- CreateIndex
CREATE INDEX "AskbKnowledgeQueryTrace_tenantId_createdAt_idx" ON "AskbKnowledgeQueryTrace"("tenantId", "createdAt");

-- AddForeignKey
ALTER TABLE "AskbKnowledgePublication" ADD CONSTRAINT "AskbKnowledgePublication_knowledgeCollectionId_fkey" FOREIGN KEY ("knowledgeCollectionId") REFERENCES "AskbKnowledgeCollection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
