import { describe, expect, it } from 'vitest';
import type { FeatureCandidate } from '@/lib/mvp/artifacts/schemas';
import { normalizeUserJourney } from '@/lib/mvp/artifacts/schemas';
import {
  buildCoveringJourneys,
  coveredFeatIds,
  ensureMustHaveJourneyCoverage,
  missingMustHaveFeatIds,
  mustHaveFeatures,
  normalizeJourneyAhaOutcomes,
  normalizeJourneyStepLabels,
  validateJourneysBeforeShortlist,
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

describe('mvp journey coverage (journey-level featIds)', () => {
  it('covers every Must-Have via journey.featIds chips', () => {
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
      expect(j.steps.every((s) => !('featId' in s && (s as { featId?: string }).featId))).toBe(
        true,
      );
      expect(j.featIds.length).toBeGreaterThan(0);
    }
  });

  it('migrates legacy step.featId onto journey.featIds', () => {
    const migrated = normalizeUserJourney({
      ujId: 'UJ-01',
      persona: 'Buyer',
      trigger: 'Pain',
      ahaOutcome: 'Win',
      approved: false,
      featIds: ['FEAT-01'],
      steps: [
        { stepId: 'S1', label: 'Upload pack', featId: 'FEAT-02' } as never,
        { stepId: 'S2', label: 'Review list' },
      ],
    });
    expect(migrated.featIds.sort()).toEqual(['FEAT-01', 'FEAT-02']);
    expect(migrated.steps.every((s) => !('featId' in s))).toBe(true);
  });

  it('tags orphan Must-Haves onto existing journeys without adding feature-dump steps', () => {
    const features = [
      feat({ featId: 'FEAT-01', name: 'Upload pack', moscow: 'must', targetRelease: 'v1.0' }),
      feat({
        featId: 'FEAT-02',
        name: 'Mismatch review',
        valueSummary: 'Review flagged mismatches',
        moscow: 'must',
        targetRelease: 'v1.0',
      }),
    ];
    const patched = ensureMustHaveJourneyCoverage(features, [
      {
        ujId: 'UJ-01',
        persona: 'Buyer',
        trigger: 'Close week',
        ahaOutcome: 'Clean pack',
        approved: false,
        featIds: ['FEAT-01'],
        steps: [
          { stepId: 'S1', label: 'Upload last month close pack' },
          { stepId: 'S2', label: 'Scan for mismatches' },
        ],
      },
    ]);
    expect(patched[0].steps).toHaveLength(2);
    expect(patched[0].featIds.sort()).toEqual(['FEAT-01', 'FEAT-02']);
    expect(patched[0].steps[1].label).toBe('Scan for mismatches');
    expect(missingMustHaveFeatIds(features, patched)).toEqual([]);
  });

  it('rewrites feature-dump step labels and metric aha outcomes', () => {
    const features = [
      feat({
        featId: 'FEAT-01',
        name: 'Period-end consolidation exposing mismatches or leakage.',
        valueSummary: 'Review mismatches before the audit pack ships',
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
          featIds: ['FEAT-01'],
          steps: [
            {
              stepId: 'S1',
              label: 'Period-end consolidation exposing mismatches or leakage.',
            },
            {
              stepId: 'S2',
              label: 'Export the audit-ready pack',
            },
          ],
        },
      ]),
    );
    expect(normalized[0].steps[0].label).toMatch(/^Review /i);
    expect(normalized[0].steps[0].label).not.toBe(features[0].name);
    expect(normalized[0].steps[1].label).toBe('Export the audit-ready pack');
    expect(normalized[0].ahaOutcome).not.toMatch(/12%/);
  });

  it('blocks shortlist while Must-Haves are missing from journey chips', () => {
    const features = [
      feat({ featId: 'FEAT-01', name: 'A', moscow: 'must', targetRelease: 'v1.0' }),
      feat({ featId: 'FEAT-02', name: 'B', moscow: 'must', targetRelease: 'v1.0' }),
    ];
    const err = validateJourneysBeforeShortlist(features, [
      {
        ujId: 'UJ-01',
        persona: 'Buyer',
        trigger: 'x',
        ahaOutcome: 'y',
        featIds: ['FEAT-01'],
        steps: [{ stepId: 'S1', label: 'Do the thing' }],
        approved: false,
      },
    ]);
    expect(err).toMatch(/FEAT-02/);
  });
});
