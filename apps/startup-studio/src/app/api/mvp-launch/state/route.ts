import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  STAGE721_HOMEPAGE_ARTIFACT_KEY,
  STAGE722_BUILD_ARTIFACT_KEY,
  STAGE723_PROGRESS_ARTIFACT_KEY,
  PHASE72_MASTER_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyBuildProgressDraft,
  emptyHomepageCopyDraft,
  emptyMvpBuildDraft,
  type BuildProgressDraft,
  type HomepageCopyDraft,
  type MvpBuildDraft,
  type MvpLaunchMaster,
} from '@/lib/mvp-launch/artifacts/schemas';
import { loadPhase71Ingest } from '@/lib/mvp-launch/ingest/phase71-ingest';
import { prereqJson, requireMvpLaunchUnlocked } from '@/lib/mvp-launch/prerequisites';
import { isMvpLive, simulateDryRunProgress } from '@/lib/mvp-launch/progress/milestones';
import { shouldCallLiveMvpStudio } from '@/lib/mvp-launch/studio/mvp-app-client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): { draft: T; locked: boolean } {
  if (!artifact) return { draft: fallback, locked: false };
  const lockedStatus = artifact.status === 'locked';
  const payload = artifact.payload as { draft?: T; locked?: T } | T;
  const draft =
    lockedStatus &&
    payload &&
    typeof payload === 'object' &&
    'locked' in payload &&
    payload.locked
      ? ({ ...fallback, ...(payload.locked as object) } as T)
      : payload && typeof payload === 'object' && 'draft' in payload && payload.draft
        ? ({ ...fallback, ...(payload.draft as object) } as T)
        : payload && typeof payload === 'object' && 'locked' in payload && payload.locked
          ? ({ ...fallback, ...(payload.locked as object) } as T)
          : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: lockedStatus };
}

export async function GET() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const stage = progress.find((row) => row.stageId === 'mvp_launch');
  const ingest = await loadPhase71Ingest(user.tenantId, user.userId);

  const [homepage, build, progressArt, master] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE72_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const homepageState = draftFromArtifact<HomepageCopyDraft>(
    homepage,
    emptyHomepageCopyDraft(),
  );
  const buildState = draftFromArtifact<MvpBuildDraft>(build, emptyMvpBuildDraft());
  // Before start, reflect current env so the Start build screen isn't stuck on a stale dry-run flag.
  if (buildState.draft.processStep === 'confirm') {
    buildState.draft = {
      ...buildState.draft,
      dryRun: !shouldCallLiveMvpStudio(),
    };
  }
  let progressState = draftFromArtifact<BuildProgressDraft>(
    progressArt,
    emptyBuildProgressDraft(),
  );

  if (buildState.draft.processStep === 'started' && buildState.draft.dryRun) {
    progressState = {
      draft: simulateDryRunProgress(buildState.draft),
      locked: progressState.locked,
    };
  }

  const masterPayload = master?.payload as { locked?: MvpLaunchMaster } | MvpLaunchMaster | null;

  return NextResponse.json({
    mvpLaunch: {
      currentStep: stage?.currentStep || 'homepage',
      currentScreen: stage?.currentScreen || 'explainer',
      status: stage?.status || 'active',
    },
    ingest: {
      releaseName: ingest.releaseName,
      mustHaveCount: ingest.mustHaveCount,
      journeyCount: ingest.journeyCount,
      phase71Locked: ingest.phase71Locked,
    },
    homepage: homepageState,
    build: buildState,
    progress: {
      ...progressState,
      live: isMvpLive(progressState.draft),
    },
    master: {
      locked: master?.status === 'locked',
      payload:
        masterPayload && typeof masterPayload === 'object' && 'locked' in masterPayload
          ? masterPayload.locked
          : masterPayload,
    },
    studioLive: shouldCallLiveMvpStudio(),
  });
}
