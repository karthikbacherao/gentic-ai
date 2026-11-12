import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type { PrimaryLogDraft } from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import {
  clampCaptureRatePct,
  valueCaptureBand,
} from '@/lib/market-research/sizing/cac-capture';

export type AssumptionSliderBand = {
  key: 'capture_rate_pct' | 'value_capture_share_pct' | 'target_acv_usd';
  min: number;
  max: number;
  default: number;
  unit: 'pct' | 'usd';
  label: string;
};

function resolveStatusQuo(dossier: DossierDraft, primary: PrimaryLogDraft | null, acv: number) {
  let statusQuo =
    dossier.quantitative?.budgetPricing?.statusQuoAnnualCostUsd ??
    dossier.quantitative?.budgetPricing?.incumbentAcvUsd ??
    acv;
  for (const task of primary?.tasks || []) {
    if (
      task.type === 'baseline_status_quo_spend' &&
      task.result?.statusQuoAnnualCostUsd != null
    ) {
      statusQuo = task.result.statusQuoAnnualCostUsd;
    }
  }
  return statusQuo;
}

/** Server-allowed slider bands for Stage 4 UI (never free-form 15–30%). */
export function buildAssumptionSliderBands(input: {
  scope: ResearchScopeLocked;
  dossier: DossierDraft;
  primary?: PrimaryLogDraft | null;
}): AssumptionSliderBand[] {
  const acv = input.scope.targetAcvFloorUsd;
  const statusQuo = resolveStatusQuo(input.dossier, input.primary || null, acv);
  const valueBand = valueCaptureBand({
    statusQuoSavingsUsd: statusQuo,
    impliedCacCeilingUsd: input.scope.impliedCacCeilingUsd || acv * 0.35,
    targetAcvUsd: acv,
  });
  const maxCapture = clampCaptureRatePct({
    requestedPct: 5,
    runwayMonths: input.scope.runwayMonths,
    validationBudgetUsd: input.scope.validationBudgetUsd,
    targetAcvUsd: acv,
  });
  const defaultCapture = clampCaptureRatePct({
    requestedPct: 2.5,
    runwayMonths: input.scope.runwayMonths,
    validationBudgetUsd: input.scope.validationBudgetUsd,
    targetAcvUsd: acv,
  });

  return [
    {
      key: 'target_acv_usd',
      min: Math.round(acv * 0.7),
      max: Math.round(acv * 1.4),
      default: acv,
      unit: 'usd',
      label: 'Target ACV (USD)',
    },
    {
      key: 'capture_rate_pct',
      min: 0.25,
      max: maxCapture,
      default: defaultCapture,
      unit: 'pct',
      label: 'SOM capture rate (%)',
    },
    {
      key: 'value_capture_share_pct',
      min: Math.round(valueBand.min * 1000) / 10, // display as 5.0–35.0 style %
      max: Math.round(valueBand.max * 1000) / 10,
      default: Math.round(valueBand.default * 1000) / 10,
      unit: 'pct',
      label: 'Value-capture share (%)',
    },
  ];
}

/** Convert UI % (e.g. 12.5) → fraction for value-theory engine (0.125). */
export function valueSharePctToFraction(displayPct: number): number {
  return displayPct / 100;
}
