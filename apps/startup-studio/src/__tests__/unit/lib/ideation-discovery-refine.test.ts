import { describe, expect, it } from 'vitest';
import { finalizeDiscoveryIdeas } from '@/lib/ideation/discovery/finalize-ideas';
import { refineDiscoveryIdeas } from '@/lib/ideation/discovery/refine-ideas';
import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';

const baseIdea = (overrides: Partial<ProblemIdea> = {}): ProblemIdea => ({
  id: 'ff_1',
  title: 'Manual loan ops reconciliation',
  painSummary:
    'Ops leads spend six hours every week reconciling lender packs in spreadsheets before funding.',
  sources: ['founder_freeform'],
  evidenceRefs: [],
  tags: [],
  maturity: 'seed',
  flags: [],
  ...overrides,
});

describe('discovery refine + finalize', () => {
  it('flags tarpit / solution-first patterns and drafts an initial statement', () => {
    const refined = refineDiscoveryIdeas({
      ideas: [
        baseIdea({
          title: 'Uber for local errands marketplace',
          painSummary: 'We will build an app that connects everyone for errands.',
        }),
      ],
      probes: [
        {
          id: 'q_who_feels_pain',
          prompt: 'who',
          answer: 'Ops coordinators feel this every Friday during funding reviews.',
        },
      ],
      frameworkId: 'unbundling_jtbd',
      frameworkLabel: 'Unbundling & JTBD Workarounds',
      grid: {
        acvFloorUsd: 10_000,
        disqualifiedCategories: ['Consumer B2C Applications'],
        allowedModels: ['B2B SaaS'],
        targetVertical: 'PropTech',
        targetBuyerClass: 'Mid-market',
      },
    });

    expect(refined[0].maturity).toBe('initial_draft');
    expect(refined[0].isTarpit).toBe(true);
    expect(refined[0].flags.some((f) => f.code === 'tarpit')).toBe(true);
    expect(refined[0].flags.some((f) => f.code === 'solution_first')).toBe(true);
    expect(refined[0].draftStatement).toContain('Problem draft');
  });

  it('finalizes ideas with research evidence notes', () => {
    const finalized = finalizeDiscoveryIdeas([
      {
        ...baseIdea({
          maturity: 'initial_draft',
          draftStatement: 'Draft: weekly loan ops reconciliation pain.',
        }),
      },
      {
        id: 'res_1',
        title: 'G2 complaint cluster',
        painSummary: 'Reviewers cite manual lender pack reconciliation weekly.',
        sources: ['agent_synthesis'],
        evidenceRefs: ['https://example.com/r1'],
        tags: ['research'],
        maturity: 'seed',
        flags: [],
      },
    ]);

    expect(finalized.every((idea) => idea.maturity === 'final')).toBe(true);
    expect(finalized[0].finalStatement).toContain('Market signal');
    expect(finalized[1].finalStatement).toContain('Citations');
  });
});
