import { describe, expect, it } from 'vitest';
import {
  getLandingCopy,
  programHeadLandingCopy,
  resolveLandingIcp,
  techFounderLandingCopy,
} from '@/cms/launchos-landing';

describe('launchos landing ICP copy', () => {
  it('defaults unknown utm_icp to tech_founder', () => {
    expect(resolveLandingIcp(null)).toBe('tech_founder');
    expect(resolveLandingIcp('')).toBe('tech_founder');
    expect(resolveLandingIcp('something-else')).toBe('tech_founder');
  });

  it('resolves program_head aliases', () => {
    expect(resolveLandingIcp('program_head')).toBe('program_head');
    expect(resolveLandingIcp('PROGRAM')).toBe('program_head');
    expect(resolveLandingIcp('accelerator')).toBe('program_head');
  });

  it('keeps hero copy jargon-free for both ICPs', () => {
    for (const copy of [techFounderLandingCopy, programHeadLandingCopy]) {
      const visible = [
        copy.hero.headline,
        copy.hero.subtitle,
        copy.problems.title,
        ...copy.problems.cards.map((c) => `${c.title} ${c.description}`),
      ].join(' ');
      expect(visible).not.toMatch(/Mom Test|pretotyping|schlep|stage-gated|RAT\b/i);
    }
  });

  it('returns distinct CTAs per ICP', () => {
    expect(getLandingCopy('tech_founder').nav.ctaLabel).toMatch(/Early Access/i);
    expect(getLandingCopy('program_head').nav.ctaLabel).toMatch(/Cohort Audit/i);
  });
});
