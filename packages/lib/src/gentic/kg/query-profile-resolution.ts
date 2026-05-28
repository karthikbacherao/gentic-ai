import {
  DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE,
  kgActivationProfileSchema,
  type KgActivationProfile,
  type KgActivationProfiles,
} from './activation-profile';
import {
  classifyKnowledgeQuery,
  classificationProfileKey,
  type ClassifyKnowledgeQueryInput,
  type QueryClassification,
} from './query-classification';

export const PLATFORM_ACTIVATION_CEILINGS: KgActivationProfile = {
  id: `platform-ceiling`,
  hybridTopN: 100,
  maxGraphNodes: 500,
  triggerDepth: 6,
  maxFanoutPerHop: 50,
  minHopDistance: 0,
  maxHopDistance: 6,
  nearestRegions: 5,
  expandEdgeTypes: [
    `next_chunk`,
    `derived_from`,
    `membership_of`,
    `mentions`,
  ],
};

export type ProfileMergeLayer = {
  layer: `tenant_default` | `role` | `classification` | `caller_hints`;
  profileId?: string;
  classificationKey?: string;
  ruleId?: string;
  role?: string;
};

export type QueryProfileResolutionInput = ClassifyKnowledgeQueryInput & {
  activationProfiles: KgActivationProfiles;
  profileOverrides?: Partial<KgActivationProfile>;
  explicitProfileId?: string | null;
};

export type QueryProfileResolution = {
  profile: KgActivationProfile;
  queryClassification: QueryClassification;
  resolvedProfileId: string;
  profileMergeChain: ProfileMergeLayer[];
  schemaVersion: string;
};

/**
 * Classifies query and merges activation profile layers (G5 §9.1).
 *
 * Precedence: tenant default → role → classification deltas → caller hints.
 * Result is capped by platform ceilings.
 */
export function resolveQueryActivationProfile(
  input: QueryProfileResolutionInput,
): QueryProfileResolution {
  const schemaVersion =
    input.schemaVersion ?? input.activationProfiles.default.id;
  const classification = classifyKnowledgeQuery({
    query: input.query,
    context: input.context,
    role: input.role,
    schemaVersion,
  });

  const mergeChain: ProfileMergeLayer[] = [];
  let merged: Partial<KgActivationProfile> = {
    ...input.activationProfiles.default,
  };

  mergeChain.push({
    layer: `tenant_default`,
    profileId: input.activationProfiles.default.id,
  });

  const roleKey = input.role?.trim();
  if (roleKey && input.activationProfiles.byRole[roleKey]) {
    const roleProfile = input.activationProfiles.byRole[roleKey];
    merged = { ...merged, ...roleProfile };
    mergeChain.push({
      layer: `role`,
      profileId: roleProfile.id,
      role: roleKey,
    });
  }

  const byClassification = input.activationProfiles.byClassification ?? {};
  for (const label of classification.labels) {
    const key = classificationProfileKey(label);
    const delta = byClassification[key];
    if (delta) {
      merged = { ...merged, ...delta };
      mergeChain.push({
        layer: `classification`,
        classificationKey: key,
        ruleId: label.ruleId,
        profileId: typeof delta.id === `string` ? delta.id : undefined,
      });
    }
  }

  if (input.explicitProfileId) {
    const byId =
      input.activationProfiles.default.id === input.explicitProfileId
        ? input.activationProfiles.default
        : Object.values(input.activationProfiles.byRole).find(
            (p) => p.id === input.explicitProfileId,
          );
    if (byId) {
      merged = { ...merged, ...byId };
      mergeChain.push({
        layer: `caller_hints`,
        profileId: byId.id,
      });
    }
  }

  if (input.profileOverrides && Object.keys(input.profileOverrides).length > 0) {
    merged = { ...merged, ...input.profileOverrides };
    mergeChain.push({ layer: `caller_hints` });
  }

  const resolvedProfileId =
    typeof merged.id === `string` && merged.id.length > 0
      ? merged.id
      : buildResolvedProfileId(classification, roleKey);

  const profile = applyActivationCeilings({
    ...input.activationProfiles.default,
    ...merged,
    id: resolvedProfileId,
  });

  return {
    profile,
    queryClassification: classification,
    resolvedProfileId: profile.id,
    profileMergeChain: mergeChain,
    schemaVersion: input.schemaVersion ?? `kg-p1`,
  };
}

function buildResolvedProfileId(
  classification: QueryClassification,
  role?: string,
): string {
  const parts = [classification.primaryIntent];
  if (role) {
    parts.push(role);
  }
  return `resolved:${parts.join(`:`)}`;
}

function applyActivationCeilings(
  profile: Partial<KgActivationProfile> & { id: string },
): KgActivationProfile {
  const c = PLATFORM_ACTIVATION_CEILINGS;
  const base = { ...DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE, ...profile };
  return kgActivationProfileSchema.parse({
    ...base,
    hybridTopN: Math.min(base.hybridTopN, c.hybridTopN),
    maxGraphNodes: Math.min(base.maxGraphNodes, c.maxGraphNodes),
    triggerDepth: Math.min(base.triggerDepth, c.triggerDepth),
    maxFanoutPerHop: Math.min(base.maxFanoutPerHop, c.maxFanoutPerHop),
    maxHopDistance: Math.min(base.maxHopDistance, c.maxHopDistance),
    nearestRegions: Math.min(base.nearestRegions, c.nearestRegions),
  });
}
