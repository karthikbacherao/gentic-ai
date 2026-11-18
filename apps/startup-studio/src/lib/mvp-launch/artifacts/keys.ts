export const MVP_LAUNCH_STAGE_ID = 'mvp_launch' as const;

export const MVP_LAUNCH_ARTIFACT_KEYS = {
  homepage: 'stage_7_2_1_homepage_copy',
  build: 'stage_7_2_2_mvp_build',
  progress: 'stage_7_2_3_build_progress',
  phase72Master: 'phase_7_2_mvp_launch',
} as const;

export const STAGE721_HOMEPAGE_ARTIFACT_KEY = MVP_LAUNCH_ARTIFACT_KEYS.homepage;
export const STAGE722_BUILD_ARTIFACT_KEY = MVP_LAUNCH_ARTIFACT_KEYS.build;
export const STAGE723_PROGRESS_ARTIFACT_KEY = MVP_LAUNCH_ARTIFACT_KEYS.progress;
export const PHASE72_MASTER_ARTIFACT_KEY = MVP_LAUNCH_ARTIFACT_KEYS.phase72Master;
