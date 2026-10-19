-- AlterTable
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "vercelProjectId" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "vercelDeploymentId" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "vercelDeploymentUrl" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "vercelAppUrl" TEXT;
ALTER TABLE "gentic_studio"."projects" ADD COLUMN IF NOT EXISTS "vercelDeploymentStatus" TEXT;
