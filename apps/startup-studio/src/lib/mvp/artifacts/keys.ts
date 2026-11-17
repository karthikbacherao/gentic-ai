export const MVP_STAGE_ID = 'mvp' as const;

export const MVP_ARTIFACT_KEYS = {
  boundary: 'stage_7_1_1_boundary_calibration',
  candidates: 'stage_7_1_2_candidates_journeys',
  ruthlessEditor: 'stage_7_1_3_scope_reduction',
  phase71Master: 'phase_7_1_mvp_scoping',
} as const;

export const STAGE711_ARTIFACT_KEY = MVP_ARTIFACT_KEYS.boundary;
export const STAGE712_ARTIFACT_KEY = MVP_ARTIFACT_KEYS.candidates;
export const STAGE713_ARTIFACT_KEY = MVP_ARTIFACT_KEYS.ruthlessEditor;
export const PHASE71_MASTER_ARTIFACT_KEY = MVP_ARTIFACT_KEYS.phase71Master;
