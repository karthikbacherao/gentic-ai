/** Derive allowable value-capture share band from CAC ceiling and status-quo savings. */
export function valueCaptureBand(input: {
  statusQuoSavingsUsd: number;
  impliedCacCeilingUsd: number;
  targetAcvUsd: number;
}): { min: number; max: number; default: number } {
  const savings = Math.max(1, input.statusQuoSavingsUsd);
  const cac = Math.max(1, input.impliedCacCeilingUsd || input.targetAcvUsd * 0.3);
  // Max share such that first-year value captured still supports CAC payback heuristic.
  const rawMax = Math.min(0.35, Math.max(0.08, (cac * 2) / savings));
  const rawMin = Math.max(0.05, rawMax * 0.45);
  const def = Math.round(((rawMin + rawMax) / 2) * 100) / 100;
  return {
    min: Math.round(rawMin * 100) / 100,
    max: Math.round(rawMax * 100) / 100,
    default: def,
  };
}

export function clampCaptureRatePct(input: {
  requestedPct: number;
  runwayMonths: number;
  validationBudgetUsd: number;
  targetAcvUsd: number;
}): number {
  let rate = input.requestedPct;
  // Short runway → lower capture aspiration.
  if (input.runwayMonths < 9) rate = Math.min(rate, 1.5);
  else if (input.runwayMonths < 18) rate = Math.min(rate, 3);
  else rate = Math.min(rate, 5);

  // Tiny validation budget → constrain early SOM ambition.
  if (input.validationBudgetUsd < 1000) rate = Math.min(rate, 1.2);
  if (input.targetAcvUsd > 50_000) rate = Math.min(rate, rate * 0.8);

  return Math.max(0.25, Math.round(rate * 100) / 100);
}
