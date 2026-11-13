import { describe, expect, it } from 'vitest';
import {
  emptySynthesisDraft,
  synthesisDraftFromPhase4Payload,
  type Phase4Master,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';

describe('synthesisDraftFromPhase4Payload', () => {
  it('prefers nested draft when present', () => {
    const draft = {
      ...emptySynthesisDraft(),
      universalFrictionPoints: [
        {
          id: '1',
          title: 'Excel rework',
          detail: 'Manual export',
          switchingTrigger: 'Audit',
          jtbdDimensions: ['functional' as const],
        },
      ],
      fourForces: {
        push: 'pain',
        pull: 'gain',
        anxiety: 'risk',
        habit: 'status quo',
      },
    };
    expect(synthesisDraftFromPhase4Payload({ draft, locked: {} })).toMatchObject({
      universalFrictionPoints: [{ title: 'Excel rework' }],
      fourForces: { push: 'pain' },
    });
  });

  it('reconstructs from locked jtbdStatusQuoSynthesis', () => {
    const locked = {
      jtbdStatusQuoSynthesis: {
        primaryAlternatives: [
          { name: 'Spreadsheets', functionalFailureMode: 'Breaks on overages' },
        ],
        universalFrictionPoints: [
          {
            id: '1',
            title: 'a',
            detail: 'a',
            switchingTrigger: 't',
            jtbdDimensions: [],
          },
          {
            id: '2',
            title: 'b',
            detail: 'b',
            switchingTrigger: 't',
            jtbdDimensions: [],
          },
          {
            id: '3',
            title: 'c',
            detail: 'c',
            switchingTrigger: 't',
            jtbdDimensions: [],
          },
        ],
        fourForces: { push: 'p', pull: 'l', anxiety: 'a', habit: 'h' },
        criticalAdoptionAnxiety: 'IT security',
      },
    } as Phase4Master;

    const result = synthesisDraftFromPhase4Payload({ locked });
    expect(result.universalFrictionPoints).toHaveLength(3);
    expect(result.fourForces.push).toBe('p');
    expect(result.criticalAdoptionAnxiety).toBe('IT security');
    expect(result.primaryAlternatives[0]?.name).toBe('Spreadsheets');
  });
});
