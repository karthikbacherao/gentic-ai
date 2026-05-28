import { z } from 'zod';

/** Effective activation caps for hybrid retrieval (G4 / spec §9). */
export const kgActivationProfileSchema = z.object({
  id: z.string().min(1),
  hybridTopN: z.number().int().min(1).max(100).default(20),
  maxGraphNodes: z.number().int().min(1).max(500).default(80),
  triggerDepth: z.number().int().min(0).max(6).default(2),
  maxFanoutPerHop: z.number().int().min(1).max(50).default(12),
  minHopDistance: z.number().int().min(0).default(0),
  maxHopDistance: z.number().int().min(0).max(6).default(4),
  nearestRegions: z.number().int().min(0).max(5).default(2),
  expandEdgeTypes: z
    .array(z.string().min(1))
    .default([`next_chunk`, `derived_from`, `membership_of`, `mentions`]),
});

export type KgActivationProfile = z.infer<typeof kgActivationProfileSchema>;

export const DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE: KgActivationProfile =
  kgActivationProfileSchema.parse({
    id: `default`,
    hybridTopN: 20,
    maxGraphNodes: 80,
    triggerDepth: 2,
    maxFanoutPerHop: 12,
    nearestRegions: 2,
  });

/** Partial profile merge keyed by classification label (`intent:troubleshoot`). */
export const kgActivationProfilePartialSchema =
  kgActivationProfileSchema.partial();

export const kgActivationProfilesSchema = z.object({
  default: kgActivationProfileSchema,
  byRole: z.record(kgActivationProfileSchema).default({}),
  byClassification: z
    .record(kgActivationProfilePartialSchema)
    .default({}),
});

export type KgActivationProfiles = z.infer<typeof kgActivationProfilesSchema>;

/** Platform defaults for role + classification profile layers (G5). */
export const DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES: KgActivationProfiles =
  kgActivationProfilesSchema.parse({
    default: DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE,
    byRole: {
      support: {
        id: `role-support`,
        hybridTopN: 24,
        maxGraphNodes: 100,
        triggerDepth: 3,
        maxFanoutPerHop: 16,
        nearestRegions: 3,
      },
      sales: {
        id: `role-sales`,
        hybridTopN: 16,
        maxGraphNodes: 60,
        triggerDepth: 1,
        maxFanoutPerHop: 10,
        nearestRegions: 1,
      },
    },
    byClassification: {
      'intent:troubleshoot': {
        id: `cls-troubleshoot`,
        triggerDepth: 3,
        maxFanoutPerHop: 16,
        nearestRegions: 3,
      },
      'intent:policy_check': {
        id: `cls-policy`,
        triggerDepth: 1,
        maxGraphNodes: 48,
        nearestRegions: 0,
        hybridTopN: 12,
      },
      'intent:how_to': {
        id: `cls-how-to`,
        triggerDepth: 2,
        nearestRegions: 2,
      },
      'intent:escalation': {
        id: `cls-escalation`,
        hybridTopN: 28,
        triggerDepth: 3,
        maxGraphNodes: 120,
      },
      'risk:elevated': {
        id: `cls-risk-elevated`,
        hybridTopN: 10,
        maxGraphNodes: 40,
        triggerDepth: 1,
        nearestRegions: 0,
      },
    },
  });

export type ResolveActivationProfileInput = {
  role?: string | null;
  profileId?: string | null;
  overrides?: Partial<KgActivationProfile>;
};

/**
 * Merges default + role profile + explicit overrides (G4 P1).
 */
export function resolveActivationProfile(
  profiles: KgActivationProfiles,
  input?: ResolveActivationProfileInput,
): KgActivationProfile {
  const roleKey = input?.role?.trim();
  const base =
    (roleKey && profiles.byRole[roleKey]) || profiles.default;

  if (input?.profileId && input.profileId !== base.id) {
    const byId =
      Object.values(profiles.byRole).find((p) => p.id === input.profileId) ??
      (profiles.default.id === input.profileId ? profiles.default : null);
    if (byId) {
      return kgActivationProfileSchema.parse({ ...byId, ...input?.overrides });
    }
  }

  return kgActivationProfileSchema.parse({ ...base, ...input?.overrides });
}
