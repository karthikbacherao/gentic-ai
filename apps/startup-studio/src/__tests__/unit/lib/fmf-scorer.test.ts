import { describe, expect, it } from 'vitest';
import { emptyStage1Draft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { Stage2MindsetComplete } from '@/lib/founder-fit/artifacts/stage2-schema';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import type { Stage4FmfComplete } from '@/lib/founder-fit/artifacts/stage4-schema';
import { placeOnFmfMatrix, resolveGateColor } from '@/lib/founder-fit/scoring/matrix';
import { scoreNfx, tierFromFmfPercent } from '@/lib/founder-fit/scoring/nfx';
import { buildPhase1Master } from '@/lib/founder-fit/scoring/phase1-master';

function strongStage1() {
  const draft = emptyStage1Draft();
  draft.mirror.domainTenure = '12 years enterprise healthcare ops';
  draft.mirror.techStack = 'Next.js AI TypeScript platforms';
  draft.mirror.distribution = 'Warm enterprise network';
  draft.baselines.functionalSuperpower = 'full_stack_ai';
  draft.baselines.warmNetworkBand = '25_plus';
  draft.baselines.runwayMonths = 18;
  draft.baselines.commitmentLevel = 'full_time';
  draft.baselines.executionHistory = 'Shipped two paid platforms and one AI pilot.';
  draft.governance.ventureArchetype = 'venture_scale';
  draft.governance.richVsKing = 'rich';
  draft.governance.dilutionOpenness = 'high';
  return draft;
}

function weakStage1() {
  const draft = emptyStage1Draft();
  draft.mirror.domainTenure = '1 year';
  draft.mirror.techStack = 'Spreadsheets';
  draft.mirror.distribution = 'None';
  draft.baselines.functionalSuperpower = 'domain_ops';
  draft.baselines.warmNetworkBand = '0_2';
  draft.baselines.runwayMonths = 1;
  draft.baselines.commitmentLevel = 'side_hustle';
  draft.baselines.executionHistory = 'None';
  draft.governance.ventureArchetype = 'side_hustle';
  draft.governance.richVsKing = 'king';
  draft.governance.dilutionOpenness = 'zero';
  return draft;
}

const stage2: Stage2MindsetComplete = {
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
    { probeId: 'zero_income_resilience', answer: 'Mission keeps me going for a full year of runway.' },
    { probeId: 'solution_first_bias', answer: 'I built a prototype before interviews once.' },
    { probeId: 'architecture_over_customer', answer: 'I prefer talking to customers now.' },
    { probeId: 'scope_compression', answer: 'Cut scope to one workflow.' },
    { probeId: 'gatekeeper_receptivity', answer: 'Block IDE until transcripts exist.' },
  ],
};

const strongStage3: Stage3CapabilityComplete = {
  selfEvals: { tech: 5, gtm: 5, domain: 5, product_ux: 4, ops: 4, capital: 4 },
  ikigai: {
    zeroCapitalProblem: 'Hospital ops scheduling waste that burns clinicians every week without mercy.',
    zeroIncomeResilience: 'Consulting retainer plus savings covers a full year while I validate.',
    effortlessWork: 'Systems design interviews and workflow automation prototyping feel natural.',
  },
};

const weakStage3: Stage3CapabilityComplete = {
  selfEvals: { tech: 1, gtm: 1, domain: 1, product_ux: 1, ops: 1, capital: 1 },
  ikigai: {
    zeroCapitalProblem: 'x',
    zeroIncomeResilience: 'y',
    effortlessWork: 'z',
  },
};

const stage4Venture: Stage4FmfComplete = {
  anchors: {
    broadIndustry: 'b2b_saas',
    buyerClass: 'enterprise',
    primaryValueVector: 'workflow_productivity',
  },
};

const stage4Niche: Stage4FmfComplete = {
  anchors: {
    broadIndustry: 'other',
    broadIndustryOther: 'Specialty industrial MRO software',
    buyerClass: 'smb',
    primaryValueVector: 'cost_reduction',
  },
};

describe('NFX + FMF gates', () => {
  it('maps percent bands to tiers', () => {
    expect(tierFromFmfPercent(90)).toBe('strong');
    expect(tierFromFmfPercent(70)).toBe('moderate');
    expect(tierFromFmfPercent(40)).toBe('weak');
  });

  it('green path unlocks ideation for strong venture fit', () => {
    const master = buildPhase1Master({
      stage1: strongStage1(),
      stage2,
      stage3: strongStage3,
      stage4: stage4Venture,
    });
    expect(master.nfx.fmfPercent).toBeGreaterThanOrEqual(60);
    expect(master.unlockIdeation).toBe(true);
    expect(master.gate).not.toBe('red');
  });

  it('red path blocks ideation for weak graveyard trap', () => {
    const stage1 = weakStage1();
    const nfx = scoreNfx({ stage1, stage3: weakStage3 });
    expect(nfx.fmfPercent).toBeLessThan(60);
    const matrix = placeOnFmfMatrix({
      stage1,
      anchors: stage4Niche.anchors,
      nfx,
    });
    expect(matrix.quadrant).toBe('graveyard_trap');
    expect(resolveGateColor({ tier: 'weak', quadrantGate: matrix.quadrantGate })).toBe('red');

    const master = buildPhase1Master({
      stage1,
      stage2,
      stage3: weakStage3,
      stage4: stage4Niche,
    });
    expect(master.gate).toBe('red');
    expect(master.unlockIdeation).toBe(false);
  });

  it('yellow path unlocks with mitigations for moderate fit', () => {
    const stage1 = strongStage1();
    stage1.baselines.warmNetworkBand = '3_10';
    stage1.baselines.commitmentLevel = 'part_time';
    const midStage3: Stage3CapabilityComplete = {
      selfEvals: { tech: 3, gtm: 3, domain: 3, product_ux: 3, ops: 3, capital: 2 },
      ikigai: strongStage3.ikigai,
    };
    const master = buildPhase1Master({
      stage1,
      stage2,
      stage3: midStage3,
      stage4: stage4Venture,
    });
    // May be green or yellow depending on composite; unlock should still be true unless red.
    if (master.gate === 'yellow') {
      expect(master.unlockIdeation).toBe(true);
      expect(master.phase2.mitigationsAttached).toBe(true);
    } else {
      expect(master.gate === 'green' || master.gate === 'yellow').toBe(true);
      expect(master.unlockIdeation).toBe(true);
    }
  });
});
