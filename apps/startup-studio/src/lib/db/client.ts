import { PrismaClient } from '@/generated/prisma';
import { getDbConfig, resolvePrismaDatabaseUrl } from './config';

let prisma: PrismaClient | undefined;

export function getPrisma(): PrismaClient {
  if (!prisma) {
    const config = getDbConfig();
    const url = resolvePrismaDatabaseUrl(config.databaseUrl);
    if (!url) {
      throw new Error(
        'DATABASE_URL is not configured. Set STARTUP_STUDIO_DB_MODE=memory or provide DATABASE_URL.',
      );
    }
    prisma = new PrismaClient({
      datasources: { db: { url } },
    });
  }
  return prisma;
}

export function resetPrismaClient(): void {
  prisma = undefined;
}
