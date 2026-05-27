-- CreateTable
CREATE TABLE "AskbIngestProcessorRun" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sourceDocumentId" TEXT NOT NULL,
    "processorKey" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "resultSummary" JSONB,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbIngestProcessorRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "askb_ingest_processor_run_doc_key" ON "AskbIngestProcessorRun"("sourceDocumentId", "processorKey");

-- CreateIndex
CREATE INDEX "AskbIngestProcessorRun_tenantId_sourceDocumentId_idx" ON "AskbIngestProcessorRun"("tenantId", "sourceDocumentId");

-- AddForeignKey
ALTER TABLE "AskbIngestProcessorRun" ADD CONSTRAINT "AskbIngestProcessorRun_sourceDocumentId_fkey" FOREIGN KEY ("sourceDocumentId") REFERENCES "AskbSourceDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
