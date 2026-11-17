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
    const tagged = (uj.featIds || []).filter(Boolean);
    const coveredMust = tagged.filter((id) => mustIds.has(id));
    const nonMust = tagged.filter((id) => !mustIds.has(id));

    if (coveredMust.length === 0) {
      checks.push({
        id: `crack-${uj.ujId}-empty`,
        title: `${uj.ujId} has no Must-Have tags`,
        severity: 'blocker',
        description: `Happy path ${uj.ujId} does not tag any Must-Have v1.0 features — add feature chips or promote features.`,
        relatedFeatIds: [],
        relatedUjIds: [uj.ujId],
        resolved: false,
      });
    }
    if (nonMust.length) {
      checks.push({
        id: `crack-${uj.ujId}-orphan-tags`,
        title: `${uj.ujId} tags non-Must features`,
        severity: 'warn',
        description: `Journey chips include Should/Could/Won’t features: ${nonMust.join(', ')}. Confirm Concierge scope or demote the journey.`,
        relatedFeatIds: nonMust,
        relatedUjIds: [uj.ujId],
        resolved: false,
      });
    }
  }

  for (const f of must) {
    const inJourney = input.journeys.some((uj) => (uj.featIds || []).includes(f.featId));
    if (!inJourney) {
      checks.push({
        id: `crack-feat-${f.featId}`,
        title: `${f.featId} orphan Must-Have`,
        severity: 'blocker',
        description: `${f.name} is Must-Have but not tagged on any journey — add a chip or demote.`,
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
      title: 'No blockers detected',
      severity: 'info',
      description: 'Journeys tag Must-Haves and budget shape looks coherent.',
      relatedFeatIds: [],
      relatedUjIds: [],
      resolved: true,
    });
  }

  return checks;
}
