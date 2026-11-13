import { PrismaClient } from '@/generated/prisma';
import { getDbConfig, resolvePrismaDatabaseUrl } from './config';

const globalForPrisma = globalThis as unknown as {
  startupStudioPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (globalForPrisma.startupStudioPrisma) {
    return globalForPrisma.startupStudioPrisma;
  }

  const config = getDbConfig();
  const url = resolvePrismaDatabaseUrl(config.databaseUrl);
  if (!url) {
    throw new Error(
      'DATABASE_URL is not configured. Set STARTUP_STUDIO_DB_MODE=memory or provide DATABASE_URL.',
    );
  }

  const client = new PrismaClient({
    datasources: { db: { url } },
  });

  // Survive Next.js HMR so we don't open a new pool each reload (limit=1 with PgBouncer).
  globalForPrisma.startupStudioPrisma = client;
  return client;
}

export function resetPrismaClient(): void {
  const existing = globalForPrisma.startupStudioPrisma;
  globalForPrisma.startupStudioPrisma = undefined;
  if (existing) {
    void existing.$disconnect();
  }
}
