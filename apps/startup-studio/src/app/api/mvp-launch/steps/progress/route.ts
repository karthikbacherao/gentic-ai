import { NextResponse } from 'next/server';
import {
  getLatestArtifact,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import {
  STAGE721_HOMEPAGE_ARTIFACT_KEY,
  STAGE722_BUILD_ARTIFACT_KEY,
  STAGE723_PROGRESS_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyBuildProgressDraft,
  emptyHomepageCopyDraft,
  emptyMvpBuildDraft,
  type BuildProgressDraft,
  type HomepageCopyDraft,
  type MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import { loadPhase71Ingest } from '@/lib/mvp-launch/ingest/phase71-ingest';
import { prereqJson, requireMvpLaunchUnlocked } from '@/lib/mvp-launch/prerequisites';
import { initialMilestones, isMvpLive, simulateDryRunProgress } from '@/lib/mvp-launch/progress/milestones';
import {
  buildStudioMvpCreateBrief,
  isStudioMvpAppMissingError,
} from '@/lib/mvp-launch/studio/build-studio-brief';
import {
  advanceStudioMvpApp,
  createStudioMvpApp,
  getStudioMvpApp,
  mapStudioProgressToDraft,
  publishStudioMvpApp,
  shouldCallLiveMvpStudio,
} from '@/lib/mvp-launch/studio/mvp-app-client';
import { mintIngestToken } from '@/lib/pretotyping/painted-door/ingest-token';
import { resolveAppTenantId } from '@/lib/constants';
import { upsertFact } from '@/lib/workspace-memory/facts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapBuild(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): MvpBuildDraft {
  if (!artifact) return emptyMvpBuildDraft();
  const payload = artifact.payload as { draft?: MvpBuildDraft };
  return { ...emptyMvpBuildDraft(), ...(payload.draft || (artifact.payload as MvpBuildDraft)) };
}

function unwrapHomepage(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): HomepageCopyDraft {
  if (!artifact) return emptyHomepageCopyDraft();
  const payload = artifact.payload as {
    draft?: HomepageCopyDraft;
    locked?: HomepageCopyDraft;
  };
  return {
    ...emptyHomepageCopyDraft(),
    ...(payload.locked || payload.draft || (artifact.payload as HomepageCopyDraft)),
  };
}

async function recreateStudioApp(input: {
  tenantId: string;
  userId: string;
  build: MvpBuildDraft;
}): Promise<{ build: MvpBuildDraft; progress: BuildProgressDraft }> {
  const homepage = unwrapHomepage(
    await getLatestArtifact({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    }),
  );
  const ingest = await loadPhase71Ingest(input.tenantId, input.userId);
  const minted = mintIngestToken();
  const publicBase =
    process.env.LAUNCHOS_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    'http://localhost:3040';
  const ingestUrl = `${publicBase.replace(/\/$/, '')}/api/mvp-launch/events`;

  await upsertFact({
    tenantId: resolveAppTenantId(),
    userId: 'ingest-index',
    factKey: `mvp_launch.ingest.${minted.tokenHash}`,
    namespace: 'mvp_launch',
    value: { tenantId: input.tenantId, userId: input.userId },
  });

  const { briefHash, brief } = buildStudioMvpCreateBrief({
    tenantId: input.tenantId,
    userId: input.userId,
    homepage,
    ingest,
    ingestUrl,
    ingestToken: minted.token,
  });

  const app = await createStudioMvpApp(brief);
  const build: MvpBuildDraft = {
    ...input.build,
    processStep: 'started',
    mvpAppId: app.id,
    studioProjectId: app.studioProjectId || app.id,
    studioSlug: app.slug,
    pgSchema: app.pgSchema,
    dryRun: app.dryRun,
    appUrl: app.appUrl || input.build.appUrl,
    briefHash,
    ingestTokenId: minted.tokenId,
    ingestTokenHash: minted.tokenHash,
    lastError: undefined,
  };
  return { build, progress: mapStudioProgressToDraft(app) };
}

export async function GET() {
  try {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const buildArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
  });
  let build = unwrapBuild(buildArt);
  let progress: BuildProgressDraft = emptyBuildProgressDraft();

  const liveStudioId =
    build.processStep === 'started' &&
    Boolean(build.mvpAppId) &&
    !String(build.mvpAppId).startsWith('dry_') &&
    shouldCallLiveMvpStudio();

  if (liveStudioId) {
    try {
      let app;
      try {
        app = await getStudioMvpApp(build.mvpAppId!);
      } catch (error) {
        if (!isStudioMvpAppMissingError(error)) throw error;
        // Studio in-memory store often clears on restart/HMR — recreate (idempotent by briefHash).
        const recreated = await recreateStudioApp({
          tenantId: user.tenantId,
          userId: user.userId,
          build,
        });
        build = recreated.build;
        progress = recreated.progress;
        app = null;
      }
      if (app) {
        if (!app.appUrl && app.stage !== 'ready' && app.stage !== 'publish') {
          app = await advanceStudioMvpApp(build.mvpAppId!, 'implement');
        }
        if (!app.appUrl && (app.stage === 'publish' || app.status === 'awaiting_publish')) {
          app = await publishStudioMvpApp(build.mvpAppId!);
        }
        progress = mapStudioProgressToDraft(app);
        build = {
          ...build,
          appUrl: app.appUrl || build.appUrl,
          pgSchema: app.pgSchema || build.pgSchema,
          studioSlug: app.slug || build.studioSlug,
          dryRun: app.dryRun,
          lastError: undefined,
        };
      }
      await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: 'mvp_launch',
        artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
        payload: { draft: build },
      });
    } catch (error) {
      const lastMessage = error instanceof Error ? error.message : 'Studio poll failed';
      build = { ...build, lastError: lastMessage };
      const milestones = initialMilestones().map((m, index) =>
        index === 0 ? { ...m, status: 'error' as const } : m,
      );
      progress = {
        milestones,
        technical: {
          lastMessage,
          agentId: build.mvpAppId,
        },
      };
      await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: 'mvp_launch',
        artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
        payload: { draft: build },
      });
    }
  } else if (build.processStep === 'started' && build.dryRun) {
    progress = simulateDryRunProgress(build);
    if (progress.appUrl && !build.appUrl) {
      build = { ...build, appUrl: progress.appUrl };
      await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: 'mvp_launch',
        artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
        payload: { draft: build },
      });
    }
  } else {
    const progressArt = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
    });
    if (progressArt) {
      const payload = progressArt.payload as { draft?: BuildProgressDraft };
      progress = {
        ...emptyBuildProgressDraft(),
        ...(payload.draft || (progressArt.payload as BuildProgressDraft)),
      };
    }
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
    payload: { draft: progress },
  });

  return NextResponse.json({
    build,
    progress,
    live: isMvpLive(progress) || Boolean(build.appUrl),
    studioLive: shouldCallLiveMvpStudio(),
  });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Build progress failed';
    console.error('[mvp-launch/progress]', message, error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
