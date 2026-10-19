-- Isolate Gentic Starter from other apps on a shared Postgres instance.
CREATE SCHEMA IF NOT EXISTS "gentic_starter";

CREATE TABLE "gentic_starter"."users" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'admin',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_starter"."sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userPk" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gentic_starter"."items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_tenantId_email_key" ON "gentic_starter"."users"("tenantId", "email");
CREATE UNIQUE INDEX "users_tenantId_userId_key" ON "gentic_starter"."users"("tenantId", "userId");
CREATE INDEX "users_tenantId_idx" ON "gentic_starter"."users"("tenantId");

CREATE UNIQUE INDEX "sessions_token_key" ON "gentic_starter"."sessions"("token");
CREATE INDEX "sessions_tenantId_userId_idx" ON "gentic_starter"."sessions"("tenantId", "userId");

CREATE INDEX "items_tenantId_idx" ON "gentic_starter"."items"("tenantId");
CREATE INDEX "items_tenantId_userId_idx" ON "gentic_starter"."items"("tenantId", "userId");

ALTER TABLE "gentic_starter"."sessions" ADD CONSTRAINT "sessions_userPk_fkey" FOREIGN KEY ("userPk") REFERENCES "gentic_starter"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
