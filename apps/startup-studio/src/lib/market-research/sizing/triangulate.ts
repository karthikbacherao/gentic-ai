import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type {
  MoneyScenario,
  SizingMethod,
} from '@/lib/market-research/artifacts/phase3-master-schema';
import type { PrimaryLogDraft } from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { clampCaptureRatePct, valueCaptureBand } from '@/lib/market-research/sizing/cac-capture';

function scenario(base: number): MoneyScenario {
  const safe = Math.max(0, base);
  return {
    conservativeUsd: Math.round(safe * 0.7),
    baseUsd: Math.round(safe),
    optimisticUsd: Math.round(safe * 1.35),
  };
}

function resolveAccounts(dossier: DossierDraft, primary: PrimaryLogDraft | null) {
  let globalAccounts = dossier.quantitative?.accountDemographics?.totalAccounts;
  let reachable =
    (dossier.quantitative?.accountDemographics?.byCompanySize || []).reduce(
      (sum, row) => sum + row.count,
      0,
    ) || undefined;

  for (const task of primary?.tasks || []) {
    if (task.type === 'bottom_up_account_count' && task.result?.verifiedTotalAccounts != null) {
      globalAccounts = task.result.verifiedTotalAccounts;
      reachable = task.result.verifiedTotalAccounts;
    }
  }

  return {
    globalAccounts: globalAccounts ?? 0,
    reachableAccounts: reachable && reachable > 0 ? reachable : Math.round((globalAccounts || 0) * 0.45),
  };
}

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

export function triangulateMarket(input: {
  scope: ResearchScopeLocked;
  dossier: DossierDraft;
  primary: PrimaryLogDraft | null;
  captureRatePct?: number;
  valueCaptureSharePct?: number;
  /** Optional ACV override within CAC-safe slider band. */
  targetAcvUsd?: number;
}): SizingMethod[] {
  const acv = input.targetAcvUsd ?? input.scope.targetAcvFloorUsd;
  const { globalAccounts, reachableAccounts } = resolveAccounts(input.dossier, input.primary);
  const statusQuo = resolveStatusQuo(input.dossier, input.primary, acv);
  const band = valueCaptureBand({
    statusQuoSavingsUsd: statusQuo,
    impliedCacCeilingUsd: input.scope.impliedCacCeilingUsd || acv * 0.35,
    targetAcvUsd: acv,
  });
  const valueShare = Math.min(
    band.max,
    Math.max(band.min, input.valueCaptureSharePct ?? band.default),
  );
  const capture = clampCaptureRatePct({
    requestedPct: input.captureRatePct ?? 2.5,
    runwayMonths: input.scope.runwayMonths,
    validationBudgetUsd: input.scope.validationBudgetUsd,
    targetAcvUsd: acv,
  });

  const macroBase = input.dossier.quantitative?.macroSize?.baselineValueUsd ?? 0;
  const bottomUpTam = globalAccounts * acv;
  const sam = reachableAccounts * acv;
  const som = sam * (capture / 100);
  const valueTam = globalAccounts * statusQuo * valueShare;

  const cites = [
    ...(input.dossier.quantitative?.accountDemographics?.citations || []),
    ...(input.dossier.quantitative?.budgetPricing?.citations || []),
    ...(input.dossier.quantitative?.macroSize?.citations || []),
  ];

  const bottomUp: SizingMethod = {
    methodology: 'bottom_up',
    scopeDefinition: `ICP accounts × $${acv.toLocaleString('en-US')} ACV`,
    tam: scenario(bottomUpTam),
    sam: scenario(sam),
    somY1Y3: scenario(som),
    inputs: {
      globalAccounts,
      reachableAccounts,
      targetAcvUsd: acv,
      captureRatePct: capture,
    },
    citations: cites,
  };

  const topDown: SizingMethod = {
    methodology: 'top_down',
    scopeDefinition: 'Macro category baseline scaled to ICP geography / buyer slice',
    tam: scenario(macroBase || bottomUpTam * 1.8),
    sam: scenario((macroBase || bottomUpTam * 1.8) * 0.35),
    somY1Y3: scenario((macroBase || bottomUpTam * 1.8) * 0.35 * (capture / 100)),
    inputs: {
      targetAcvUsd: acv,
      captureRatePct: capture,
    },
    citations: input.dossier.quantitative?.macroSize?.citations || [],
  };

  const valueTheory: SizingMethod = {
    methodology: 'value_theory',
    scopeDefinition: `Accounts × status-quo savings × ${Math.round(valueShare * 100)}% capture (CAC-banded)`,
    tam: scenario(valueTam),
    sam: scenario(valueTam * (reachableAccounts / Math.max(1, globalAccounts))),
    somY1Y3: scenario(
      valueTam * (reachableAccounts / Math.max(1, globalAccounts)) * (capture / 100),
    ),
    inputs: {
      globalAccounts,
      reachableAccounts,
      targetAcvUsd: acv,
      captureRatePct: capture,
      statusQuoSavingsUsd: statusQuo,
      valueCaptureSharePct: valueShare,
    },
    citations: input.dossier.quantitative?.budgetPricing?.citations || [],
  };

  return [bottomUp, topDown, valueTheory];
}
