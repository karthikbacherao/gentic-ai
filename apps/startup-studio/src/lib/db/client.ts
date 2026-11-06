import { PrismaClient } from '@/generated/prisma';
import { getDbConfig } from './config';

let prisma: PrismaClient | undefined;

export function getPrisma(): PrismaClient {
  if (!prisma) {
    const config = getDbConfig();
    if (!config.databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }
    prisma = new PrismaClient({
      datasources: { db: { url: config.databaseUrl } },
    });
  }
  return prisma;
}

export function resetPrismaClient(): void {
  prisma = undefined;
}
