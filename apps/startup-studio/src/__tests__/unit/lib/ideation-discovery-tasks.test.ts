import { describe, expect, it } from 'vitest';
import { defaultResearchConfig, type ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';
import { buildDiscoveryTasks } from '@/lib/ideation/discovery/build-tasks';

const idea = (overrides: Partial<ProblemIdea> = {}): ProblemIdea => ({
  id: 'ff_loan',
  title: 'Manual loan ops reconciliation',
  painSummary: 'Ops leads spend 6 hours every week reconciling lender packs.',
  sources: ['founder_freeform'],
  evidenceRefs: [],
  tags: [],
  maturity: 'seed',
  flags: [],
  ...overrides,
});

describe('discovery task table builder', () => {
  it('creates framework interview tasks and per-idea research launch rows', () => {
    const tasks = buildDiscoveryTasks({
      ideas: [idea()],
      frameworkId: 'unbundling_jtbd',
      frameworkLabel: 'Unbundling & JTBD Workarounds',
      researchConfig: defaultResearchConfig(),
      questionnaireComplete: false,
    });

    expect(tasks.some((t) => t.frameworkTaskType === 'questionnaire')).toBe(true);
    expect(tasks.some((t) => t.frameworkTaskType === 'customer_interview')).toBe(true);
    expect(tasks.filter((t) => t.kind === 'research').length).toBeGreaterThan(0);
    expect(tasks.some((t) => t.kind === 'research' && t.researchTaskId === 'reviews')).toBe(true);
  });
});
