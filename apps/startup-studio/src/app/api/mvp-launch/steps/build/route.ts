import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import { updateMvpLaunchCursor } from '@/lib/founder-fit/progress';
import { resolveAppTenantId } from '@/lib/constants';
import {
  STAGE721_HOMEPAGE_ARTIFACT_KEY,
  STAGE722_BUILD_ARTIFACT_KEY,
  STAGE723_PROGRESS_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyHomepageCopyDraft,
  emptyMvpBuildDraft,
  mvpBuildDraftSchema,
  type BuildProgressDraft,
  type HomepageCopyDraft,
  type MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import { loadPhase71Ingest } from '@/lib/mvp-launch/ingest/phase71-ingest';
import { prereqJson, requireHomepageLocked } from '@/lib/mvp-launch/prerequisites';
import {
  initialMilestones,
  simulateDryRunProgress,
} from '@/lib/mvp-launch/progress/milestones';
import { buildStudioMvpCreateBrief } from '@/lib/mvp-launch/studio/build-studio-brief';
import {
  createStudioMvpApp,
  getStudioMvpApp,
  mapStudioProgressToDraft,
  shouldCallLiveMvpStudio,
} from '@/lib/mvp-launch/studio/mvp-app-client';
import { mintIngestToken } from '@/lib/pretotyping/painted-door/ingest-token';
import { upsertFact } from '@/lib/workspace-memory/facts';
import { resetMvpLaunchBuild } from '@/lib/mvp-launch/reset-build';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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

function unwrapBuild(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): MvpBuildDraft {
  if (!artifact) return emptyMvpBuildDraft();
  const payload = artifact.payload as { draft?: MvpBuildDraft };
  return { ...emptyMvpBuildDraft(), ...(payload.draft || (artifact.payload as MvpBuildDraft)) };
}

export async function POST(request: NextRequest) {
  try {
  const gate = await requireHomepageLocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as {
    draft?: unknown;
    force?: boolean;
    reset?: boolean;
  };

  if (body.reset) {
    const { deleted } = await resetMvpLaunchBuild({
      tenantId: user.tenantId,
      userId: user.userId,
      includeMaster: true,
    });
    return NextResponse.json({
      reset: true,
      deleted,
      draft: emptyMvpBuildDraft(),
      progress: { milestones: initialMilestones() },
    });
  }

  const existing = unwrapBuild(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
    }),
  );

  const live = shouldCallLiveMvpStudio();
  let reuseExisting = false;
  if (
    !body.force &&
    existing.processStep === 'started' &&
    (existing.mvpAppId || existing.studioProjectId)
  ) {
    if (live && existing.mvpAppId && !existing.mvpAppId.startsWith('dry_')) {
      try {
        await getStudioMvpApp(existing.mvpAppId);
        reuseExisting = true;
      } catch {
        // Studio lost the in-memory record — fall through and recreate.
        reuseExisting = false;
      }
    } else {
      reuseExisting = true;
    }
  }

  if (reuseExisting) {
    return NextResponse.json({ draft: existing, alreadyStarted: true });
  }

  const parsed = mvpBuildDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid build draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const homepage = unwrapHomepage(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    }),
  );
  const ingest = await loadPhase71Ingest(user.tenantId, user.userId);
  const startedAt = new Date().toISOString();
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
    value: { tenantId: user.tenantId, userId: user.userId },
  });

  // Always mint a new briefHash on create. LaunchOS resume uses reuseExisting
  // above; without a nonce, wipe + Start reuses Studio's prior live app and
  // milestones jump straight to "done".
  const rebuildNonce = randomUUID();
  const { briefHash, brief } = buildStudioMvpCreateBrief({
    tenantId: user.tenantId,
    userId: user.userId,
    homepage,
    ingest,
    ingestUrl,
    ingestToken: minted.token,
    rebuildNonce,
  });

  let draft: MvpBuildDraft = {
    ...parsed.data,
    processStep: 'started',
    dryRun: !live,
    startedAt,
    briefHash,
    ingestTokenId: minted.tokenId,
    ingestTokenHash: minted.tokenHash,
    lastError: undefined,
  };

  let progress: BuildProgressDraft = { milestones: initialMilestones() };

  if (!live) {
    const slug = `mvp-${user.userId.slice(0, 8)}-${Date.now().toString(36)}`;
    draft = {
      ...draft,
      studioProjectId: `dry_${slug}`,
      mvpAppId: `dry_${slug}`,
      studioSlug: slug,
      pgSchema: `app_${slug.replace(/-/g, '_')}`.slice(0, 48),
    };
    progress = simulateDryRunProgress(draft);
  } else {
    try {
      const app = await createStudioMvpApp(brief);
      draft = {
        ...draft,
        mvpAppId: app.id,
        studioProjectId: app.studioProjectId || app.id,
        studioSlug: app.slug,
        pgSchema: app.pgSchema,
        dryRun: app.dryRun,
        appUrl: app.appUrl,
      };
      progress = mapStudioProgressToDraft(app);
    } catch (error) {
      draft = {
        ...draft,
        processStep: 'failed',
        lastError: error instanceof Error ? error.message : 'Studio create failed',
      };
      await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: 'mvp_launch',
        artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
        payload: { draft },
      });
      return NextResponse.json({ error: draft.lastError, draft }, { status: 502 });
    }
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
    payload: { draft },
  });
  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
    payload: { draft: progress },
  });
  await updateMvpLaunchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'progress',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, progress, dryRun: draft.dryRun });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Start MVP build failed';
    console.error('[mvp-launch/build]', message, error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
