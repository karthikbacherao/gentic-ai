/**
 * Phase 5 unit coverage: pathways, VPC matrix rules, RAT ranking, provider resolve, exit gate.
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  validateFormulationForLock,
  type FormulationDraft,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  emptyLeanCanvasDraft,
  validateCanvasForLock,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  computeRiskScore,
  emptyRatDraft,
  rankAssumptions,
  validateRatTop3,
  type RatAssumption,
} from '@/lib/hypothesis/artifacts/rat-schema';
import { evaluatePhase5ExitGate } from '@/lib/hypothesis/gate/exit-gate';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';
import { selectHypothesisPathway } from '@/lib/hypothesis/pathways/select-hypothesis-pathway';
import { selectBusinessPathway } from '@/lib/hypothesis/pathways/select-business-pathway';
import { resolveHypothesisProvider } from '@/lib/hypothesis/provider/resolve-provider';
import { stubHypothesisProvider } from '@/lib/hypothesis/provider/stub-provider';

const ingestFixture: Phase4IngestPack = {
  phase4Locked: true,
  beachheads: [
    {
      segmentId: 'icp-01',
      name: 'Asset Managers',
      painConfirmationPercent: 85,
      quantifiedStatusQuoLoss: '$18k/yr',
      pilotOptInCount: 10,
    },
  ],
  frictions: [
    {
      id: 'FRIC-01',
      title: 'Manual rework',
      detail: '8–12 hrs/lease',
      switchingTrigger: '10-day diligence',
    },
    {
      id: 'FRIC-02',
      title: 'BPO cost',
      detail: '$350–$500/lease',
      switchingTrigger: 'Deal room batch',
    },
    {
      id: 'FRIC-03',
      title: 'ERP disconnect',
      detail: 'CAM leakage',
      switchingTrigger: 'Q4 recon',
    },
  ],
  alternatives: [{ name: 'Excel', functionalFailureMode: 'Manual rekey' }],
  fourForces: {
    push: 'Rework drag',
    pull: 'Audit-ready automation',
    anxiety: 'AI hallucination fear',
    habit: 'Spreadsheet + BPO',
  },
  criticalAdoptionAnxiety: 'AI hallucination fear',
  guardrails: ['No live Yardi API in v1'],
  designPartnerWarmPoolSize: 21,
  targetAcvFloorUsd: 14500,
  founderTrack: 'bootstrapped',
};

function baseMatrixRow(i: number) {
  return {
    frictionId: `FRIC-0${i}`,
    frictionLabel: `Pain ${i}`,
    kind: 'friction' as const,
    quantifiedStatusQuo: `Status quo ${i}`,
    mvpReliever: `Reliever ${i}`,
    featureId: `FEAT-0${i}`,
    v2Exclusion: '',
  };
}

describe('hypothesis pathways', () => {
  it('defaults bootstrapped track to A1 and B1; disqualifies A4', () => {
    const hyp = selectHypothesisPathway({ track: 'bootstrapped' });
    expect(hyp.selected).toBe('A1_strategyzer_xyz');
    expect(hyp.disqualified).toContain('A4_sequoia_future_back');

    const biz = selectBusinessPathway({ track: 'bootstrapped' });
    expect(biz.selected).toBe('B1_lean_canvas_nfx');
  });

  it('allows A2/A3 overrides and rejects A4 on bootstrapped', () => {
    expect(
      selectHypothesisPathway({
        track: 'bootstrapped',
        override: 'A2_yc_hair_on_fire',
      }).selected,
    ).toBe('A2_yc_hair_on_fire');
    expect(
      selectHypothesisPathway({
        track: 'bootstrapped',
        override: 'A4_sequoia_future_back',
      }).selected,
    ).toBe('A1_strategyzer_xyz');
  });

  it('honors explicit pathway selection for generate (A3)', async () => {
    const result = await stubHypothesisProvider.generateFormulation({
      ingest: ingestFixture,
      pathway: 'A3_hbs_switching',
    });
    expect(result.data.hypothesisPathwayId).toBe('A3_hbs_switching');
    expect(result.data.a3?.switchingNarrative).toBeTruthy();
  });

  it('recommends B3 for venture track by default', () => {
    expect(selectBusinessPathway({ track: 'venture' }).recommended).toBe(
      'B3_sequoia_unit_econ',
    );
  });
});

describe('formulation validation (VPC 1:1)', () => {
  it('rejects A4 and duplicate feature ids', () => {
    const draft: FormulationDraft = {
      hypothesisPathwayId: 'A4_sequoia_future_back',
      painFeatureMatrix: [baseMatrixRow(1)],
      phase4GuardrailsAcknowledged: [],
    };
    expect(validateFormulationForLock(draft)).toMatch(/A4/);

    const dup: FormulationDraft = {
      hypothesisPathwayId: 'A2_yc_hair_on_fire',
      painFeatureMatrix: [
        baseMatrixRow(1),
        { ...baseMatrixRow(2), featureId: 'FEAT-01' },
      ],
      phase4GuardrailsAcknowledged: [],
      a2: {
        bottleneck: 'x',
        statusQuoBaseline: 'y',
        tenXTarget: '10x',
        ahaMoment: 'z',
        speedOrCostMultiple: 10,
        wedgeFeatureId: 'FEAT-01',
      },
    };
    expect(validateFormulationForLock(dup)).toMatch(/Duplicate feature/);
  });

  it('rejects empty matrix and >5 rows', () => {
    expect(
      validateFormulationForLock({
        hypothesisPathwayId: 'A1_strategyzer_xyz',
        painFeatureMatrix: [],
        phase4GuardrailsAcknowledged: [],
      }),
    ).toMatch(/1–5/);

    expect(
      validateFormulationForLock({
        hypothesisPathwayId: 'A2_yc_hair_on_fire',
        painFeatureMatrix: [1, 2, 3, 4, 5, 6].map(baseMatrixRow),
        phase4GuardrailsAcknowledged: [],
        a2: {
          bottleneck: 'x',
          statusQuoBaseline: 'y',
          tenXTarget: '10x',
          ahaMoment: 'z',
          speedOrCostMultiple: 10,
          wedgeFeatureId: 'FEAT-01',
        },
      }),
    ).toMatch(/1–5/);
  });

  it('rejects A2 wedge / A3 reliever missing from matrix', () => {
    const a2: FormulationDraft = {
      hypothesisPathwayId: 'A2_yc_hair_on_fire',
      painFeatureMatrix: [baseMatrixRow(1)],
      phase4GuardrailsAcknowledged: [],
      a2: {
        bottleneck: 'x',
        statusQuoBaseline: 'y',
        tenXTarget: '10x',
        ahaMoment: 'z',
        speedOrCostMultiple: 10,
        wedgeFeatureId: 'FEAT-99',
      },
    };
    expect(validateFormulationForLock(a2)).toMatch(/wedge feature/);

    const a3: FormulationDraft = {
      hypothesisPathwayId: 'A3_hbs_switching',
      painFeatureMatrix: [baseMatrixRow(1)],
      phase4GuardrailsAcknowledged: [],
      a3: {
        push: 'p',
        pull: 'l',
        anxiety: 'a',
        habit: 'h',
        switchingNarrative: 'n',
        primaryRelieverFeatureId: 'FEAT-99',
      },
    };
    expect(validateFormulationForLock(a3)).toMatch(/primary reliever/);
  });

  it('rejects empty canvas blocks and missing moats', () => {
    expect(validateCanvasForLock(emptyLeanCanvasDraft())).toMatch(/empty|moats/i);
  });
});

describe('RAT ranking + Top 3', () => {
  it('boosts CRITICAL above HIGH at equal base score', () => {
    const a: RatAssumption = {
      id: 'A',
      category: 'solution',
      statement: 's',
      riskLevel: 'HIGH',
      whyItMatters: 'w',
      impactIfWrong: 5,
      evidenceStrength: 2,
      riskScore: computeRiskScore(5, 2),
      phase6Experiment: 'e',
      passFailCriterion: 'p',
      suggestedPhase6Instrument: 'smoke_landing',
    };
    const b: RatAssumption = { ...a, id: 'B', riskLevel: 'CRITICAL' };
    expect(rankAssumptions([a, b])[0].id).toBe('B');
  });

  it('requires exactly 3 top ids present in ledger', () => {
    expect(validateRatTop3(emptyRatDraft())).toMatch(/at least 3/i);

    const assumptions: RatAssumption[] = [1, 2, 3].map((i) => ({
      id: `RAT-${i}`,
      category: 'solution' as const,
      statement: 's',
      riskLevel: 'HIGH' as const,
      whyItMatters: 'w',
      impactIfWrong: 4,
      evidenceStrength: 2,
      riskScore: computeRiskScore(4, 2),
      phase6Experiment: 'e',
      passFailCriterion: 'p',
      suggestedPhase6Instrument: 'smoke_landing' as const,
    }));
    expect(
      validateRatTop3({
        assumptions,
        top3AssumptionIds: ['RAT-1', 'RAT-2'],
        backlogAssumptionIds: ['RAT-3'],
      }),
    ).toMatch(/exactly Top 3/i);
    expect(
      validateRatTop3({
        assumptions,
        top3AssumptionIds: ['RAT-1', 'RAT-2', 'MISSING'],
        backlogAssumptionIds: [],
      }),
    ).toMatch(/not in the assumption ledger/);
  });
});

describe('provider resolve (model-agnostic)', () => {
  afterEach(() => {
    delete process.env.LAUNCHOS_HYPOTHESIS_PROVIDER;
  });

  it('forces stub when LAUNCHOS_HYPOTHESIS_PROVIDER=stub', () => {
    process.env.LAUNCHOS_HYPOTHESIS_PROVIDER = 'stub';
    expect(resolveHypothesisProvider().id).toBe('stub');
  });

  it('stub provider returns formulation/canvas/rats without throwing', async () => {
    const f = await stubHypothesisProvider.generateFormulation({
      ingest: ingestFixture,
      pathway: 'A1_strategyzer_xyz',
    });
    expect(f.providerId).toBe('stub');
    expect(f.data.painFeatureMatrix.length).toBeGreaterThan(0);

    const c = await stubHypothesisProvider.generateLeanCanvas({
      ingest: ingestFixture,
      formulation: f.data,
      pathway: 'B1_lean_canvas_nfx',
    });
    expect(c.data.b1?.blocks).toHaveLength(9);

    const r = await stubHypothesisProvider.extractRats({
      ingest: ingestFixture,
      formulation: f.data,
      canvas: c.data,
    });
    expect(r.data.length).toBeGreaterThanOrEqual(3);
  });
});

describe('exit gate criteria', () => {
  it('fails when Top 3 RATs missing even if formulation/canvas valid', async () => {
    const formulation = {
      ...(
        await stubHypothesisProvider.generateFormulation({
          ingest: ingestFixture,
          pathway: 'A1_strategyzer_xyz',
        })
      ).data,
      phase4GuardrailsAcknowledged: [...ingestFixture.guardrails],
    };
    const canvas = (
      await stubHypothesisProvider.generateLeanCanvas({
        ingest: ingestFixture,
        formulation,
        pathway: 'B1_lean_canvas_nfx',
      })
    ).data;
    const gate = evaluatePhase5ExitGate({
      formulation,
      canvas,
      rat: emptyRatDraft(),
      ingest: ingestFixture,
    });
    expect(gate.passed).toBe(false);
    expect(gate.criteria.find((c) => c.id === 'rat_top3')?.passed).toBe(false);
    expect(gate.criteria.find((c) => c.id === 'lock_ide_tab')?.passed).toBe(true);
  });
});
