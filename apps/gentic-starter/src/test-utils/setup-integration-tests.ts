import { resetItemsStoreForTests } from '@/lib/items/store';
import { resetDatabaseServiceCache } from '@/lib/db';
import { setupTestEnv } from './setup-tests';

setupTestEnv();
resetDatabaseServiceCache();
resetItemsStoreForTests();
