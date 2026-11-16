import { resetDatabaseServiceCache } from '@/lib/db';
import { resetMemoryStoresForTests } from '@/lib/db/memory-service';
import { resetArtifactMemory } from '@/lib/founder-fit/artifacts/store';
import { resetWorkspaceFactMemory } from '@/lib/workspace-memory/facts';

process.env.STARTUP_STUDIO_DB_MODE = 'memory';
process.env.NEXT_PUBLIC_APP_TENANT_ID ||= 'gentic-startup-studio';
process.env.STARTUP_STUDIO_PG_SCHEMA ||= 'gentic_startup_studio';
process.env.LAUNCHOS_DATA_ENCRYPTION = 'off';

resetDatabaseServiceCache();
resetMemoryStoresForTests();
resetArtifactMemory();
resetWorkspaceFactMemory();
