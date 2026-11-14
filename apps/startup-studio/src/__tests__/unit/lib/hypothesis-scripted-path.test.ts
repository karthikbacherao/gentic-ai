/**
 * Scripted Phase 5 path (H4.1): stub formulation → Lean Canvas → RAT → Phase 5 master
 * with Pretotyping unlock gateway. Pure engine path (no HTTP / DB).
 */
import { describe, expect, it } from 'vitest';
import {
  stage51FormulationSchema,
  validateFormulationForLock,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  stage52LeanCanvasSchema,
  validateCanvasForLock,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  rankAssumptions,
  validateRatTop3,
} from '@/lib/hypothesis/artifacts/rat-schema';
import { phase5MasterSchema } from '@/lib/hypothesis/artifacts/phase5-master-schema';
import {
  FORMULATION_ARTIFACT_KEY,
  CANVAS_ARTIFACT_KEY,
  PHASE5_MASTER_ARTIFACT_KEY,
} from '@/lib/hypothesis/artifacts/keys';
import { evaluatePhase5ExitGate } from '@/lib/hypothesis/gate/exit-gate';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';
import { selectHypothesisPathway } from '@/lib/hypothesis/pathways/select-hypothesis-pathway';
import { selectBusinessPathway } from '@/lib/hypothesis/pathways/select-business-pathway';
import { stubHypothesisProvider } from '@/lib/hypothesis/provider/stub-provider';

const ingest: Phase4IngestPack = {
  phase4Locked: true,
  beachheads: [
    {
      segmentId: 'icp-01',
      name: 'CRE Asset Managers',
      painConfirmationPercent: 85.7,
      quantifiedStatusQuoLoss: '$18,500–$38,000/yr',
      pilotOptInCount: 12,
    },
    {
      segmentId: 'icp-02',
      name: 'RE Controllers',
      painConfirmationPercent: 83.3,
      quantifiedStatusQuoLoss: '$38k/yr CAM leakage',
      pilotOptInCount: 9,
    },
  ],
  frictions: [
    {
      id: 'FRIC-01',
      title: 'Senior Rework Drag',
      detail: '8–12 hrs/lease manual checks',
      switchingTrigger: '10-day diligence window',
    },
    {
      id: 'FRIC-02',
      title: 'Legal BPO Cost & Latency',
      detail: '$350–$500/lease; 3–7 day wait',
      switchingTrigger: 'Deal-room batch',
    },
    {
      id: 'FRIC-03',
      title: 'Legacy ERP Disconnect',
      detail: 'Yardi/MRI CSV prep + unbilled CAM',
      switchingTrigger: 'Annual CAM recon',
    },
  ],
  alternatives: [
    { name: 'In-house Excel', functionalFailureMode: 'Manual rekey' },
    { name: 'Legal BPO', functionalFailureMode: 'Latency breaks diligence' },
  ],
  fourForces: {
    push: 'Rework + BPO cost',
    pull: 'Audit-ready automation',
    anxiety: 'AI hallucination fear',
    habit: 'Spreadsheet + BPO + ERP modules',
  },
  criticalAdoptionAnxiety: 'AI hallucination fear without citation UX',
  guardrails: ['No live Yardi API in v1', 'Citations required on every field'],
  designPartnerWarmPoolSize: 21,
  targetAcvFloorUsd: 14500,
  primaryHypothesisTitle: 'AI lease abstraction for mid-market CRE',
  targetIcpHint: 'Mid-market CRE Asset Managers / Controllers',
  statusQuoHint: 'Excel + BPO',
  quantifiedPainHint: '$18.5k–$38k/yr leakage and fees',
  founderTrack: 'bootstrapped',
};

