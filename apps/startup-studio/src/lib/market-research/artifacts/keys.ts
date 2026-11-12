export const MARKET_RESEARCH_STAGE_ID = 'market_research' as const;

export const MARKET_RESEARCH_ARTIFACT_KEYS = {
  scope: 'stage_1_research_scope_brief',
  dossier: 'stage_2_secondary_intelligence_dossier',
  primaryLog: 'stage_3_primary_validation_log',
  phase3Master: 'phase_3_market_sizing_artifact',
} as const;

export const SCOPE_ARTIFACT_KEY = MARKET_RESEARCH_ARTIFACT_KEYS.scope;
export const DOSSIER_ARTIFACT_KEY = MARKET_RESEARCH_ARTIFACT_KEYS.dossier;
export const PRIMARY_LOG_ARTIFACT_KEY = MARKET_RESEARCH_ARTIFACT_KEYS.primaryLog;
export const PHASE3_MASTER_ARTIFACT_KEY = MARKET_RESEARCH_ARTIFACT_KEYS.phase3Master;
