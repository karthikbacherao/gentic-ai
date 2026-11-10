import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import {
  STAGE3_ARTIFACT_KEY,
  type Stage3CapabilityComplete,
} from './artifacts/stage3-schema';
import type { CompetencyScoreResult } from './scoring/competency';

export function buildStage3LockedPayload(
  draft: Stage3CapabilityComplete,
  score: CompetencyScoreResult,
) {
  return {
    stage_3_capability_passion: {
      verified_competencies: Object.fromEntries(
        score.rows.map((row) => [row.id, row.verified]),
      ),
      verified_competency_details: score.rows.map((row) => ({
        id: row.id,
        self: row.self,
        resume_signal: row.resumeSignal,
        framework_benchmark: row.frameworkBenchmark,
        verified: row.verified,
        band: row.band,
      })),
      classified_capabilities: {
        superpowers: score.classified.superpowers.map(
          (id) =>
            `${id} (Verified Score: ${score.rows.find((row) => row.id === id)?.verified ?? 0})`,
        ),
        core_strengths: score.classified.core.map(
          (id) =>
            `${id} (Verified Score: ${score.rows.find((row) => row.id === id)?.verified ?? 0})`,
        ),
        execution_gaps: score.classified.gaps.map(
          (id) =>
            `${id} (Verified Score: ${score.rows.find((row) => row.id === id)?.verified ?? 0})`,
        ),
      },
      assigned_mitigation_playbook: score.playbook.map((row) => ({
        gap: row.gap,
        agent_delegation: row.agent,
        fractional_advisory: row.fractional,
        cofounder_recruitment: row.cofounder,
        founder_upskilling: row.upskill,
      })),
      ikigai_passion_synthesis: {
        zero_capital_domain: draft.ikigai.zeroCapitalProblem,
        zero_income_resilience_domain: draft.ikigai.zeroIncomeResilience,
        effortless_work_area: draft.ikigai.effortlessWork,
      },
      diagnostic_summary: score.diagnosticSummary,
    },
  };
}

export async function projectStage3Facts(input: {
  tenantId: string;
  userId: string;
  score: CompetencyScoreResult;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  const records = [
    ...input.score.rows.map((row) => ({
      factKey: `capability.${row.id}.verified`,
      namespace: 'capability',
      value: row.verified,
    })),
    {
      factKey: 'capability.superpowers',
      namespace: 'capability',
      value: input.score.classified.superpowers,
    },
    {
      factKey: 'capability.gaps',
      namespace: 'capability',
      value: input.score.classified.gaps,
    },
  ];

  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    records,
    status: input.status,
    sourceArtifactKey: STAGE3_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'artifact_locked',
      payload: { artifactKey: STAGE3_ARTIFACT_KEY, version: input.sourceVersion ?? 1 },
    });
  }
}
