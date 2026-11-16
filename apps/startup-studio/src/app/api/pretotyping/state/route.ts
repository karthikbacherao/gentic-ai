import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  emptyStage61Draft,
  type Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  PHASE6_MASTER_ARTIFACT_KEY,
  STAGE61_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage62Draft,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { loadPhase15Ingest } from '@/lib/pretotyping/ingest/phase5-ingest';
import {
  prereqJson,
  requirePretotypingUnlocked,
} from '@/lib/pretotyping/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): { draft: T; locked: boolean } {
  if (!artifact) return { draft: fallback, locked: false };
  const payload = artifact.payload as { draft?: T; locked?: T } | T;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? ({ ...fallback, ...(payload.draft as object) } as T)
      : payload && typeof payload === 'object' && 'locked' in payload && payload.locked
        ? ({ ...fallback, ...(payload.locked as object) } as T)
        : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: artifact.status === 'locked' };
}

export async function GET() {
  const gate = await requirePretotypingUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const pretotyping = progress.find((row) => row.stageId === 'pretotyping');
  const ingest = await loadPhase15Ingest(user.tenantId, user.userId);

  const [stage61, stage62, stage63Copy, stage63Deploy, phase6] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE61_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE62_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
    }),
  ]);

  return NextResponse.json({
    pretotyping: {
      status: pretotyping?.status,
      currentStep: pretotyping?.currentStep,
      currentScreen: pretotyping?.currentScreen,
    },
    ingest,
    icpRefinement: draftFromArtifact<Stage61Draft>(stage61, emptyStage61Draft()),
    landingExperiment: draftFromArtifact<Stage62Draft>(stage62, emptyStage62Draft()),
    paintedDoor: {
      ...draftFromArtifact<Stage63CopyDraft>(stage63Copy, emptyStage63CopyDraft()),
      deploy: draftFromArtifact<Stage63DeployDraft>(stage63Deploy, emptyStage63DeployDraft())
        .draft,
      phase6Locked: phase6?.status === 'locked',
    },
  });
}
