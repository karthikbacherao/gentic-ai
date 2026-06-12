-- CreateTable
CREATE TABLE "AskbTenant" (
    "tenantId" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'My Website',
    "domain" TEXT,
    "siteRootUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AskbTenant_pkey" PRIMARY KEY ("tenantId")
);

-- CreateIndex
CREATE INDEX "AskbTenant_ownerUserId_idx" ON "AskbTenant"("ownerUserId");

-- CreateIndex
CREATE INDEX "AskbTenant_domain_idx" ON "AskbTenant"("domain");
