export const HYPOTHESIS_STAGE_ID = 'hypothesis' as const;

export const HYPOTHESIS_ARTIFACT_KEYS = {
  canvas: 'stage_5_1_lean_canvas',
  rat: 'stage_5_2_rat_prioritization',
  phase5Master: 'phase_5_problem_solution_hypothesis_master',
} as const;

export const CANVAS_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.canvas;
export const RAT_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.rat;
export const PHASE5_MASTER_ARTIFACT_KEY = HYPOTHESIS_ARTIFACT_KEYS.phase5Master;
