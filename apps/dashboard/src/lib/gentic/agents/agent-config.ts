/** Read bound collection ids from agent configuration (multi + legacy single). */
export function getKnowledgeCollectionIds(configuration: Record<string, unknown> | null): string[] {
  if (!configuration || typeof configuration !== 'object') return [];
  if (Array.isArray(configuration.knowledgeCollectionIds)) {
    const ids = configuration.knowledgeCollectionIds.filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    );
    if (ids.length > 0) return [...new Set(ids)];
  }
  if (typeof configuration.knowledgeCollectionId === 'string' && configuration.knowledgeCollectionId) {
    return [configuration.knowledgeCollectionId];
  }
  return [];
}

/** Build configuration patch for collection bindings (keeps legacy single id in sync). */
export function buildKnowledgeCollectionConfigPatch(collectionIds: string[]): Record<string, unknown> {
  const unique = [...new Set(collectionIds.filter(Boolean))];
  return {
    knowledgeCollectionIds: unique,
    knowledgeCollectionId: unique[0] ?? null,
  };
}

export function getSkillBindings(configuration: Record<string, unknown> | null): string[] {
  if (!configuration || typeof configuration !== 'object') return [];
  if (!Array.isArray(configuration.skillBindings)) return [];
  return configuration.skillBindings.filter((id): id is string => typeof id === 'string' && id.length > 0);
}
