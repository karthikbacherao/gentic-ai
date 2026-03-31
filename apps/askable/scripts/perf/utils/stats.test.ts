import { describe, expect, it } from 'vitest';

import { distribution, mean, percentile } from './stats';

describe('stats', () => {
  it('computes mean', () => {
    expect(mean([1, 2, 3])).toBe(2);
  });

  it('computes percentiles on sorted input path', () => {
    const sorted = [10, 20, 30, 40, 50];
    expect(percentile(sorted, 50)).toBeGreaterThanOrEqual(20);
    expect(percentile(sorted, 95)).toBeGreaterThanOrEqual(40);
  });

  it('builds distribution', () => {
    const d = distribution([100, 110, 120, 130, 140]);
    expect(d.count).toBe(5);
    expect(d.min).toBe(100);
    expect(d.max).toBe(140);
    expect(d.p50).toBeGreaterThan(0);
  });
});
