import { describe, expect, it } from 'vitest';
import { DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES } from './activation-profile';
import { resolveQueryActivationProfile } from './query-profile-resolution';

describe('resolveQueryActivationProfile', () => {
  it('merges tenant default, role, and classification layers', () => {
    const result = resolveQueryActivationProfile({
      query: `Fix the broken VPN connection`,
      role: `support`,
      activationProfiles: DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
      schemaVersion: `kg-p1-2026.05`,
    });

    expect(result.queryClassification.primaryIntent).toBe(`troubleshoot`);
    expect(result.profile.triggerDepth).toBe(3);
    expect(result.profile.nearestRegions).toBe(3);
    expect(result.profileMergeChain.some((l) => l.layer === `role`)).toBe(true);
    expect(
      result.profileMergeChain.some((l) => l.layer === `classification`),
    ).toBe(true);
    expect(result.resolvedProfileId).toBeTruthy();
  });

  it('applies policy_check classification caps', () => {
    const result = resolveQueryActivationProfile({
      query: `Is data retention compliant with GDPR policy?`,
      activationProfiles: DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
    });

    expect(result.queryClassification.primaryIntent).toBe(`policy_check`);
    expect(result.profile.nearestRegions).toBe(0);
    expect(result.profile.hybridTopN).toBeLessThanOrEqual(12);
  });

  it('applies caller overrides capped by platform ceilings', () => {
    const result = resolveQueryActivationProfile({
      query: `general question`,
      activationProfiles: DEFAULT_KNOWLEDGE_ACTIVATION_PROFILES,
      profileOverrides: { hybridTopN: 999, triggerDepth: 99 },
    });

    expect(result.profile.hybridTopN).toBe(100);
    expect(result.profile.triggerDepth).toBe(6);
    expect(result.profileMergeChain.some((l) => l.layer === `caller_hints`)).toBe(
      true,
    );
  });
});
