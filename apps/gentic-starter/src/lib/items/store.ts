import { resetMemoryDatabaseForTests } from '@/lib/db';

/** @deprecated Use resetMemoryDatabaseForTests. Kept for existing tests. */
export function resetItemsStoreForTests(): void {
  resetMemoryDatabaseForTests();
}
