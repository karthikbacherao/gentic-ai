import { describe, expect, it } from 'vitest';
import {
  CREDITS_PER_DAY,
  DEFAULT_CREDIT_BUDGET,
  DEFAULT_DAY_CAP,
  creditsToDays,
  daysToCredits,
  effectiveCreditBudget,
} from '@/lib/mvp/budget/credits';
import {
  engDaysTowardBudget,
  sumMustHaveConciergeDays,
  sumMustHaveSoftwareCredits,
  sumMustHaveSoftwareDays,
} from '@/lib/mvp/ruthless/effort-sum';

describe('mvp credits mapping', () => {
  it('maps 45 days → 100 credits', () => {
    expect(daysToCredits(DEFAULT_DAY_CAP)).toBe(DEFAULT_CREDIT_BUDGET);
    expect(CREDITS_PER_DAY).toBeCloseTo(100 / 45, 5);
  });

  it('maps 1 day → ≈ 2.22 credits', () => {
    expect(daysToCredits(1)).toBeCloseTo(2.22, 2);
    expect(creditsToDays(100)).toBeCloseTo(45, 2);
  });

  it('scales credit budget when day cap tightens', () => {
    expect(effectiveCreditBudget(45)).toBe(100);
    expect(effectiveCreditBudget(23)).toBe(Math.round(23 * CREDITS_PER_DAY));
  });

  it('counts hybrid 50% and concierge 0 toward eng budget', () => {
    const features = [
      {
        moscow: 'must',
        targetRelease: 'v1.0',
        deliveryMode: 'software',
        effortDays: 10,
      },
      {
        moscow: 'must',
        targetRelease: 'v1.0',
        deliveryMode: 'hybrid',
        effortDays: 10,
      },
      {
        moscow: 'must',
        targetRelease: 'v1.0',
        deliveryMode: 'concierge',
        effortDays: 8,
      },
      {
        moscow: 'should',
        targetRelease: 'v1.0',
        deliveryMode: 'software',
        effortDays: 20,
      },
    ];
    expect(engDaysTowardBudget(features[0])).toBe(10);
    expect(engDaysTowardBudget(features[1])).toBe(5);
    expect(engDaysTowardBudget(features[2])).toBe(0);
    expect(sumMustHaveSoftwareDays(features)).toBe(15);
    expect(sumMustHaveSoftwareCredits(features)).toBe(daysToCredits(15));
    expect(sumMustHaveConciergeDays(features)).toBe(8 + 5);
  });
});