describe('hypothesis scripted path (Phase 4 → Phase 5 → Pretotyping gateway)', () => {
  it('stub A1 formulation → B1 canvas → Top 3 RATs → phase6Gateway UNLOCKS pretotyping', async () => {
    const hypPath = selectHypothesisPathway({ track: ingest.founderTrack });
    const bizPath = selectBusinessPathway({ track: ingest.founderTrack });
    expect(hypPath.selected).toBe('A1_strategyzer_xyz');
    expect(bizPath.selected).toBe('B1_lean_canvas_nfx');

    // Stage 5.1 — Formulation
    const formulationResult = await stubHypothesisProvider.generateFormulation({
      ingest,
      pathway: hypPath.selected,
    });
    const formulation = {
      ...formulationResult.data,
      phase4GuardrailsAcknowledged: [...ingest.guardrails],
    };
    expect(formulation.painFeatureMatrix.length).toBeGreaterThanOrEqual(3);
    expect(formulation.painFeatureMatrix.length).toBeLessThanOrEqual(5);
    expect(formulation.painFeatureMatrix.some((r) => r.kind === 'anxiety')).toBe(true);
    expect(formulation.a1?.variants.length).toBeGreaterThanOrEqual(1);
    expect(formulation.a1?.masterHypothesis.xyzPrediction.minPaidDepositsOrLois).toBeGreaterThan(0);
    expect(validateFormulationForLock(formulation)).toBeNull();

    const stage51 = stage51FormulationSchema.parse({
      status: 'COMPLETED & LOCKED',
      schemaVersion: '5.1.0',
      hypothesisPathwayId: formulation.hypothesisPathwayId,
      painFeatureMatrix: formulation.painFeatureMatrix,
      phase4GuardrailsAcknowledged: formulation.phase4GuardrailsAcknowledged,
      a1: formulation.a1,
    });
    expect(stage51.status).toBe('COMPLETED & LOCKED');

    // Stage 5.2 — Lean Canvas + moats
    const canvasResult = await stubHypothesisProvider.generateLeanCanvas({
      ingest,
      formulation,
      pathway: bizPath.selected,
    });
    const canvas = {
      ...canvasResult.data,
      formulationRef: FORMULATION_ARTIFACT_KEY,
    };
    expect(canvas.b1?.blocks).toHaveLength(9);
    expect(canvas.b1?.moats.immediate.length).toBeGreaterThanOrEqual(1);
    expect(canvas.b1?.moats.longRun.length).toBeGreaterThanOrEqual(1);
    expect(validateCanvasForLock(canvas)).toBeNull();

    const stage52 = stage52LeanCanvasSchema.parse({
      status: 'COMPLETED & LOCKED',
      schemaVersion: '5.1.0',
      businessPathwayId: canvas.businessPathwayId,
      formulationRef: FORMULATION_ARTIFACT_KEY,
      b1: canvas.b1,
    });
    expect(stage52.b1?.blocks).toHaveLength(9);

    // Stage 5.3 — RAT + exit gate
    const ratsResult = await stubHypothesisProvider.extractRats({
      ingest,
      formulation,
      canvas,
    });
    const ranked = rankAssumptions(ratsResult.data);
    expect(ranked.length).toBeGreaterThanOrEqual(3);
    const ratDraft = {
      assumptions: ranked,
      top3AssumptionIds: ranked.slice(0, 3).map((a) => a.id),
      backlogAssumptionIds: ranked.slice(3).map((a) => a.id),
    };
    expect(validateRatTop3(ratDraft)).toBeNull();
    expect(ratDraft.top3AssumptionIds).toHaveLength(3);

    const gate = evaluatePhase5ExitGate({ formulation, canvas, rat: ratDraft, ingest });
    expect(gate.passed).toBe(true);
    expect(gate.criteria.every((c) => c.passed)).toBe(true);

    const master = phase5MasterSchema.parse({
      status: 'COMPLETED & LOCKED',
      schemaVersion: '5.1.0',
      selectedPathways: {
        hypothesisPathwayId: stage51.hypothesisPathwayId,
        businessPathwayId: stage52.businessPathwayId,
      },
      formulationRef: FORMULATION_ARTIFACT_KEY,
      canvasRef: CANVAS_ARTIFACT_KEY,
      assumptions: ratDraft.assumptions,
      top3AssumptionIds: ratDraft.top3AssumptionIds,
      backlogAssumptionIds: ratDraft.backlogAssumptionIds,
      stageGateVerdict: { passed: true, criteria: gate.criteria },
      phase6Handoff: {
        unlockedPhase: 'PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR',
        lockIdeTabRemainsActive: true,
        xyz: formulation.a1?.masterHypothesis,
        primaryVariantId: formulation.a1?.variants.find((v) => v.isPrimary)?.id
          || formulation.a1?.variants[0]?.id,
        top3RatIds: ratDraft.top3AssumptionIds,
        designPartnerPoolSize: ingest.designPartnerWarmPoolSize,
      },
      phase6Gateway: { status: 'UNLOCKED', nextPhase: 'pretotyping' },
      lockedAt: new Date().toISOString(),
    });

    expect(master.phase6Gateway).toEqual({
      status: 'UNLOCKED',
      nextPhase: 'pretotyping',
    });
    expect(master.phase6Handoff.lockIdeTabRemainsActive).toBe(true);
    expect(master.phase6Handoff.top3RatIds).toHaveLength(3);
    expect(PHASE5_MASTER_ARTIFACT_KEY).toBe('phase_5_hypothesis_business_model');
  });

  it('locks A2 + B4 alternate pathway forms end-to-end', async () => {
    const formulationResult = await stubHypothesisProvider.generateFormulation({
      ingest,
      pathway: 'A2_yc_hair_on_fire',
    });
    const formulation = {
      ...formulationResult.data,
      hypothesisPathwayId: 'A2_yc_hair_on_fire' as const,
      phase4GuardrailsAcknowledged: [...ingest.guardrails],
    };
    expect(formulation.a2?.speedOrCostMultiple).toBeGreaterThanOrEqual(10);
    expect(validateFormulationForLock(formulation)).toBeNull();
    expect(
      stage51FormulationSchema.parse({
        status: 'COMPLETED & LOCKED',
        schemaVersion: '5.1.0',
        hypothesisPathwayId: 'A2_yc_hair_on_fire',
        painFeatureMatrix: formulation.painFeatureMatrix,
        phase4GuardrailsAcknowledged: formulation.phase4GuardrailsAcknowledged,
        a2: formulation.a2,
      }).a2?.wedgeFeatureId,
    ).toBeTruthy();

    const canvasResult = await stubHypothesisProvider.generateLeanCanvas({
      ingest,
      formulation,
      pathway: 'B4_yc_default_alive',
    });
    const canvas = { ...canvasResult.data, formulationRef: FORMULATION_ARTIFACT_KEY };
    expect(validateCanvasForLock(canvas)).toBeNull();
    expect(
      stage52LeanCanvasSchema.parse({
        status: 'COMPLETED & LOCKED',
        schemaVersion: '5.1.0',
        businessPathwayId: 'B4_yc_default_alive',
        formulationRef: FORMULATION_ARTIFACT_KEY,
        b4: canvas.b4,
      }).b4?.monthsToRamen,
    ).toBeGreaterThan(0);

    const rats = rankAssumptions(
      (
        await stubHypothesisProvider.extractRats({ ingest, formulation, canvas })
      ).data,
    );
    const ratDraft = {
      assumptions: rats,
      top3AssumptionIds: rats.slice(0, 3).map((a) => a.id),
      backlogAssumptionIds: rats.slice(3).map((a) => a.id),
    };
    const gate = evaluatePhase5ExitGate({ formulation, canvas, rat: ratDraft, ingest });
    expect(gate.passed).toBe(true);
  });

  it('locks A3 + B2 and B3 pathway forms', async () => {
    const formulationResult = await stubHypothesisProvider.generateFormulation({
      ingest,
      pathway: 'A3_hbs_switching',
    });
    const formulation = {
      ...formulationResult.data,
      hypothesisPathwayId: 'A3_hbs_switching' as const,
      phase4GuardrailsAcknowledged: [...ingest.guardrails],
    };
    expect(formulation.a3?.push).toBeTruthy();
    expect(validateFormulationForLock(formulation)).toBeNull();

    for (const pathway of ['B2_osterwalder_bmc', 'B3_sequoia_unit_econ'] as const) {
      const canvasResult = await stubHypothesisProvider.generateLeanCanvas({
        ingest,
        formulation,
        pathway,
      });
      const canvas = { ...canvasResult.data, formulationRef: FORMULATION_ARTIFACT_KEY };
      expect(validateCanvasForLock(canvas)).toBeNull();

      if (pathway === 'B2_osterwalder_bmc') {
        expect(canvas.b2?.keyPartners).toBeTruthy();
      } else {
        expect(canvas.b3?.ndrTargetPercent).toBeGreaterThan(0);
      }
    }
  });

  it('fails exit gate when Phase 4 guardrails are not acknowledged', async () => {
    const formulationResult = await stubHypothesisProvider.generateFormulation({
      ingest,
      pathway: 'A1_strategyzer_xyz',
    });
    const formulation = {
      ...formulationResult.data,
      phase4GuardrailsAcknowledged: [],
    };
    // Formulation lock validator does not require guardrails; exit gate does
    expect(validateFormulationForLock(formulation)).toBeNull();

    const canvas = (
      await stubHypothesisProvider.generateLeanCanvas({
        ingest,
        formulation,
        pathway: 'B1_lean_canvas_nfx',
      })
    ).data;
    const rats = rankAssumptions(
      (await stubHypothesisProvider.extractRats({ ingest, formulation, canvas })).data,
    );
    const ratDraft = {
      assumptions: rats,
      top3AssumptionIds: rats.slice(0, 3).map((a) => a.id),
      backlogAssumptionIds: rats.slice(3).map((a) => a.id),
    };

    const gate = evaluatePhase5ExitGate({ formulation, canvas, rat: ratDraft, ingest });
    expect(gate.passed).toBe(false);
    expect(gate.criteria.find((c) => c.id === 'phase4_guardrails')?.passed).toBe(false);
  });
});
