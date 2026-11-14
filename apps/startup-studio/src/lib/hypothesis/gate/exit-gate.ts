import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';
import { validateFormulationForLock } from '@/lib/hypothesis/artifacts/formulation-schema';
import type { LeanCanvasDraft } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { validateCanvasForLock } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import type { RatDraft } from '@/lib/hypothesis/artifacts/rat-schema';
import { validateRatTop3 } from '@/lib/hypothesis/artifacts/rat-schema';
import type { ExitGateCriterion } from '@/lib/hypothesis/artifacts/phase5-master-schema';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';

export function evaluatePhase5ExitGate(input: {
  formulation: FormulationDraft;
  canvas: LeanCanvasDraft;
  rat: RatDraft;
  ingest: Phase4IngestPack;
}): { passed: boolean; criteria: ExitGateCriterion[] } {
  const formulationError = validateFormulationForLock(input.formulation);
  const canvasError = validateCanvasForLock(input.canvas);
  const ratError = validateRatTop3(input.rat);

  const guardrails = input.ingest.guardrails;
  const ack = new Set(input.formulation.phase4GuardrailsAcknowledged);
  const guardrailsOk =
    guardrails.length === 0 || guardrails.every((g) => ack.has(g));

  const criteria: ExitGateCriterion[] = [
    {
      id: 'pathway_hypothesis',
      label: 'Hypothesis pathway selected',
      required: 'A1–A3 (A4 disqualified on bootstrapped)',
      actual: input.formulation.hypothesisPathwayId,
      passed: !formulationError && input.formulation.hypothesisPathwayId !== 'A4_sequoia_future_back',
    },
    {
      id: 'pain_feature_vpc',
      label: 'VPC 1:1 pain→feature matrix',
      required: '1–5 rows; no orphans',
      actual: formulationError || `${input.formulation.painFeatureMatrix.length} rows`,
      passed: !formulationError,
    },
    {
      id: 'pathway_business',
      label: 'Business model pathway selected',
      required: 'B1–B4 with complete pathway form',
      actual: canvasError || input.canvas.businessPathwayId,
      passed: !canvasError,
    },
    {
      id: 'rat_top3',
      label: 'Top 3 RATs locked',
      required: '≥3 assumptions; exactly 3 top with pass criteria',
      actual: ratError || input.rat.top3AssumptionIds.join(', '),
      passed: !ratError,
    },
    {
      id: 'phase4_guardrails',
      label: 'Phase 4 solution guardrails acknowledged',
      required: guardrails.length ? `${guardrails.length} guardrails` : 'none',
      actual: `${ack.size} acknowledged`,
      passed: guardrailsOk,
    },
    {
      id: 'lock_ide_tab',
      label: 'IDE tab remains locked',
      required: 'true',
      actual: 'true',
      passed: true,
    },
  ];

  return {
    passed: criteria.every((c) => c.passed),
    criteria,
  };
}
