import { assertAppTenantConfig, getDbMode } from './config';
import { memoryDatabaseService } from './memory-service';
import type { DatabaseService } from './types';

const globalStore = globalThis as typeof globalThis & { __genticStarterDb?: DatabaseService };

export function getDatabaseService(): DatabaseService {
  if (globalStore.__genticStarterDb) return globalStore.__genticStarterDb;
  assertAppTenantConfig();
  const mode = getDbMode();
  if (mode === 'platform') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { platformDatabaseService } = require('@/lib/platform/platform-db-service') as typeof import('@/lib/platform/platform-db-service');
    globalStore.__genticStarterDb = platformDatabaseService;
  } else if (mode === 'prisma') {
    // Lazy-load so unit tests in memory mode never import generated Prisma client.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { prismaDatabaseService } = require('./prisma-service') as typeof import('./prisma-service');
    globalStore.__genticStarterDb = prismaDatabaseService;
  } else {
    globalStore.__genticStarterDb = memoryDatabaseService;
  }
  return globalStore.__genticStarterDb;
}

export function resetDatabaseServiceCache(): void {
  globalStore.__genticStarterDb = undefined;
}
