export const IDEATION_ARTIFACT_KEYS = {
  boundary: 'ideation_boundary_spec',
  framework: 'ideation_framework_selection',
  backlog: 'ideation_raw_problem_backlog',
  triage: 'ideation_problem_triage',
  phase2Master: 'phase_2_master_memory',
} as const;

export type IdeationArtifactKey =
  (typeof IDEATION_ARTIFACT_KEYS)[keyof typeof IDEATION_ARTIFACT_KEYS];

export const IDEATION_STAGE_ID = 'ideation' as const;

export const IDEATION_SECTION_IDS = [
  'boundary',
  'framework',
  'discovery',
  'triage',
  'hypotheses',
] as const;

export type IdeationSectionId = (typeof IDEATION_SECTION_IDS)[number];

export const FREEFORM_IDEA_CAP = 5;
export const SHORTLIST_MIN = 1;
export const SHORTLIST_MAX = 3;
export const DEFAULT_INTERVIEW_TARGET = 3;
