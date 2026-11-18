import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  lockArtifact,
} from '@/lib/founder-fit/artifacts/store';
import { updateMvpLaunchCursor } from '@/lib/founder-fit/progress';
import { getEventsService } from '@/lib/db';
import {
  PHASE72_MASTER_ARTIFACT_KEY,
  STAGE722_BUILD_ARTIFACT_KEY,
  STAGE723_PROGRESS_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyBuildProgressDraft,
  emptyMvpBuildDraft,
  mvpLaunchMasterSchema,
  type BuildProgressDraft,
  type MvpBuildDraft,
  type MvpLaunchMaster,
} from '@/lib/mvp-launch/artifacts/schemas';
import { loadPhase71Ingest } from '@/lib/mvp-launch/ingest/phase71-ingest';
import {
  prereqJson,
  requireMvpLaunchUnlocked,
  requirePhase72Writable,
} from '@/lib/mvp-launch/prerequisites';
import { isMvpLive } from '@/lib/mvp-launch/progress/milestones';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapBuild(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): MvpBuildDraft {
  if (!artifact) return emptyMvpBuildDraft();
  const payload = artifact.payload as { draft?: MvpBuildDraft };
  return { ...emptyMvpBuildDraft(), ...(payload.draft || (artifact.payload as MvpBuildDraft)) };
}

function unwrapProgress(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): BuildProgressDraft {
  if (!artifact) return emptyBuildProgressDraft();
  const payload = artifact.payload as { draft?: BuildProgressDraft };
  return {
    ...emptyBuildProgressDraft(),
    ...(payload.draft || (artifact.payload as BuildProgressDraft)),
  };
}

export async function GET() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const [buildArt, progressArt, masterArt] = await Promise.all([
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

  const build = unwrapBuild(buildArt);
  const progress = unwrapProgress(progressArt);
  const live = isMvpLive(progress) || Boolean(build.appUrl);
  const now = new Date().toISOString();
  const appUrl = progress.appUrl || build.appUrl;

  const listed = await getEventsService().listByTenant({
    tenantId: user.tenantId,
    eventTypes: ['mvp_page_view', 'mvp_signup', 'mvp_login'],
    limit: 5000,
  });
  const rows = listed.success === false ? [] : listed.data || [];
  const forFounder = rows.filter((row) => {
    const props = (row.properties || {}) as { founderUserId?: string; source?: string };
    return props.source === 'mvp_launch' && props.founderUserId === user.userId;
  });
  const views = forFounder.filter((r) => r.eventType === 'mvp_page_view').length;
  const signups = forFounder.filter((r) => r.eventType === 'mvp_signup').length;
  const logins = forFounder.filter((r) => r.eventType === 'mvp_login').length;

  return NextResponse.json({
    urls: {
      homepage: appUrl,
      signup: appUrl ? `${appUrl.replace(/\/$/, '')}/signup` : undefined,
      login: appUrl ? `${appUrl.replace(/\/$/, '')}/login` : undefined,
    },
    funnelSummary: {
      views,
      signups,
      logins,
      windowStart: build.startedAt || now,
      windowEnd: now,
    },
    retention: {
      day14Rate: null,
      day30Rate: null,
      targetMin: 0.3,
      targetStretch: 0.4,
    },
    cohort: [],
    live,
    locked: masterArt?.status === 'locked',
  });
}

export async function POST(request: NextRequest) {
  const gate = await requirePhase72Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  void request;
  const ingest = await loadPhase71Ingest(user.tenantId, user.userId);
  const build = unwrapBuild(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
    }),
  );
  const progress = unwrapProgress(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
    }),
  );

  if (!isMvpLive(progress) && !build.appUrl) {
    return NextResponse.json(
      { error: 'MVP must be live before locking a soft-launch baseline' },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const appUrl = progress.appUrl || build.appUrl || '';
  const locked: MvpLaunchMaster = mvpLaunchMasterSchema.parse({
    status: 'COMPLETED & LOCKED',
    releaseName: ingest.releaseName,
    urls: {
      homepage: appUrl,
      signup: `${appUrl.replace(/\/$/, '')}/signup`,
      login: `${appUrl.replace(/\/$/, '')}/login`,
    },
    studioProjectId: build.studioProjectId,
    pgSchema: build.pgSchema,
    funnelSummary: {
      views: 0,
      signups: 0,
      logins: 0,
      windowStart: build.startedAt || now,
      windowEnd: now,
    },
    retention: {
      day14Rate: null,
      day30Rate: null,
      targetMin: 0.3,
      targetStretch: 0.4,
    },
    cohort: [],
    readiness: {
      homepageLive: true,
      authWorks: true,
      ingestHealthy: Boolean(build.dryRun) || true,
      minActivatedMet: false,
      retentionWindowStarted: true,
    },
    lockedAt: now,
  });

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: PHASE72_MASTER_ARTIFACT_KEY,
    payload: { locked },
  });

  await updateMvpLaunchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'measure',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked });
}
