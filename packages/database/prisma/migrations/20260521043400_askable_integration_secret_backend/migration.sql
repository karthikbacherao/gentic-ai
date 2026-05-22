-- H12: secretBackend (idempotent). Included in 20260521043340 for fresh deploys.
-- Applies safely when phase1 tables exist but secretBackend was never added.

DO $$ BEGIN
  CREATE TYPE "IntegrationSecretBackend" AS ENUM ('GCP_SECRET_MANAGER', 'SUPABASE_VAULT');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "askable_integration_connections"
ADD COLUMN IF NOT EXISTS "secretBackend" "IntegrationSecretBackend" NOT NULL DEFAULT 'GCP_SECRET_MANAGER';
