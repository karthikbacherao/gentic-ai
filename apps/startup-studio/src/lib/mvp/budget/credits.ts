/** Founder-facing budget: 100 credits ≈ 45 builder days. Estimation unit = days. */

export const DEFAULT_CREDIT_BUDGET = 100;
export const DEFAULT_DAY_CAP = 45;
export const CREDITS_PER_DAY = DEFAULT_CREDIT_BUDGET / DEFAULT_DAY_CAP; // ≈ 2.222…

export function daysToCredits(effortDays: number): number {
  return Math.round(effortDays * CREDITS_PER_DAY * 100) / 100;
}

export function creditsToDays(credits: number): number {
  return Math.round((credits / CREDITS_PER_DAY) * 100) / 100;
}

/** When Founder Fit tightens day cap, scale credit budget proportionally. */
export function effectiveCreditBudget(buildCapDays: number): number {
  const days = Math.min(Math.max(buildCapDays, 1), DEFAULT_DAY_CAP);
  return Math.round(days * CREDITS_PER_DAY);
}

export function withDerivedCredits<T extends { effortDays: number; effortCredits?: number }>(
  feature: T,
): T & { effortCredits: number } {
  return {
    ...feature,
    effortCredits: daysToCredits(feature.effortDays),
  };
}
