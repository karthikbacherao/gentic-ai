import { describe, expect, it } from 'vitest';
import { emptyStage1Draft } from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  emptyStage3Draft,
  validateCapabilityFormPage,
  type Stage3CapabilityComplete,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  bandForVerified,
  computeVerifiedScore,
  scoreCompetencies,
} from '@/lib/founder-fit/scoring/competency';
import { deriveResumeSignals } from '@/lib/founder-fit/scoring/resume-signals';

describe('computeVerifiedScore', () => {
  it('matches documented formula', () => {
    // [(5*0.3)+(5*0.4)+(3*0.3)]*2 = (1.5+2.0+0.9)*2 = 8.8
    expect(computeVerifiedScore({ self: 5, resumeSignal: 5, frameworkBenchmark: 3 })).toBe(8.8);
    expect(bandForVerified(8.8)).toBe('superpower');
    expect(bandForVerified(7)).toBe('core');
    expect(bandForVerified(6.4)).toBe('gap');
  });
});

describe('deriveResumeSignals + scoreCompetencies', () => {
  it('boosts tech from full_stack_ai + mirror keywords and classifies gaps', () => {
    const stage1 = emptyStage1Draft();
    stage1.baselines.functionalSuperpower = 'full_stack_ai';
    stage1.baselines.warmNetworkBand = '0_2';
    stage1.baselines.runwayMonths = 3;
    stage1.baselines.commitmentLevel = 'full_time';
    stage1.mirror.techStack = 'Next.js TypeScript AI systems';
    stage1.mirror.domainTenure = '2 years';
    stage1.baselines.executionHistory = 'Shipped APIs';

    const signals = deriveResumeSignals(stage1);
    expect(signals.tech).toBeGreaterThan(signals.gtm);

    const draft: Stage3CapabilityComplete = {
      selfEvals: {
        tech: 5,
        gtm: 2,
        domain: 3,
        product_ux: 4,
        ops: 3,
        capital: 1,
      },
      ikigai: {
        zeroCapitalProblem: 'Workflow automation for SMBs',
        zeroIncomeResilience: 'Personal runway + consulting',
        effortlessWork: 'System design and prototyping',
      },
    };

    const score = scoreCompetencies({ draft, stage1 });
    expect(score.rows).toHaveLength(6);
    const tech = score.rows.find((r) => r.id === 'tech');
    expect(tech?.verified).toBeGreaterThan(7);
    expect(score.classified.gaps).toContain('capital');
    expect(score.playbook.some((p) => p.gap === 'capital')).toBe(true);
    const capitalPlay = score.playbook.find((p) => p.gap === 'capital');
    expect(capitalPlay?.agent).toMatch(/unit-econ/i);
    expect(capitalPlay?.fractional).toBeTruthy();
    expect(capitalPlay?.cofounder).toBeTruthy();
    expect(capitalPlay?.upskill).toBeTruthy();
  });
});

describe('validateCapabilityFormPage', () => {
  it('gates self-eval and ikigai pages independently', () => {
    const empty = emptyStage3Draft();
    expect(validateCapabilityFormPage('self_eval', empty)).toBeTruthy();

    const withSelf: Stage3CapabilityComplete = {
      selfEvals: {
        tech: 5,
        gtm: 2,
        domain: 3,
        product_ux: 4,
        ops: 3,
        capital: 2,
      },
      ikigai: {
        zeroCapitalProblem: '',
        zeroIncomeResilience: '',
        effortlessWork: '',
      },
    };
    expect(validateCapabilityFormPage('self_eval', withSelf)).toBeNull();
    expect(validateCapabilityFormPage('ikigai', withSelf)).toBeTruthy();
    expect(
      validateCapabilityFormPage('ikigai', {
        ...withSelf,
        ikigai: {
          zeroCapitalProblem: 'Lease extraction friction',
          zeroIncomeResilience: 'PropTech ops automation',
          effortlessWork: 'AI document pipelines late nights',
        },
      }),
    ).toBeNull();
  });
});
