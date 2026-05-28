-- AlterTable
ALTER TABLE "AskbKnowledgeQueryTrace" ADD COLUMN     "deniedRead" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "planJson" JSONB,
ADD COLUMN     "authzJson" JSONB;

-- CreateIndex
CREATE INDEX "AskbKnowledgeQueryTrace_tenantId_deniedRead_createdAt_idx" ON "AskbKnowledgeQueryTrace"("tenantId", "deniedRead", "createdAt");
