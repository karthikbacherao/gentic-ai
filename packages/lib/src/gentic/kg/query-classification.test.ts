import { describe, expect, it } from 'vitest';
import { classifyKnowledgeQuery } from './query-classification';

describe('classifyKnowledgeQuery', () => {
  it('classifies troubleshoot intent from rules', () => {
    const result = classifyKnowledgeQuery({
      query: `Why is SSO login failing with error 500?`,
    });
    expect(result.primaryIntent).toBe(`troubleshoot`);
    expect(result.labels.some((l) => l.value === `troubleshoot`)).toBe(true);
    expect(result.classifier).toBe(`rules`);
  });

  it('classifies policy_check intent', () => {
    const result = classifyKnowledgeQuery({
      query: `Is remote work allowed under our HR policy?`,
    });
    expect(result.primaryIntent).toBe(`policy_check`);
  });

  it('reads domain and risk from context', () => {
    const result = classifyKnowledgeQuery({
      query: `reset MFA`,
      context: { domain: `billing`, risk_class: `low` },
    });
    expect(result.labels.some((l) => l.kind === `domain` && l.value === `billing`)).toBe(
      true,
    );
    expect(result.labels.some((l) => l.kind === `risk` && l.value === `low`)).toBe(true);
  });

  it('flags elevated risk from sensitive terms in query', () => {
    const result = classifyKnowledgeQuery({
      query: `Where is the customer password stored?`,
    });
    expect(result.labels.some((l) => l.value === `elevated`)).toBe(true);
  });
});
