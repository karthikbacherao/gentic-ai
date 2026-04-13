/**
 * Test database connection (no Vitest dependency).
 * Use this from E2E tests or any context where Vitest is not available.
 * Integration tests use setup-integration-tests.ts which imports getTestPrisma from here.
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { PrismaClient } from '@repo/database/client';

const appRoot = path.resolve(__dirname, '../..');
[appRoot, process.cwd()].forEach((base) => {
  loadEnv({ path: path.join(base, '.env') });
  loadEnv({ path: path.join(base, '.env.local'), override: true });
  loadEnv({ path: path.join(base, '.env.test'), override: true });
  loadEnv({ path: path.join(base, '.env.development'), override: true });
});
if (process.env.TEST_DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
if (process.env.TEST_DIRECT_URL?.trim()) {
  process.env.DIRECT_URL = process.env.TEST_DIRECT_URL;
}

let prisma: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        },
      },
    });
  }
  return prisma;
}

export async function disconnectTestPrisma(): Promise<void> {
  if (prisma) {
    try {
      await prisma.$disconnect();
    } catch {
      /* ignore */
    }
    prisma = null;
  }
}

