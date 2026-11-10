import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import {
  STAGE2_ARTIFACT_KEY,
  type Stage2MindsetComplete,
} from './artifacts/stage2-schema';
import { scoreArchetype, type ArchetypeScoreResult } from './scoring/archetype';

export function buildStage2LockedPayload(
  draft: Stage2MindsetComplete,
  score: ArchetypeScoreResult = scoreArchetype(draft),
) {
  return {
    stage_2_mindset_archetype: {
      anchors: draft.anchors,
      probe_answers: draft.probeAnswers,
      archetype_scoring: {
        vectors: score.vectors,
        primary: score.primary,
        secondary: score.secondary,
        primary_label: score.primaryLabel,
        secondary_label: score.secondaryLabel,
      },
      diagnostic_summary: score.diagnosticSummary,
      identified_cognitive_biases: score.biases,
      workspace_guardrail_attachments: score.guardrails.map((g) => ({
        guardrail_id: g.id,
        label: g.label,
        bias: g.bias,
      })),
    },
  };
}

export async function projectStage2Facts(input: {
  tenantId: string;
  userId: string;
  score: ArchetypeScoreResult;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  const records = [
    {
      factKey: 'mindset.primary_archetype',
      namespace: 'mindset',
      value: input.score.primary,
    },
    {
      factKey: 'mindset.secondary_archetype',
      namespace: 'mindset',
      value: input.score.secondary,
    },
    {
      factKey: 'mindset.vector.tech_driven',
      namespace: 'mindset',
      value: input.score.vectors.tech_driven,
    },
    {
      factKey: 'mindset.vector.domain_driven',
      namespace: 'mindset',
      value: input.score.vectors.domain_driven,
    },
    {
      factKey: 'mindset.vector.gtm_driven',
      namespace: 'mindset',
      value: input.score.vectors.gtm_driven,
    },
    {
      factKey: 'mindset.vector.trend_driven',
      namespace: 'mindset',
      value: input.score.vectors.trend_driven,
    },
    {
      factKey: 'mindset.vector.mission_driven',
      namespace: 'mindset',
      value: input.score.vectors.mission_driven,
    },
    ...input.score.guardrails.map((g) => ({
      factKey: `guardrail.${g.id}`,
      namespace: 'guardrail',
      value: { label: g.label, bias: g.bias, active: true },
    })),
  ];

  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    records,
    status: input.status,
    sourceArtifactKey: STAGE2_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: STAGE2_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}
