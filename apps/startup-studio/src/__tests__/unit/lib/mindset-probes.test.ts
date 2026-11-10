import { describe, expect, it } from 'vitest';
import { generateMindsetProbes, inferDomainTenureYears } from '@/lib/founder-fit/probes/rule-engine';

describe('inferDomainTenureYears', () => {
  it('parses year counts from mirror text', () => {
    expect(inferDomainTenureYears('8 years B2B SaaS')).toBe(8);
    expect(inferDomainTenureYears('a decade in logistics')).toBe(10);
    expect(inferDomainTenureYears('early career')).toBeNull();
  });
});

describe('generateMindsetProbes', () => {
  it('always returns 5 probes including zero-income resilience', () => {
    const probes = generateMindsetProbes({
      functionalSuperpower: 'enterprise_sales',
      warmNetworkBand: '3_10',
      commitmentLevel: 'full_time',
      ventureArchetype: 'venture_scale',
      pushbackIntensity: 'low',
      domainTenureYears: 2,
    });
    expect(probes).toHaveLength(5);
    expect(probes[0].id).toBe('zero_income_resilience');
    expect(probes.every((p) => p.prompt.length > 10)).toBe(true);
  });

  it('adds tech + tenure + part-time + high pushback probes for Stage 1 fixture', () => {
    const probes = generateMindsetProbes({
      functionalSuperpower: 'full_stack_ai',
      warmNetworkBand: '0_2',
      commitmentLevel: 'part_time',
      ventureArchetype: 'bootstrapped_cashflow',
      pushbackIntensity: 'high',
      domainTenureText: '12 years enterprise domain ops',
      techStackText: 'custom AI pipeline architectures and WebSockets engines',
    });
    const ids = probes.map((p) => p.id);
    expect(ids).toContain('zero_income_resilience');
    expect(ids).toContain('solution_first_bias');
    expect(ids).toContain('n1_employer_bias');
    expect(ids).toContain('scope_compression');
    expect(ids).toContain('gatekeeper_receptivity');
    expect(probes).toHaveLength(5);
    expect(probes.find((p) => p.id === 'solution_first_bias')?.prompt).toMatch(
      /willingness-to-pay relative to writing production code/i,
    );
    expect(probes.find((p) => p.id === 'zero_income_resilience')?.prompt).toMatch(
      /zero revenue for the entire first 12 months/i,
    );
  });
});
