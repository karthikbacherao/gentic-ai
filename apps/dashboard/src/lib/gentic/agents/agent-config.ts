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

export type SessionIdleBehavior = 'pause' | 'end';

/** Mirrors Askable AgentSessionPolicy defaults/clamps for dashboard authoring. */
export type AgentSessionPolicyConfig = {
  idleTimeoutMs: number;
  hardEndTimeoutMs: number;
  resumeWindowMs: number;
  idleBehavior: SessionIdleBehavior;
  enableSessionResumption: boolean;
  enableContextWindowCompression: boolean;
  resumeReplayMaxTurns: number;
};

export const DEFAULT_AGENT_SESSION_POLICY: AgentSessionPolicyConfig = {
  idleTimeoutMs: 300_000,
  hardEndTimeoutMs: 1_800_000,
  resumeWindowMs: 3_600_000,
  idleBehavior: 'pause',
  enableSessionResumption: true,
  enableContextWindowCompression: true,
  resumeReplayMaxTurns: 12,
};

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Normalize sessionPolicy from agent configuration JSON (dashboard save path). */
export function normalizeAgentSessionPolicy(raw?: unknown): AgentSessionPolicyConfig {
  const record =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const defaults = DEFAULT_AGENT_SESSION_POLICY;
  let idleTimeoutMs = clampNumber(record.idleTimeoutMs, defaults.idleTimeoutMs, 60_000, 1_800_000);
  const hardEndTimeoutMs = clampNumber(
    record.hardEndTimeoutMs,
    defaults.hardEndTimeoutMs,
    300_000,
    7_200_000,
  );
  if (idleTimeoutMs > hardEndTimeoutMs) idleTimeoutMs = hardEndTimeoutMs;
  const enableSessionResumption =
    record.enableSessionResumption === false || record.enableSessionResumption === 'false'
      ? false
      : true;
  const enableContextWindowCompression =
    record.enableContextWindowCompression === false ||
    record.enableContextWindowCompression === 'false'
      ? false
      : record.enableContextWindowCompression === true ||
          record.enableContextWindowCompression === 'true'
        ? true
        : enableSessionResumption;
  return {
    idleTimeoutMs,
    hardEndTimeoutMs,
    resumeWindowMs: clampNumber(record.resumeWindowMs, defaults.resumeWindowMs, 300_000, 86_400_000),
    idleBehavior: record.idleBehavior === 'end' ? 'end' : 'pause',
    enableSessionResumption,
    enableContextWindowCompression,
    resumeReplayMaxTurns: clampNumber(record.resumeReplayMaxTurns, defaults.resumeReplayMaxTurns, 0, 40),
  };
}

/** Ensure configuration.sessionPolicy is normalized when present in a patch. */
export function withNormalizedSessionPolicy(
  configuration: Record<string, unknown>,
): Record<string, unknown> {
  if (!('sessionPolicy' in configuration)) {
    return configuration;
  }
  return {
    ...configuration,
    sessionPolicy: normalizeAgentSessionPolicy(configuration.sessionPolicy),
  };
}
