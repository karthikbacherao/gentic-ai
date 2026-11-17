import { describe, expect, it } from 'vitest';
import type { FeatureCandidate } from '@/lib/mvp/artifacts/schemas';
import {
  buildCoveringJourneys,
  coveredFeatIds,
  ensureMustHaveJourneyCoverage,
  mustHaveFeatures,
  normalizeJourneyAhaOutcomes,
  normalizeJourneyStepLabels,
} from '@/lib/mvp/journeys/coverage';

function feat(
  partial: Pick<FeatureCandidate, 'featId' | 'name' | 'moscow' | 'targetRelease'> &
    Partial<FeatureCandidate>,
): FeatureCandidate {
  return {
    upstreamIds: [],
    valueSummary: '',
    effortDays: 3,
    effortCredits: 6.67,
    deliveryMode: 'software',
    pri: 'P0',
    sev: 'Sev-2',
    journeyIds: [],
    scopeSignal: 'keep',
    ...partial,
  };
}

describe('mvp journey coverage', () => {
  it('covers every Must-Have across journeys', () => {
    const features = Array.from({ length: 8 }, (_, i) =>
      feat({
        featId: `FEAT-0${i + 1}`,
        name: `Must ${i + 1}`,
        moscow: 'must',
        targetRelease: 'v1.0',
      }),
    ).concat([
      feat({
        featId: 'FEAT-09',
        name: 'Nice',
        moscow: 'should',
        targetRelease: 'v1.1',
        pri: 'P1',
      }),
    ]);

    const journeys = buildCoveringJourneys(features, { preferredJourneyCount: 2 });
    const covered = coveredFeatIds(journeys);
    for (const f of mustHaveFeatures(features)) {
      expect(covered.has(f.featId), `${f.featId} should be covered`).toBe(true);
    }
    expect(journeys.length).toBeGreaterThanOrEqual(1);
    expect(journeys.length).toBeLessThanOrEqual(4);
    for (const j of journeys) {
      expect(j.steps.length).toBeLessThanOrEqual(10);
    }
  });

  it('patches incomplete Gemini-style journeys to cover orphans', () => {
    const features = [
      feat({ featId: 'FEAT-01', name: 'A', moscow: 'must', targetRelease: 'v1.0' }),
      feat({ featId: 'FEAT-06', name: 'Orphan', moscow: 'must', targetRelease: 'v1.0' }),
    ];
    const patched = ensureMustHaveJourneyCoverage(features, [
      {
        ujId: 'UJ-01',
        persona: 'Buyer',
        trigger: 'Pain',
        ahaOutcome: 'Win',
        approved: false,
        steps: [{ stepId: 'S1', label: 'A', featId: 'FEAT-01' }],
      },
    ]);
    expect(coveredFeatIds(patched).has('FEAT-06')).toBe(true);
  });

  it('rewrites feature-dump step labels and metric aha outcomes', () => {
    const features = [
      feat({
        featId: 'FEAT-01',
        name: 'Period-end consolidation exposing mismatches or leakage.',
        moscow: 'must',
        targetRelease: 'v1.0',
      }),
    ];
    const normalized = normalizeJourneyAhaOutcomes(
      normalizeJourneyStepLabels(features, [
        {
          ujId: 'UJ-01',
          persona: 'Buyer',
          trigger: 'Audit',
          ahaOutcome: 'At least 12% of targeted visitors convert; ≥5 design partners commit $1000',
          approved: false,
          steps: [
            {
              stepId: 'S1',
              label: 'Period-end consolidation exposing mismatches or leakage.',
              featId: 'FEAT-01',
            },
          ],
        },
      ]),
    );
    expect(normalized[0].steps[0].label).toMatch(/^Use /);
    expect(normalized[0].ahaOutcome).not.toMatch(/12%/);
  });
});
