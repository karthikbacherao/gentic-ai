export const STUDIO_TENANT_ID = 'gentic-studio' as const;
export const STUDIO_APP_PRODUCT = 'gentic-studio' as const;
export const APP_VERSION = '0.1.0' as const;

/** App idea / pitch field limits (~10k words ≈ 65k characters). */
export const PITCH_MIN_CHARS = 10;
export const PITCH_MAX_CHARS = 65_000;

export const PIPELINE_STAGES = [
  'intake',
  'scaffold',
  'research',
  'architecture',
  'db_contract',
  'build_plan',
  'design_docs',
  'test_specs',
  'implement',
  'publish',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const APP_TIERS = ['mvp', 'startup', 'enterprise'] as const;
export type AppTier = (typeof APP_TIERS)[number];

export const BUILD_TASK_STATUSES = ['pending', 'running', 'blocked', 'done', 'failed'] as const;
export type BuildTaskStatus = (typeof BUILD_TASK_STATUSES)[number];

export const ARTIFACT_KINDS = [
  'intake_questionnaire',
  'prd',
  'architecture',
  'db_contract',
  'build_plan',
  'build_plan_json',
  'agents_spec',
  'knowledge_spec',
  'tools_spec',
  'workflows_spec',
  'design_doc',
  'test_spec',
  'feature_backlog',
  'release_doc',
] as const;

export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

/** Features to ship per daily RSI release. */
export const RSI_FEATURES_PER_RELEASE_MIN = 3;
export const RSI_FEATURES_PER_RELEASE_MAX = 5;
/** When backlog is empty, generate at least this many future features. */
export const RSI_BACKLOG_SEED_COUNT = 12;
/** Local hour (0–23) for the daily RSI trigger inside the project timezone. */
export const RSI_DAILY_HOUR = 8;

export function resolveStudioTenantId(): string {
  return process.env.NEXT_PUBLIC_APP_TENANT_ID?.trim() || STUDIO_TENANT_ID;
}

export function slugifyTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'app';
}

export function slugToPgSchema(slug: string): string {
  return slug.trim().toLowerCase().replace(/-/g, '_');
}
