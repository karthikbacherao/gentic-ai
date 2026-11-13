-- At-rest encryption auth cutover:
-- - users/waitlist: emailHash for blind-index lookup (unique)
-- - sessions: store tokenHash only (invalidate existing sessions)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Sessions: force re-login; replace raw token with tokenHash
DELETE FROM "gentic_startup_studio"."sessions";

ALTER TABLE "gentic_startup_studio"."sessions" DROP COLUMN IF EXISTS "token";
ALTER TABLE "gentic_startup_studio"."sessions" ADD COLUMN "tokenHash" TEXT NOT NULL;
CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "gentic_startup_studio"."sessions"("tokenHash");

-- Users: add emailHash, backfill with sha256(lower(email)) for pre-blind-index rows
ALTER TABLE "gentic_startup_studio"."users" ADD COLUMN IF NOT EXISTS "emailHash" TEXT;

UPDATE "gentic_startup_studio"."users"
SET "emailHash" = encode(digest(lower("email"), 'sha256'), 'hex')
WHERE "emailHash" IS NULL OR "emailHash" = '';

ALTER TABLE "gentic_startup_studio"."users" ALTER COLUMN "emailHash" SET NOT NULL;

DROP INDEX IF EXISTS "gentic_startup_studio"."users_tenantId_email_key";
CREATE UNIQUE INDEX "users_tenantId_emailHash_key"
  ON "gentic_startup_studio"."users"("tenantId", "emailHash");

-- Waitlist: same emailHash pattern
ALTER TABLE "gentic_startup_studio"."waitlist" ADD COLUMN IF NOT EXISTS "emailHash" TEXT;

UPDATE "gentic_startup_studio"."waitlist"
SET "emailHash" = encode(digest(lower("email"), 'sha256'), 'hex')
WHERE "emailHash" IS NULL OR "emailHash" = '';

ALTER TABLE "gentic_startup_studio"."waitlist" ALTER COLUMN "emailHash" SET NOT NULL;

DROP INDEX IF EXISTS "gentic_startup_studio"."waitlist_tenantId_email_key";
CREATE UNIQUE INDEX "waitlist_tenantId_emailHash_key"
  ON "gentic_startup_studio"."waitlist"("tenantId", "emailHash");
