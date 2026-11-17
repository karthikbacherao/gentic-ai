import type { CrackCheckScenario, FeatureCandidate, UserJourney } from '@/lib/mvp/artifacts/schemas';

export function buildCrackChecks(input: {
  features: FeatureCandidate[];
  journeys: UserJourney[];
}): CrackCheckScenario[] {
  const must = input.features.filter(
    (f) => f.moscow === 'must' && f.targetRelease === 'v1.0',
  );
  const mustIds = new Set(must.map((f) => f.featId));
  const checks: CrackCheckScenario[] = [];

  for (const uj of input.journeys) {
    const missing = uj.steps.filter(
      (s) => s.featId && mustIds.has(s.featId) === false && !s.conciergeHandoff,
    );
    const coveredMust = uj.steps.filter((s) => s.featId && mustIds.has(s.featId));
    if (coveredMust.length === 0) {
      checks.push({
        id: `crack-${uj.ujId}-empty`,
        title: `${uj.ujId} has no Must-Have steps`,
        severity: 'blocker',
        description: `Happy path ${uj.ujId} does not include any Must-Have v1.0 features — crack the journey or promote steps.`,
        relatedFeatIds: [],
        relatedUjIds: [uj.ujId],
        resolved: false,
      });
    }
    if (missing.length) {
      checks.push({
        id: `crack-${uj.ujId}-orphan-steps`,
        title: `${uj.ujId} references non-Must features`,
        severity: 'warn',
        description: `Steps point at Should/Could/Won’t features: ${missing.map((m) => m.featId).join(', ')}. Confirm Concierge handoffs or demote the journey.`,
        relatedFeatIds: missing.map((m) => m.featId!).filter(Boolean),
        relatedUjIds: [uj.ujId],
        resolved: false,
      });
    }
  }

  const uncoveredMust = must.filter(
    (f) =>
      !input.journeys.some((uj) => uj.steps.some((s) => s.featId === f.featId || s.conciergeHandoff)),
  );
  for (const f of uncoveredMust) {
    const inJourney = input.journeys.some((uj) =>
      uj.steps.some((s) => s.featId === f.featId),
    );
    if (!inJourney) {
      checks.push({
        id: `crack-feat-${f.featId}`,
        title: `${f.featId} orphan Must-Have`,
        severity: 'blocker',
        description: `${f.name} is Must-Have but not on any journey — attach it or demote.`,
        relatedFeatIds: [f.featId],
        relatedUjIds: [],
        resolved: false,
      });
    }
  }

  const softwareDays = must
    .filter((f) => f.deliveryMode === 'software')
    .reduce((s, f) => s + f.effortDays, 0);
  if (softwareDays === 0 && must.length > 0) {
    checks.push({
      id: 'crack-all-concierge',
      title: 'All Must-Haves are Concierge/hybrid',
      severity: 'warn',
      description:
        'No pure software Must-Have — fine for WoZ, but Soft Launch ops load will be high.',
      relatedFeatIds: must.map((f) => f.featId),
      relatedUjIds: [],
      resolved: false,
    });
  }

  if (!checks.length) {
    checks.push({
      id: 'crack-ok',
      title: 'Happy paths intact',
      severity: 'info',
      description: 'Must-Haves are covered by journeys; no blockers detected.',
      relatedFeatIds: [],
      relatedUjIds: input.journeys.map((j) => j.ujId),
      resolved: true,
    });
  }

  return checks;
}
