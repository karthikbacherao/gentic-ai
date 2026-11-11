import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { BACKLOG_ARTIFACT_KEY, emptyBacklogDraft } from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY, emptyBoundaryDraft } from '@/lib/ideation/artifacts/boundary-schema';
import {
  FRAMEWORK_ARTIFACT_KEY,
  emptyFrameworkDraft,
} from '@/lib/ideation/artifacts/framework-schema';
import {
  PHASE2_MASTER_ARTIFACT_KEY,
  emptyHypothesesDraft,
} from '@/lib/ideation/artifacts/phase2-master-schema';
import { TRIAGE_ARTIFACT_KEY, emptyTriageDraft } from '@/lib/ideation/artifacts/triage-schema';
import { buildFrameworkQuestionnaire } from '@/lib/ideation/discovery/framework-questionnaire';
import { syncTasksForJob } from '@/lib/ideation/discovery/sync-research-tasks';
import { loadPhase1Context } from '@/lib/ideation/load-phase1-context';
import { ingestBoundaryFromPhase1 } from '@/lib/ideation/phase1-ingest';
import { prereqJson, requireIdeationUnlocked } from '@/lib/ideation/prerequisites';
import { getResearchJob } from '@/lib/ideation/research/job-store';
import { recommendFramework } from '@/lib/ideation/scoring/framework-recommend';
import { resolveInterviewTargetCount } from '@/lib/ideation/scoring/interview-target';
import { ideationFrameworkLibrary } from '@/cms/ideation';
import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(artifact: Awaited<ReturnType<typeof getLatestArtifact>>, fallback: T): {
  draft: T;
  locked: boolean;
  payload: unknown;
} {
  if (!artifact) return { draft: fallback, locked: false, payload: null };
  const payload = artifact.payload as { draft?: T } | T;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? ({ ...fallback, ...(payload.draft as object) } as T)
      : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: artifact.status === 'locked', payload: artifact.payload };
}

export async function GET() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const ideation = progress.find((row) => row.stageId === 'ideation');
  const phase1 = await loadPhase1Context(user.tenantId, user.userId);
  const ingested = ingestBoundaryFromPhase1(phase1.ingest);

  const [boundary, framework, backlog, triage, phase2] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOUNDARY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FRAMEWORK_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BACKLOG_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: TRIAGE_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const boundaryState = draftFromArtifact(boundary, emptyBoundaryDraft());
  if (!boundary && !boundaryState.locked) {
    boundaryState.draft = ingested.draft;
  }

  const recommendation = recommendFramework({
    primaryArchetype: phase1.primaryArchetype,
    competencyGaps: phase1.competencyGaps,
    valueVector: phase1.anchors.primaryValueVector,
    buyerClass: phase1.anchors.buyerClass,
  });

  const frameworkState = draftFromArtifact(framework, emptyFrameworkDraft());
  if (!frameworkState.draft.agentRecommendedFramework) {
    frameworkState.draft = {
      ...frameworkState.draft,
      agentRecommendedFramework: recommendation.primary,
      secondaryRecommended: recommendation.secondary,
      rationale: recommendation.rationaleMarkdown,
    };
  }

  const backlogState = draftFromArtifact(backlog, emptyBacklogDraft());
  const frameworkId = (frameworkState.draft.selectedFramework ||
    recommendation.primary) as IdeationFrameworkId;
  const frameworkLabel =
    ideationFrameworkLibrary[frameworkId]?.title || frameworkId;
  // Questionnaire is generated from freeform ideas when the founder advances
  // freeform → questionnaire. Only seed probes early if ideas already exist.
  if (
    !backlogState.draft.probes?.length &&
    (backlogState.draft.ideas || []).length > 0
  ) {
    backlogState.draft = {
      ...backlogState.draft,
      discoveryStage: backlogState.draft.discoveryStage || 'freeform',
      probes: buildFrameworkQuestionnaire({
        frameworkId,
        frameworkLabel,
        vertical: ingested.grid.targetVertical,
        buyer: ingested.grid.targetBuyerClass,
        ideas: backlogState.draft.ideas,
      }),
    };
  }
  if (!backlogState.draft.discoveryStage) {
    backlogState.draft = { ...backlogState.draft, discoveryStage: 'freeform' };
  }

  // Heal task-table rows stuck in_progress after research jobs complete.
  for (const jobId of backlogState.draft.researchJobIds || []) {
    const job = await getResearchJob({
      tenantId: user.tenantId,
      userId: user.userId,
      jobId,
    });
    if (!job) continue;
    const synced = syncTasksForJob(backlogState.draft, jobId, job.status);
    if (synced.changed) backlogState.draft = synced.draft;
  }

  return NextResponse.json({
    ideation: {
      status: ideation?.status,
      currentStep: ideation?.currentStep,
      currentScreen: ideation?.currentScreen,
    },
    phase1Preview: {
      grid: ingested.grid,
      gate: phase1.gate,
      interviewTargetCount: resolveInterviewTargetCount({
        gate: phase1.gate,
        competencyGaps: phase1.competencyGaps,
      }),
      recommendation,
    },
    boundary: boundaryState,
    framework: frameworkState,
    discovery: backlogState,
    triage: draftFromArtifact(triage, emptyTriageDraft()),
    hypotheses: draftFromArtifact(phase2, emptyHypothesesDraft()),
  });
}
