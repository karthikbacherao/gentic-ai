import { describe, expect, it } from 'vitest';
import {
  toMarketResearchArchetype,
  validationBudgetBandToUsd,
} from '@/lib/market/primary-market-region';

describe('primary-market-region helpers', () => {
  it('maps validation budget bands to USD midpoints', () => {
    expect(validationBudgetBandToUsd('0_500')).toBe(250);
    expect(validationBudgetBandToUsd('500_2500')).toBe(1500);
    expect(validationBudgetBandToUsd('2500_plus')).toBe(5000);
  });

  it('maps Phase 1 archetypes to Market Research labels', () => {
    expect(toMarketResearchArchetype('venture_scale')).toBe('venture_scale');
    expect(toMarketResearchArchetype('bootstrapped_cashflow')).toBe('bootstrapped');
    expect(toMarketResearchArchetype('side_hustle')).toBe('side_hustle');
  });
});
