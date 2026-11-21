import { describe, expect, it } from 'vitest';
import { buildHeroVisualSpec } from '@/lib/marketing/hero-visual';
import { loadHomepageCopy } from '@/lib/marketing/load-homepage-copy';

describe('marketing homepage helpers', () => {
  it('builds a deterministic visual from product copy', () => {
    const a = buildHeroVisualSpec('Pulse Ops · mid-market');
    const b = buildHeroVisualSpec('Pulse Ops · mid-market');
    expect(a).toEqual(b);
    expect(a.monogram).toHaveLength(2);
    expect(a.gradientFrom).toMatch(/^#/);
  });

  it('falls back to CMS homepage sections when no homepage-copy.json', () => {
    const homepage = loadHomepageCopy();
    expect(homepage.sections.some((s) => s.kind === 'hero')).toBe(true);
    expect(homepage.sections.some((s) => s.kind === 'final_cta')).toBe(true);
    expect(homepage.productName).toBeTruthy();
  });
});
