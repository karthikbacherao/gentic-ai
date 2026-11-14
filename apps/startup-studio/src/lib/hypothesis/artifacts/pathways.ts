import { z } from 'zod';

/** Hypothesis formulation pathways (Module 5.1). */
export const hypothesisPathwayIdSchema = z.enum([
  'A1_strategyzer_xyz',
  'A2_yc_hair_on_fire',
  'A3_hbs_switching',
  'A4_sequoia_future_back',
]);

/** Business modeling pathways (Module 5.2). */
export const businessPathwayIdSchema = z.enum([
  'B1_lean_canvas_nfx',
  'B2_osterwalder_bmc',
  'B3_sequoia_unit_econ',
  'B4_yc_default_alive',
]);

export type HypothesisPathwayId = z.infer<typeof hypothesisPathwayIdSchema>;
export type BusinessPathwayId = z.infer<typeof businessPathwayIdSchema>;

export const HYPOTHESIS_PATHWAY_IDS = hypothesisPathwayIdSchema.options;
export const BUSINESS_PATHWAY_IDS = businessPathwayIdSchema.options;

export const DEFAULT_HYPOTHESIS_PATHWAY: HypothesisPathwayId = 'A1_strategyzer_xyz';
export const DEFAULT_BUSINESS_PATHWAY: BusinessPathwayId = 'B1_lean_canvas_nfx';

/** A4 conflicts with bootstrapped / pretotype track. */
export function isHypothesisPathwayAllowed(
  id: HypothesisPathwayId,
  opts?: { track?: 'bootstrapped' | 'venture' },
): boolean {
  const track = opts?.track ?? 'bootstrapped';
  if (id === 'A4_sequoia_future_back' && track === 'bootstrapped') return false;
  return true;
}
