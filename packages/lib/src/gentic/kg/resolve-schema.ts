import {
  DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
  knowledgeGraphSchemaConfigSchema,
  type KnowledgeGraphSchemaConfig,
} from './knowledge-graph-schema';
import {
  DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
  kgActivationProfilesSchema,
  type KgActivationProfiles,
} from './activation-profile';

export type ResolvedKnowledgeGraphConfig = {
  schema: KnowledgeGraphSchemaConfig;
  activationProfiles: KgActivationProfiles;
};

/**
 * Resolves tenant graph schema + activation profiles (G3 tenant overrides P1).
 *
 * Override via `KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON`:
 * `{ "tenant-id": { "schema": { ... }, "activationProfiles": { ... } } }`
 */
export function resolveKnowledgeGraphConfig(
  tenantId: string,
): ResolvedKnowledgeGraphConfig {
  const raw = process.env.KNOWLEDGE_GRAPH_TENANT_OVERRIDES_JSON?.trim();
  if (!raw) {
    return defaultResolvedConfig();
  }

  try {
    const map = JSON.parse(raw) as Record<
      string,
      {
        schema?: Partial<KnowledgeGraphSchemaConfig>;
        activationProfiles?: Partial<KgActivationProfiles>;
      }
    >;
    const entry = map[tenantId] ?? map['*'];
    if (!entry) {
      return defaultResolvedConfig();
    }

    const schema = knowledgeGraphSchemaConfigSchema.parse({
      ...DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
      ...entry.schema,
    });

    const activationProfiles = kgActivationProfilesSchema.parse({
      ...DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
      ...entry.activationProfiles,
      byRole: {
        ...DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES.byRole,
        ...entry.activationProfiles?.byRole,
      },
      byClassification: {
        ...DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES.byClassification,
        ...entry.activationProfiles?.byClassification,
      },
    });

    return { schema, activationProfiles };
  } catch {
    return defaultResolvedConfig();
  }
}

function defaultResolvedConfig(): ResolvedKnowledgeGraphConfig {
  return {
    schema: DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
    activationProfiles: DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
  };
}
