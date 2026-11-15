export const PRETOTYPING_STAGE_ID = 'pretotyping' as const;

export const PRETOTYPING_ARTIFACT_KEYS = {
  icpRefinement: 'stage_6_1_final_icp_hypothesis',
  landingExperiment: 'stage_6_2_landing_experiment_playbook',
  phase6Master: 'phase_6_pretotyping_master',
} as const;

export const STAGE61_ARTIFACT_KEY = PRETOTYPING_ARTIFACT_KEYS.icpRefinement;
export const STAGE62_ARTIFACT_KEY = PRETOTYPING_ARTIFACT_KEYS.landingExperiment;
export const PHASE6_MASTER_ARTIFACT_KEY = PRETOTYPING_ARTIFACT_KEYS.phase6Master;
