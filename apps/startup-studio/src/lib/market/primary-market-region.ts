import { z } from 'zod';

/** Shared across Founder Fit → Ideation → Market Research. */
export const primaryMarketRegionSchema = z.enum([
  'IN',
  'US',
  'EU',
  'UK',
  'GLOBAL',
  'OTHER',
]);

export type PrimaryMarketRegion = z.infer<typeof primaryMarketRegionSchema>;

export const PRIMARY_MARKET_REGION_LABELS: Record<PrimaryMarketRegion, string> = {
  IN: 'India',
  US: 'United States',
  EU: 'European Union',
  UK: 'United Kingdom',
  GLOBAL: 'Global / multi-region',
  OTHER: 'Other / not listed',
};

/** Phase 1 validation budget bands → midpoint USD for CAC / capture math. */
export const validationBudgetBandSchema = z.enum(['0_500', '500_2500', '2500_plus']);
export type ValidationBudgetBand = z.infer<typeof validationBudgetBandSchema>;

export function validationBudgetBandToUsd(band: ValidationBudgetBand | string | undefined): number {
  switch (band) {
    case '0_500':
      return 250;
    case '500_2500':
      return 1500;
    case '2500_plus':
      return 5000;
    default:
      return 1500;
  }
}

/** Map Phase 1 governance archetype → Market Research stage-gate labels. */
export function toMarketResearchArchetype(
  ventureArchetype: string | undefined,
): 'venture_scale' | 'bootstrapped' | 'side_hustle' {
  if (ventureArchetype === 'venture_scale') return 'venture_scale';
  if (ventureArchetype === 'side_hustle') return 'side_hustle';
  return 'bootstrapped'; // bootstrapped_cashflow and unknowns
}

/** MVP: sizing + UI remain USD; founder may note local currency in free text later. */
export const MARKET_RESEARCH_DISPLAY_CURRENCY = 'USD' as const;
