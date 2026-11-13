export const VALIDATION_STAGE_ID = 'validation' as const;

export const VALIDATION_ARTIFACT_KEYS = {
  icp: 'stage_4_1_icp_hypothesis_prioritization',
  playbook: 'stage_4_2_discovery_experiment_playbook',
  board: 'stage_4_3_validation_board_log',
  phase4Master: 'phase_4_problem_validation_master',
} as const;

export const ICP_ARTIFACT_KEY = VALIDATION_ARTIFACT_KEYS.icp;
export const PLAYBOOK_ARTIFACT_KEY = VALIDATION_ARTIFACT_KEYS.playbook;
export const BOARD_ARTIFACT_KEY = VALIDATION_ARTIFACT_KEYS.board;
export const PHASE4_MASTER_ARTIFACT_KEY = VALIDATION_ARTIFACT_KEYS.phase4Master;

export const EXPERIMENT_IDS = ['E1', 'E2', 'E3', 'E4', 'E5'] as const;
export type ExperimentId = (typeof EXPERIMENT_IDS)[number];
