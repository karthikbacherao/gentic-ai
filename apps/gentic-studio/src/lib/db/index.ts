import { getDbMode } from './config';
import { memoryDatabaseService } from './memory-service';
import { prismaDatabaseService } from './prisma-service';
import type { DatabaseService } from './types';

const globalStore = globalThis as typeof globalThis & { __genticStudioDb?: DatabaseService };

export function getDatabaseService(): DatabaseService {
  if (globalStore.__genticStudioDb) return globalStore.__genticStudioDb;
  if (getDbMode() === 'prisma') {
    globalStore.__genticStudioDb = prismaDatabaseService;
  } else {
    globalStore.__genticStudioDb = memoryDatabaseService;
  }
  return globalStore.__genticStudioDb;
}

export function resetDatabaseServiceCache(): void {
  globalStore.__genticStudioDb = undefined;
}

export { resetStudioMemoryForTests } from './memory-service';
export type {
  DatabaseService,
  SecurityContext,
  StudioProjectRecord,
  StudioAnswerRecord,
  StudioArtifactRecord,
  StudioAgentRunRecord,
  StudioBuildTaskRecord,
  StudioFeatureRecord,
  StudioRsiReleaseRecord,
} from './types';
