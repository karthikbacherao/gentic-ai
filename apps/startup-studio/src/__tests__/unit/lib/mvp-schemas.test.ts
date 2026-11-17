import { describe, expect, it } from 'vitest';
import {
  featureCandidateSchema,
  recomputeFeatureCredits,
  stage711BoundaryDraftSchema,
  stage712CandidatesDraftSchema,
} from '@/lib/mvp/artifacts/schemas';
import { daysToCredits } from '@/lib/mvp/budget/credits';

describe('mvp schemas', () => {
  it('requires separate pri and sev and derives effortCredits', () => {
    const parsed = featureCandidateSchema.parse({
      featId: 'FEAT-01',
      name: 'Core loop',
      effortDays: 9,
      pri: 'P0',
      sev: 'Sev-1',
      moscow: 'must',
      deliveryMode: 'software',
      targetRelease: 'v1.0',
    });
    expect(parsed.pri).toBe('P0');
    expect(parsed.sev).toBe('Sev-1');
    const [withCredits] = recomputeFeatureCredits([parsed as never]);
    expect(withCredits.effortCredits).toBe(daysToCredits(9));
  });

  it('defaults pathway to S1 on boundary draft', () => {
    const draft = stage711BoundaryDraftSchema.parse({});
    expect(draft.pathwayId).toBe('S1');
    expect(draft.creditBudget).toBe(100);
    expect(draft.buildCapDays).toBe(45);
  });

  it('accepts pathway-specific ratCoverage on candidates', () => {
    const draft = stage712CandidatesDraftSchema.parse({
      pathwayId: 'S3',
      features: [
        {
          featId: 'FEAT-01',
          name: 'RAT test',
          effortDays: 3,
          pri: 'P1',
          sev: 'Sev-2',
          moscow: 'must',
        },
      ],
      journeys: [
        {
          ujId: 'UJ-01',
          steps: [{ stepId: 'S1', label: 'Do thing' }],
          featIds: ['FEAT-01'],
        },
      ],
      ratCoverage: [{ ratId: 'RAT-1', featIds: ['FEAT-01'] }],
    });
    expect(draft.pathwayId).toBe('S3');
    expect(draft.ratCoverage?.[0].featIds).toEqual(['FEAT-01']);
  });
});
