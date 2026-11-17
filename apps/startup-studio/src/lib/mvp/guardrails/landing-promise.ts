import type { FeatureCandidate } from '@/lib/mvp/artifacts/schemas';
import { daysToCredits } from '@/lib/mvp/budget/credits';

export type LandingClaim = {
  id: string;
  claim: string;
  sourceExpId?: string;
  sourceCopyField?: string;
};

/** Seed Must-Have features from Phase 6 landing claims (Landing Page Promise Parity). */
export function seedMustHavesFromLandingPromises(
  claims: LandingClaim[],
  startIndex = 1,
): FeatureCandidate[] {
  return claims.map((claim, i) => {
    const effortDays = 3;
    const n = String(startIndex + i).padStart(2, '0');
    return {
      featId: `FEAT-${n}`,
      name: claim.claim.slice(0, 72) || `Landing promise ${claim.id}`,
      upstreamIds: [claim.id, claim.sourceExpId].filter(Boolean) as string[],
      valueSummary: `Delivers landing-page promise: ${claim.claim}`,
      effortDays,
      effortCredits: daysToCredits(effortDays),
      deliveryMode: 'software' as const,
      moscow: 'must' as const,
      pri: 'P0' as const,
      sev: 'Sev-1' as const,
      targetRelease: 'v1.0' as const,
      journeyIds: [],
      scopeSignal: 'keep' as const,
    };
  });
}
