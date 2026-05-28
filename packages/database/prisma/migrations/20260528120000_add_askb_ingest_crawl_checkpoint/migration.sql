-- CreateTable
CREATE TABLE "AskbIngestCrawlCheckpoint" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentJobId" TEXT NOT NULL,
    "sourceBindingId" TEXT,
    "siteRootUrl" TEXT NOT NULL,
    "crawlMode" TEXT NOT NULL,
    "maxPages" INTEGER,
    "discoveredUrls" JSONB NOT NULL DEFAULT '[]',
    "pagesQueued" INTEGER NOT NULL DEFAULT 0,
    "pagesCompleted" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'discovering',
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbIngestCrawlCheckpoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AskbIngestCrawlCheckpoint_parentJobId_key" ON "AskbIngestCrawlCheckpoint"("parentJobId");

-- CreateIndex
CREATE INDEX "AskbIngestCrawlCheckpoint_tenantId_status_idx" ON "AskbIngestCrawlCheckpoint"("tenantId", "status");

-- AddForeignKey
ALTER TABLE "AskbIngestCrawlCheckpoint" ADD CONSTRAINT "AskbIngestCrawlCheckpoint_parentJobId_fkey" FOREIGN KEY ("parentJobId") REFERENCES "AskbIngestJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
