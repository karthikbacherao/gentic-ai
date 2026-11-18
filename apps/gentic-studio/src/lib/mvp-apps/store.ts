import type { StoredMvpApp } from './types';

type MvpAppMemoryStore = {
  byId: Map<string, StoredMvpApp>;
  byLaunchKey: Map<string, string>;
};

const globalStore = globalThis as typeof globalThis & {
  __genticStudioMvpApps?: MvpAppMemoryStore;
};

function store(): MvpAppMemoryStore {
  if (!globalStore.__genticStudioMvpApps) {
    globalStore.__genticStudioMvpApps = {
      byId: new Map(),
      byLaunchKey: new Map(),
    };
  }
  return globalStore.__genticStudioMvpApps;
}

function launchKey(launchOsProjectId: string, briefHash: string): string {
  return `${launchOsProjectId}::${briefHash}`;
}

export function getMvpAppById(id: string): StoredMvpApp | undefined {
  return store().byId.get(id);
}

export function getMvpAppByLaunchKey(
  launchOsProjectId: string,
  briefHash: string,
): StoredMvpApp | undefined {
  const s = store();
  const id = s.byLaunchKey.get(launchKey(launchOsProjectId, briefHash));
  return id ? s.byId.get(id) : undefined;
}

export function saveMvpApp(record: StoredMvpApp): StoredMvpApp {
  const s = store();
  s.byId.set(record.id, record);
  s.byLaunchKey.set(launchKey(record.launchOsProjectId, record.briefHash), record.id);
  return record;
}

export function updateMvpApp(
  id: string,
  patch: Partial<StoredMvpApp>,
): StoredMvpApp | undefined {
  const s = store();
  const existing = s.byId.get(id);
  if (!existing) return undefined;
  const next: StoredMvpApp = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  s.byId.set(id, next);
  s.byLaunchKey.set(launchKey(next.launchOsProjectId, next.briefHash), id);
  return next;
}

/** Test helper */
export function resetMvpAppStoreForTests(): void {
  const s = store();
  s.byId.clear();
  s.byLaunchKey.clear();
}
