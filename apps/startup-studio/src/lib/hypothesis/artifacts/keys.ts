export const HYPOTHESIS_STAGE_ID = 'hypothesis' as const;

export const HYPOTHESIS_ARTIFACT_KEYS = {
  formulation: 'stage_5_1_hypothesis_formulation',
  canvas: 'stage_5_2_lean_canvas_business_model',
  phase5Master: 'phase_5_hypothesis_business_model',
} as const;

export const FORMULATION_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.formulation;
export const CANVAS_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.canvas;
export const PHASE5_MASTER_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.phase5Master;
