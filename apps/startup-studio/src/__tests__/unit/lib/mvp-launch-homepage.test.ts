import { describe, expect, it } from 'vitest';
import { targetSectionCount } from '@/lib/mvp-launch/homepage/section-count';
import { validateHomepageForLock } from '@/lib/mvp-launch/homepage/validate';
import { prefillHomepageFromIngest } from '@/lib/mvp-launch/homepage/prefill';
import type { Phase71IngestPack } from '@/lib/mvp-launch/ingest/phase71-ingest';
import { emptyHomepageCopyDraft } from '@/lib/mvp-launch/artifacts/schemas';
import { buildMvpBriefHash } from '@/lib/mvp-launch/studio/brief';

function ingest(partial?: Partial<Phase71IngestPack>): Phase71IngestPack {
  return {
    phase71Locked: true,
    releaseName: 'Pulse MVP',
    pathwayId: 'S1',
    features: [
      {
        featId: 'FEAT-1',
        name: 'Core workflow',
        valueSummary: 'Aha',
        moscow: 'must',
        targetRelease: 'v1.0',
        pri: 'P0',
        sev: 'Sev-1',
        effortDays: 5,
        effortCredits: 11,
        deliveryMode: 'software',
        upstreamIds: [],
        journeyIds: [],
        scopeSignal: 'keep',
      },
    ],
    journeys: [
      {
        ujId: 'UJ-1',
        persona: 'Ops lead',
        trigger: 'Manual spreadsheet chaos',
        steps: [{ stepId: 's1', label: 'Open app' }],
        ahaOutcome: 'First report in under 10 minutes',
        featIds: ['FEAT-1'],
      },
    ],
    activationGoals: ['Complete core journey'],
    retentionGoals: ['Return in 7 days'],
    explicitNonGoals: ['No marketplace'],
    beachheadIcpIds: ['ICP-1'],
    wedgeStatement: 'Replace spreadsheet ops for mid-market teams',
    landingPromiseClaims: [{ id: 'c1', claim: 'Ship the report in one click' }],
    mustHaveCount: 1,
    journeyCount: 1,
    ...partial,
  };
}

describe('mvp-launch homepage', () => {
  it('scales section count with complexity', () => {
    expect(targetSectionCount({ mustHaveCount: 2, journeyCount: 2 })).toBe(5);
    expect(targetSectionCount({ mustHaveCount: 4, journeyCount: 3 })).toBe(6);
    expect(targetSectionCount({ mustHaveCount: 8, journeyCount: 4 })).toBe(9);
  });

  it('prefills with final CTA and validates lock', () => {
    const draft = prefillHomepageFromIngest(ingest());
    expect(draft.sections.length).toBeGreaterThanOrEqual(5);
    expect(draft.sections.some((s) => s.kind === 'final_cta')).toBe(true);
    expect(validateHomepageForLock(draft)).toBeNull();
  });

  it('rejects homepage without final CTA', () => {
    const draft = emptyHomepageCopyDraft();
    draft.releaseName = 'X';
    draft.sections = Array.from({ length: 5 }, (_, i) => ({
      id: `s${i}`,
      kind: 'hero' as const,
      headline: 'H',
      body: 'B',
    }));
    expect(validateHomepageForLock(draft)).toMatch(/Final CTA/i);
  });

  it('rebuildNonce changes briefHash so Reset & restart can create a new Studio app', () => {
    const pack = ingest();
    const homepage = prefillHomepageFromIngest(pack);
    const a = buildMvpBriefHash({ homepage, ingest: pack });
    const b = buildMvpBriefHash({ homepage, ingest: pack, rebuildNonce: 'run-2' });
    expect(a).not.toEqual(b);
  });
});
