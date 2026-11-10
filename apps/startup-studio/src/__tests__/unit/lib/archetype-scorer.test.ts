import { describe, expect, it } from 'vitest';
import { scoreArchetype } from '@/lib/founder-fit/scoring/archetype';
import type { Stage2MindsetComplete } from '@/lib/founder-fit/artifacts/stage2-schema';

const techPioneerFixture: Stage2MindsetComplete = {
  anchors: {
    spark: 'tech_driven',
    pivotPersist: 'tech_driven',
    speedPerfection: 'uncomfortable',
    allocation50k: 'tech_driven',
    defensibilityLocus: 'tech_driven',
  },
  selectedProbeIds: [
    'zero_income_resilience',
    'solution_first_bias',
    'architecture_over_customer',
    'scope_compression',
    'gatekeeper_receptivity',
  ],
  probeAnswers: [
    { probeId: 'zero_income_resilience', answer: 'Mission and runway keep me going for a year.' },
    { probeId: 'solution_first_bias', answer: 'I prototyped an API before customer interviews.' },
    {
      probeId: 'architecture_over_customer',
      answer: 'I refined schemas instead of booking discovery calls.',
    },
    { probeId: 'scope_compression', answer: 'Cut features; keep one workflow.' },
    { probeId: 'gatekeeper_receptivity', answer: 'Block IDE until transcripts exist.' },
  ],
};

const domainInsiderFixture: Stage2MindsetComplete = {
  anchors: {
    spark: 'domain_driven',
    pivotPersist: 'domain_driven',
    speedPerfection: 'moderately_comfortable',
    allocation50k: 'domain_driven',
    defensibilityLocus: 'domain_driven',
  },
  selectedProbeIds: [
    'zero_income_resilience',
    'n1_employer_bias',
    'corporate_vs_startup_speed',
    'distribution_wedge',
    'scope_compression',
  ],
  probeAnswers: [
    { probeId: 'zero_income_resilience', answer: 'Domain mission sustains me.' },
    { probeId: 'n1_employer_bias', answer: 'Interview outside my last employer network.' },
    { probeId: 'corporate_vs_startup_speed', answer: 'Drop weekly status theater.' },
    { probeId: 'distribution_wedge', answer: 'Ask five operators for intros.' },
    { probeId: 'scope_compression', answer: 'One ICP only.' },
  ],
};

describe('scoreArchetype', () => {
  it('scores tech pioneer fixture as primary tech_driven with LOCK_IDE_TAB', () => {
    const score = scoreArchetype(techPioneerFixture);
    expect(score.primary).toBe('tech_driven');
    expect(score.primaryLabel).toBe('Emerging Tech Pioneer');
    const sum = Object.values(score.vectors).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 3);
    expect(score.guardrails.map((g) => g.id)).toContain('LOCK_IDE_TAB');
    expect(score.biases.length).toBeGreaterThan(0);
  });

  it('scores domain insider fixture as primary domain_driven', () => {
    const score = scoreArchetype(domainInsiderFixture);
    expect(score.primary).toBe('domain_driven');
    expect(score.secondary).not.toBe(score.primary);
    expect(score.guardrails.map((g) => g.id)).toContain('MANDATE_OUT_OF_NETWORK');
  });
});
