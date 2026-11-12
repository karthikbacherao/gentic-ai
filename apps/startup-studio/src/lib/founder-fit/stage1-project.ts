import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import {
  deriveKingScore,
  type Stage1ProfileComplete,
  type Stage1ProfileDraft,
  STAGE1_ARTIFACT_KEY,
} from './artifacts/stage1-schema';

export function buildStage1LockedPayload(draft: Stage1ProfileComplete) {
  const kingScore = deriveKingScore(draft.governance);
  return {
    stage_1_profile_ambition: {
      ingestion_metadata: {
        resume_uploaded: Boolean(draft.uploadId || draft.resumeFilename),
        resume_filename: draft.resumeFilename || null,
        linkedin_url: draft.links.linkedinUrl || null,
        github_url: draft.links.githubUrl || null,
        portfolio_url: draft.links.portfolioUrl || null,
        twitter_url: draft.links.twitterUrl || null,
        verified_by_founder: draft.mirror.verifiedByFounder,
        mirror: draft.mirror,
      },
      unscrapable_baseline: draft.baselines,
      scope_and_governance: {
        ...draft.governance,
        king_score: kingScore,
      },
      agent_operating_mode: {
        ...draft.agentMode,
        workspace_rules: {
          enforce_strict_stage_gates: draft.agentMode.pushbackIntensity === 'high',
          disqualify_vc_pitching_tracks:
            draft.governance.ventureArchetype === 'bootstrapped_cashflow' ||
            draft.governance.dilutionOpenness === 'zero',
        },
      },
    },
  };
}

export async function projectStage1Facts(input: {
  tenantId: string;
  userId: string;
  draft: Stage1ProfileDraft | Stage1ProfileComplete;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  const g = input.draft.governance || {};
  const b = input.draft.baselines || {};
  const a = input.draft.agentMode || {};
  const records = [
    {
      factKey: 'profile.venture_archetype',
      namespace: 'profile',
      value: g.ventureArchetype ?? null,
    },
    {
      factKey: 'profile.king_score',
      namespace: 'profile',
      value: deriveKingScore(g),
    },
    {
      factKey: 'profile.runway_months',
      namespace: 'profile',
      value: b.runwayMonths ?? null,
    },
    {
      factKey: 'profile.primary_market_region',
      namespace: 'profile',
      value: b.primaryMarketRegion ?? null,
    },
    {
      factKey: 'profile.validation_budget_band',
      namespace: 'profile',
      value: b.validationBudget ?? null,
    },
    {
      factKey: 'profile.superpower',
      namespace: 'profile',
      value: b.functionalSuperpower ?? null,
    },
    {
      factKey: 'profile.commitment_level',
      namespace: 'profile',
      value: b.commitmentLevel ?? null,
    },
    {
      factKey: 'network.warm_call_band',
      namespace: 'network',
      value: b.warmNetworkBand ?? null,
    },
    {
      factKey: 'network.linkedin_url',
      namespace: 'network',
      value: input.draft.links?.linkedinUrl || null,
    },
    {
      factKey: 'agent.superpowers',
      namespace: 'agent',
      value: a.selectedSuperpowers ?? [],
    },
    {
      factKey: 'agent.pushback',
      namespace: 'agent',
      value: a.pushbackIntensity ?? null,
    },
  ];

  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    records,
    status: input.status,
    sourceArtifactKey: STAGE1_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: STAGE1_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}
