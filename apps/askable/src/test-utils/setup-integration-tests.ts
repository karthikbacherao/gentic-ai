import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { PrismaClient } from '@prisma/client';

// Load .env again in case config ran in another process or cwd differs (backup for workers).
const appRoot = path.resolve(__dirname, '../..');
[appRoot, process.cwd()].forEach((base) => {
  loadEnv({ path: path.join(base, '.env') });
  loadEnv({ path: path.join(base, '.env.local') });
  loadEnv({ path: path.join(base, '.env.test') });
});

/**
 * Integration test setup for Askable v0.1
 *
 * This file provides:
 * - Test database connection (Prisma)
 * - Test data cleanup utilities
 * - Test environment configuration
 *
 * Note: For v0.1, we use the same database as development but with test-specific tenantIds.
 * In production CI, use a dedicated test database instance.
 */

// Test-specific tenant IDs to isolate test data
export const TEST_TENANT_IDS = {
  WAITLIST: 'test-waitlist-tenant',
  WEBSOCKET: 'test-ws-tenant',
  KNOWLEDGE: 'test-knowledge-tenant',
  EXOTEL: 'test-exotel-tenant',
  DASHBOARD: 'test-dashboard-tenant',
} as const;

// Prisma client for test database operations
let prisma: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      // Use test database URL if available, otherwise fall back to dev
      datasources: {
        db: {
          url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        },
      },
    });
  }
  return prisma;
}

/**
 * Clean up test data after each test
 * Removes records with test tenantIds to prevent test pollution
 */
export async function cleanupTestData() {
  const testPrisma = getTestPrisma();
  
  try {
    // Clean up waitlist entries with test email patterns (safe - only matches test emails)
    // Patterns include:
    // - test-*, test-db-* (explicit test prefixes)
    // - duplicate-*, duplicate-check-* (duplicate test patterns - catches both)
    // - metadata-* (metadata test pattern)
    // - CaseTest-* (case sensitivity test pattern)
    await testPrisma.waitlist.deleteMany({
      where: {
        OR: [
          {
            email: {
              contains: 'test-',
            },
          },
          {
            email: {
              contains: 'test-db-',
            },
          },
          {
            email: {
              contains: 'duplicate-',
            },
          },
          {
            email: {
              contains: 'metadata-',
            },
          },
          {
            email: {
              contains: 'CaseTest-',
            },
          },
          {
            tenantId: {
              in: Object.values(TEST_TENANT_IDS),
            },
          },
        ],
      },
    });

    // Clean up test agents (by test tenantIds or test ID patterns)
    await testPrisma.askbAgent.deleteMany({
      where: {
        OR: [
          {
            tenantId: {
              in: Object.values(TEST_TENANT_IDS),
            },
          },
          {
            id: {
              startsWith: 'test-',
            },
          },
        ],
      },
    });

    // Clean up test users (by test email patterns)
    await testPrisma.user.deleteMany({
      where: {
        email: {
          contains: 'test-',
        },
      },
    });

    // Clean up test user roles
    await testPrisma.askbUserRole.deleteMany({
      where: {
        OR: [
          {
            email: {
              contains: 'test-',
            },
          },
          {
            tenantId: {
              in: Object.values(TEST_TENANT_IDS),
            },
          },
        ],
      },
    });
  } catch (error) {
    console.error('Error cleaning up test data:', error);
    // Don't throw - cleanup errors shouldn't fail tests
  }
}

beforeAll(async () => {
  // Initialize test database connection
  const testPrisma = getTestPrisma();
  
  // Verify database connection
  try {
    await testPrisma.$connect();
    console.log('✅ Test database connected');
  } catch (error) {
    console.error('❌ Failed to connect to test database:', error);
    throw error;
  }
});

afterAll(async () => {
  // Clean up and disconnect
  await cleanupTestData();
  
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
});

beforeEach(async () => {
  // Optional: Clean up before each test for complete isolation
  // Uncomment if you want fresh state for every test
  // await cleanupTestData();
});

afterEach(async () => {
  // Clean up after each test
  await cleanupTestData();
});
