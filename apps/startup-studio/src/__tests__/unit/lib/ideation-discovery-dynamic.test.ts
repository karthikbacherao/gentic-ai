import { describe, expect, it } from 'vitest';
import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import { buildFrameworkQuestionnaire } from '@/lib/ideation/discovery/framework-questionnaire';
import { prefillHypothesisMatrices } from '@/lib/ideation/discovery/prefill-hypotheses';

const idea = (overrides: Partial<ProblemIdea> = {}): ProblemIdea => ({
  id: 'ff_loan',
  title: 'Manual loan ops reconciliation',
  painSummary:
    'Ops leads spend 6 hours every week reconciling lender packs in spreadsheets before funding.',
  sources: ['founder_freeform'],
  evidenceRefs: [],
  tags: [],
  maturity: 'seed',
  flags: [],
  ...overrides,
});

describe('dynamic discovery questionnaire + hypothesis prefill', () => {
  it('generates idea-specific framework follow-ups from freeform seeds', () => {
    const probes = buildFrameworkQuestionnaire({
      frameworkId: 'unbundling_jtbd',
      frameworkLabel: 'Unbundling & JTBD Workarounds',
      vertical: 'FinTech',
      buyer: 'Mid-market',
      ideas: [
        idea(),
        idea({
          id: 'ff_tarpit',
          title: 'Uber for local errands marketplace',
          painSummary: 'We will build an app that connects everyone.',
        }),
      ],
    });

    expect(probes.some((p) => p.id.includes('ff_loan') && p.prompt.includes('Manual loan'))).toBe(
      true,
    );
    expect(probes.some((p) => p.prompt.includes('Uber for local errands'))).toBe(true);
    expect(probes.some((p) => p.id === 'q_who_feels_pain')).toBe(true);
    expect(probes.some((p) => /Job-to-be-Done|Job-to-be-Done|which Job/i.test(p.prompt))).toBe(true);
    expect(probes.every((p) => (p.options || []).length > 0)).toBe(true);
    expect(probes.every((p) => (p.options || []).some((o) => o.value === 'other'))).toBe(true);
  });

  it('prefills editable hypothesis matrices from shortlist + questionnaire', () => {
    const matrices = prefillHypothesisMatrices({
      shortlistedIdeaIds: ['ff_loan'],
      ideas: [
        idea({
          maturity: 'final',
          draftStatement: 'Draft: weekly loan ops reconciliation pain.',
          finalStatement: 'Final: weekly loan ops reconciliation with market signal.',
        }),
      ],
      probes: [
        {
          id: 'q_who_feels_pain',
          prompt: 'who',
          answer: 'Funding coordinators feel this every Friday during lender pack reviews.',
        },
        {
          id: 'q_status_quo_spend',
          prompt: 'spend',
          answer: 'Excel + offshore contractor at about $4k/mo.',
        },
      ],
      frameworkLabel: 'Unbundling & JTBD Workarounds',
      grid: {
        acvFloorUsd: 10_000,
        targetBuyerClass: 'Mid-Market B2B',
        targetVertical: 'FinTech',
      },
    });

    expect(matrices).toHaveLength(1);
    expect(matrices[0].title).toContain('loan ops');
    expect(matrices[0].targetIcp).toMatch(/Funding coordinators/i);
    expect(matrices[0].statusQuo).toMatch(/Excel/i);
    expect(matrices[0].estimatedAcvUsd).toBe(15_000);
    expect(matrices[0].falsificationGate).toMatch(/Pass Gate/i);
    expect(matrices[0].proposedMechanism).toBeTruthy();
    expect(matrices[0].uvp).toBeTruthy();
  });
});
