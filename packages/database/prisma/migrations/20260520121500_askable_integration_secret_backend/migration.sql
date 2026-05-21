-- H12: per-connection secret backend (GCP SM default, Supabase Vault alternative)

CREATE TYPE "IntegrationSecretBackend" AS ENUM ('GCP_SECRET_MANAGER', 'SUPABASE_VAULT');

ALTER TABLE "askable_integration_connections"
ADD COLUMN "secretBackend" "IntegrationSecretBackend" NOT NULL DEFAULT 'GCP_SECRET_MANAGER';
