import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as postHomepage } from '@/app/api/mvp-launch/steps/homepage/route';
import { POST as postBuild } from '@/app/api/mvp-launch/steps/build/route';
import { GET as getProgress } from '@/app/api/mvp-launch/steps/progress/route';
import { GET as getMeasure, POST as postMeasure } from '@/app/api/mvp-launch/steps/measure/route';
import { GET as getState } from '@/app/api/mvp-launch/state/route';
import { POST as postEvent } from '@/app/api/mvp-launch/events/route';
import type { CreateMvpAppBrief } from '@/lib/mvp-launch/studio/mvp-app-client';
import { resolveAppTenantId } from '@/lib/constants';
import { lockArtifact, resetArtifactMemory } from '@/lib/founder-fit/artifacts/store';
import {
  ensureFounderStageProgress,
  resetFounderStageProgressMemory,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE71_MASTER_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import {
  emptyHomepageCopyDraft,
  type HomepageCopyDraft,
  type MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import { STAGE721_HOMEPAGE_ARTIFACT_KEY } from '@/lib/mvp-launch/artifacts/keys';
import { resetWorkspaceFactMemory } from '@/lib/workspace-memory/facts';
import { resetDatabaseServiceCache } from '@/lib/db';
import { resetMemoryStoresForTests } from '@/lib/db/memory-service';
import type { StudioMvpAppResource } from '@/lib/mvp-launch/studio/mvp-app-client';

const TENANT = () => resolveAppTenantId();
const USER = 'mvp_launch_founder_it';

const studioMocks = vi.hoisted(() => ({
  shouldCallLiveMvpStudio: vi.fn(() => false),
  createStudioMvpApp: vi.fn(),
  getStudioMvpApp: vi.fn(),
  advanceStudioMvpApp: vi.fn(),
  publishStudioMvpApp: vi.fn(),
}));

vi.mock('@/lib/auth/session', () => ({
  getSessionUser: vi.fn(async () => ({
    tenantId: resolveAppTenantId(),
    userId: USER,
    email: 'mvp-launch@test.local',
  })),
}));

vi.mock('@/lib/mvp-launch/studio/mvp-app-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mvp-launch/studio/mvp-app-client')>(
    '@/lib/mvp-launch/studio/mvp-app-client',
  );
  return {
    ...actual,
    shouldCallLiveMvpStudio: studioMocks.shouldCallLiveMvpStudio,
    createStudioMvpApp: studioMocks.createStudioMvpApp,
    getStudioMvpApp: studioMocks.getStudioMvpApp,
    advanceStudioMvpApp: studioMocks.advanceStudioMvpApp,
    publishStudioMvpApp: studioMocks.publishStudioMvpApp,
  };
});

function jsonReq(url: string, body?: unknown, method: 'POST' | 'PUT' = 'POST') {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}

function validHomepage(releaseName = 'Pulse MVP'): HomepageCopyDraft {
  return {
    ...emptyHomepageCopyDraft(),
    processStep: 'approve',
    releaseName,
    sectionCountTarget: 6,
    sections: [
      { id: 'hs-1', kind: 'hero', headline: releaseName, body: 'Hero body', ctaLabel: 'Get started' },
      { id: 'hs-2', kind: 'problem', headline: 'Problem', body: 'Pain' },
      { id: 'hs-3', kind: 'solution', headline: 'Solution', body: 'Fix' },
      { id: 'hs-4', kind: 'features', headline: 'Features', body: 'Must-haves', bullets: ['A', 'B'] },
      { id: 'hs-5', kind: 'audience', headline: 'Audience', body: 'Ops leads' },
      {
        id: 'hs-6',
        kind: 'final_cta',
        headline: 'Ready?',
        body: 'Join soft launch',
        ctaLabel: 'Request access',
        ctaHrefHint: '/login',
      },
    ],
    sourceArtifactKeys: [PHASE71_MASTER_ARTIFACT_KEY],
  };
}

async function seedPhase71AndUnlockLaunch() {
  await ensureFounderStageProgress(TENANT(), USER);
  await setStageProgressStatus({
    tenantId: TENANT(),
    userId: USER,
    stageId: 'mvp',
    status: 'complete',
    currentStep: 'prd',
    currentScreen: 'report',
  });
  await setStageProgressStatus({
    tenantId: TENANT(),
    userId: USER,
    stageId: 'mvp_launch',
    status: 'active',
    currentStep: 'homepage',
    currentScreen: 'explainer',
  });
  await lockArtifact({
    tenantId: TENANT(),
    userId: USER,
    stageId: 'mvp',
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    payload: {
      locked: {
        status: 'COMPLETED & LOCKED',
        releaseName: 'Pulse MVP',
        pathwayId: 'S1',
        features: [
          {
            featId: 'FEAT-1',
            name: 'Core workflow',
            valueSummary: 'Aha',
            moscow: 'must',
            targetRelease: 'v1.0',
            pri: 'P0',
            sev: 'Sev-1',
            effortDays: 5,
            effortCredits: 11,
            deliveryMode: 'software',
            upstreamIds: [],
            journeyIds: ['UJ-1'],
            scopeSignal: 'keep',
          },
        ],
        journeys: [
          {
            ujId: 'UJ-1',
            persona: 'Ops lead',
            trigger: 'Chaos',
            steps: [{ stepId: 's1', label: 'Open' }],
            ahaOutcome: 'Report in 10 minutes',
            featIds: ['FEAT-1'],
          },
        ],
        activationGoals: ['Complete core journey'],
        retentionGoals: ['Return in 7 days'],
        explicitNonGoals: ['No marketplace'],
        beachheadIcpIds: ['ICP-1'],
        prdMarkdown: '# Pulse MVP\n\nMust-have core workflow.',
        executiveMemoMarkdown: 'Ship Pulse for ops leads.',
        phase72Gateway: { status: 'UNLOCKED', nextPhase: 'soft_launch' },
      },
    },
  });
}

async function lockHomepage(draft: HomepageCopyDraft = validHomepage()) {
  const res = await postHomepage(
    jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft }),
  );
  expect(res.status).toBe(200);
  return (await res.json()) as { locked: HomepageCopyDraft };
}

function studioApp(partial?: Partial<StudioMvpAppResource>): StudioMvpAppResource {
  return {
    id: 'studio_app_1',
    studioProjectId: 'studio_proj_1',
    slug: 'pulse-mvp-abc12345',
    title: 'Pulse MVP',
    pgSchema: 'pulse_mvp_abc12345',
    stage: 'scaffold',
    status: 'running',
    dryRun: false,
    founderProgress: [
      { milestoneId: 'workspace', label: 'Workspace', status: 'active', studioStage: 'scaffold' },
      { milestoneId: 'design', label: 'Design', status: 'pending' },
      { milestoneId: 'plan', label: 'Plan', status: 'pending' },
      { milestoneId: 'build', label: 'Build', status: 'pending' },
      { milestoneId: 'publish', label: 'Publish', status: 'pending' },
      { milestoneId: 'live', label: 'Live', status: 'pending' },
    ],
    technical: { agentId: 'agent_1', lastMessage: 'Scaffolding' },
    ...partial,
  };
}

describe('mvp-launch build + publish integration', () => {
  beforeEach(async () => {
    resetArtifactMemory();
    resetWorkspaceFactMemory();
    resetFounderStageProgressMemory();
    resetDatabaseServiceCache();
    resetMemoryStoresForTests();
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(false);
    studioMocks.createStudioMvpApp.mockReset();
    studioMocks.getStudioMvpApp.mockReset();
    studioMocks.advanceStudioMvpApp.mockReset();
    studioMocks.publishStudioMvpApp.mockReset();
    delete process.env.LAUNCHOS_STUDIO_MVP_LIVE;
    delete process.env.GENTIC_STUDIO_BASE_URL;
    await seedPhase71AndUnlockLaunch();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('rejects start build until homepage is approved', async () => {
    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toMatch(/Homepage copy/i);
  });

  it('starts a dry-run build and returns JSON draft + progress', async () => {
    await lockHomepage();
    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.headers.get('content-type')).toMatch(/json/i);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      draft: MvpBuildDraft;
      progress: { milestones: unknown[] };
      dryRun: boolean;
    };
    expect(body.dryRun).toBe(true);
    expect(body.draft.processStep).toBe('started');
    expect(body.draft.mvpAppId).toMatch(/^dry_/);
    expect(body.progress.milestones.length).toBeGreaterThan(0);
  });

  it('returns alreadyStarted on second start without force', async () => {
    await lockHomepage();
    const first = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(first.status).toBe(200);
    const second = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(second.status).toBe(200);
    const body = await second.json();
    expect(body.alreadyStarted).toBe(true);
    expect(body.draft.processStep).toBe('started');
  });

  it('reset clears build artifacts then force starts a new dry-run', async () => {
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const reset = await postBuild(
      jsonReq('http://localhost/api/mvp-launch/steps/build', { reset: true }),
    );
    expect(reset.status).toBe(200);
    const resetBody = await reset.json();
    expect(resetBody.reset).toBe(true);
    expect(resetBody.draft.processStep).toBe('confirm');

    const restarted = await postBuild(
      jsonReq('http://localhost/api/mvp-launch/steps/build', { force: true }),
    );
    expect(restarted.status).toBe(200);
    const body = await restarted.json();
    expect(body.draft.processStep).toBe('started');
    expect(body.draft.mvpAppId).toMatch(/^dry_/);
  });

  it('polls dry-run progress toward live without calling Studio', async () => {
    await lockHomepage();
    const started = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const startedBody = await started.json();
    // Force dry-run clock into the past so simulateDryRunProgress reaches live.
    const { upsertDraftArtifact } = await import('@/lib/founder-fit/artifacts/store');
    const { STAGE722_BUILD_ARTIFACT_KEY } = await import('@/lib/mvp-launch/artifacts/keys');
    await upsertDraftArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp_launch',
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
      payload: {
        draft: {
          ...startedBody.draft,
          startedAt: new Date(Date.now() - 120_000).toISOString(),
        },
      },
    });

    const progress = await getProgress();
    expect(progress.status).toBe(200);
    const body = await progress.json();
    expect(body.live).toBe(true);
    expect(body.build.appUrl).toMatch(/dry-run/);
    expect(studioMocks.createStudioMvpApp).not.toHaveBeenCalled();
  });

  it('live create calls Studio and persists mvpAppId', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();

    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(studioMocks.createStudioMvpApp).toHaveBeenCalledOnce();
    expect(body.draft.mvpAppId).toBe('studio_app_1');
    expect(body.draft.studioProjectId).toBe('studio_proj_1');
    expect(body.draft.dryRun).toBe(false);
    expect(body.progress.milestones[0].status).toBe('active');
  });

  it('wipe-equivalent restart without force still mints a new briefHash', async () => {
    // db:wipe-demo-mvp-launch clears LaunchOS artifacts but Studio still has the
    // prior live app keyed by briefHash — each new Start must bust that key.
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp
      .mockResolvedValueOnce(studioApp({ id: 'studio_app_1' }))
      .mockResolvedValueOnce(
        studioApp({
          id: 'studio_app_2',
          stage: 'scaffold',
          status: 'running',
          appUrl: undefined,
          founderProgress: [
            { milestoneId: 'workspace', label: 'Workspace', status: 'active' },
            { milestoneId: 'design', label: 'Design', status: 'pending' },
            { milestoneId: 'plan', label: 'Plan', status: 'pending' },
            { milestoneId: 'build', label: 'Build', status: 'pending' },
            { milestoneId: 'publish', label: 'Publish', status: 'pending' },
            { milestoneId: 'live', label: 'Live', status: 'pending' },
          ],
        }),
      );
    await lockHomepage();

    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', { reset: true }));
    const second = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(second.status).toBe(200);
    const body = await second.json();
    expect(body.draft.mvpAppId).toBe('studio_app_2');
    const firstBrief = studioMocks.createStudioMvpApp.mock.calls[0][0] as CreateMvpAppBrief;
    const secondBrief = studioMocks.createStudioMvpApp.mock.calls[1][0] as CreateMvpAppBrief;
    expect(secondBrief.briefHash).not.toEqual(firstBrief.briefHash);
    expect(body.progress.milestones.every((m: { status: string }) => m.status === 'done')).toBe(
      false,
    );
  });

  it('live create Studio HTML failure returns JSON 502 (never HTML)', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockRejectedValue(
      new Error(
        'Studio returned HTML (404) instead of JSON — check GENTIC_STUDIO_BASE_URL and /api/mvp-apps.',
      ),
    );
    await lockHomepage();

    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.headers.get('content-type')).toMatch(/json/i);
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error).toMatch(/HTML \(404\)|GENTIC_STUDIO_BASE_URL|mvp-apps/i);
    expect(body.draft.processStep).toBe('failed');
  });

  it('live create Studio throw returns JSON 502 with message', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockRejectedValue(new Error('provision failed'));
    await lockHomepage();

    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error).toBe('provision failed');
  });

  it('progress poll advances then publishes when Studio is awaiting_publish', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockResolvedValue(
      studioApp({ stage: 'implement', status: 'running', appUrl: undefined }),
    );
    studioMocks.advanceStudioMvpApp.mockResolvedValue(
      studioApp({
        stage: 'publish',
        status: 'awaiting_publish',
        founderProgress: [
          { milestoneId: 'workspace', label: 'Workspace', status: 'done' },
          { milestoneId: 'design', label: 'Design', status: 'done' },
          { milestoneId: 'plan', label: 'Plan', status: 'done' },
          { milestoneId: 'build', label: 'Build', status: 'done' },
          { milestoneId: 'publish', label: 'Publish', status: 'active', studioStage: 'publish' },
          { milestoneId: 'live', label: 'Live', status: 'pending' },
        ],
      }),
    );
    studioMocks.publishStudioMvpApp.mockResolvedValue(
      studioApp({
        stage: 'ready',
        status: 'ready',
        appUrl: 'https://pulse-mvp.vercel.app',
        founderProgress: [
          { milestoneId: 'workspace', label: 'Workspace', status: 'done' },
          { milestoneId: 'design', label: 'Design', status: 'done' },
          { milestoneId: 'plan', label: 'Plan', status: 'done' },
          { milestoneId: 'build', label: 'Build', status: 'done' },
          { milestoneId: 'publish', label: 'Publish', status: 'done' },
          { milestoneId: 'live', label: 'Live', status: 'done' },
        ],
      }),
    );

    const res = await getProgress();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(studioMocks.advanceStudioMvpApp).toHaveBeenCalledWith('studio_app_1', 'implement');
    expect(studioMocks.publishStudioMvpApp).toHaveBeenCalledWith('studio_app_1');
    expect(body.live).toBe(true);
    expect(body.build.appUrl).toBe('https://pulse-mvp.vercel.app');
  });

  it('progress recreates Studio app when get returns not found', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp
      .mockResolvedValueOnce(studioApp())
      .mockResolvedValueOnce(
        studioApp({
          id: 'studio_app_2',
          studioProjectId: 'studio_proj_2',
          founderProgress: [
            { milestoneId: 'workspace', label: 'Workspace', status: 'done' },
            { milestoneId: 'design', label: 'Design', status: 'active' },
            { milestoneId: 'plan', label: 'Plan', status: 'pending' },
            { milestoneId: 'build', label: 'Build', status: 'pending' },
            { milestoneId: 'publish', label: 'Publish', status: 'pending' },
            { milestoneId: 'live', label: 'Live', status: 'pending' },
          ],
        }),
      );
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockRejectedValue(new Error('Studio get failed (404)'));

    const res = await getProgress();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(studioMocks.createStudioMvpApp).toHaveBeenCalledTimes(2);
    expect(body.build.mvpAppId).toBe('studio_app_2');
  });

  it('measure lock requires live appUrl', async () => {
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const res = await postMeasure(jsonReq('http://localhost/api/mvp-launch/steps/measure', {}));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/live/i);
  });

  it('measure lock succeeds after dry-run reaches live', async () => {
    await lockHomepage();
    const started = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const startedBody = await started.json();
    const { upsertDraftArtifact } = await import('@/lib/founder-fit/artifacts/store');
    const { STAGE722_BUILD_ARTIFACT_KEY, STAGE723_PROGRESS_ARTIFACT_KEY } = await import(
      '@/lib/mvp-launch/artifacts/keys'
    );
    await upsertDraftArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp_launch',
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
      payload: {
        draft: {
          ...startedBody.draft,
          startedAt: new Date(Date.now() - 120_000).toISOString(),
          appUrl: 'https://example.com/dry-run/pulse',
        },
      },
    });
    await upsertDraftArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp_launch',
      artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
      payload: {
        draft: {
          milestones: [
            { milestoneId: 'live', label: 'Live', status: 'done' },
          ],
          appUrl: 'https://example.com/dry-run/pulse',
        },
      },
    });

    const res = await postMeasure(jsonReq('http://localhost/api/mvp-launch/steps/measure', {}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.locked.status).toBe('COMPLETED & LOCKED');
    expect(body.locked.urls.homepage).toMatch(/dry-run/);

    const snap = await getMeasure();
    expect(snap.status).toBe(200);
    const measure = await snap.json();
    expect(measure.locked).toBe(true);
  });

  it('ingest endpoint accepts mvp_page_view with relaxed auth (JSON, never HTML)', async () => {
    await lockHomepage();
    const started = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const draft = (await started.json()).draft as MvpBuildDraft;
    expect(draft.ingestTokenHash).toBeTruthy();

    // Token plaintext is not persisted on the draft — relaxed mode covers gateway smoke tests.
    process.env.LAUNCHOS_INGEST_RELAXED = '1';
    const eventRes = await postEvent(
      new NextRequest('http://localhost/api/mvp-launch/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify({ event: 'mvp_page_view', path: '/' }),
      }),
    );
    expect(eventRes.headers.get('content-type')).toMatch(/json/i);
    expect(eventRes.status).toBe(201);
    delete process.env.LAUNCHOS_INGEST_RELAXED;
  });

  it('live create brief includes measurement ingestUrl + ingestToken', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    process.env.LAUNCHOS_PUBLIC_BASE_URL = 'https://launchos.example.test';
    await lockHomepage();

    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.status).toBe(200);
    expect(studioMocks.createStudioMvpApp).toHaveBeenCalledOnce();
    const brief = studioMocks.createStudioMvpApp.mock.calls[0][0] as CreateMvpAppBrief;
    expect(brief.measurement.ingestUrl).toBe(
      'https://launchos.example.test/api/mvp-launch/events',
    );
    expect(brief.measurement.ingestToken.length).toBeGreaterThan(8);
    expect(brief.measurement.events).toEqual(['mvp_page_view', 'mvp_signup', 'mvp_login']);
    delete process.env.LAUNCHOS_PUBLIC_BASE_URL;
  });

  it('already-live Studio poll skips advance and publish', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockResolvedValue(
      studioApp({
        stage: 'ready',
        status: 'ready',
        appUrl: 'https://pulse-mvp.vercel.app',
        founderProgress: [
          { milestoneId: 'workspace', label: 'Workspace', status: 'done' },
          { milestoneId: 'design', label: 'Design', status: 'done' },
          { milestoneId: 'plan', label: 'Plan', status: 'done' },
          { milestoneId: 'build', label: 'Build', status: 'done' },
          { milestoneId: 'publish', label: 'Publish', status: 'done' },
          { milestoneId: 'live', label: 'Live', status: 'done' },
        ],
      }),
    );

    const res = await getProgress();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.live).toBe(true);
    expect(body.build.appUrl).toBe('https://pulse-mvp.vercel.app');
    expect(studioMocks.advanceStudioMvpApp).not.toHaveBeenCalled();
    expect(studioMocks.publishStudioMvpApp).not.toHaveBeenCalled();
  });

  it('advance failure does not call publish and stays JSON', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockResolvedValue(
      studioApp({ stage: 'implement', status: 'running' }),
    );
    studioMocks.advanceStudioMvpApp.mockRejectedValue(new Error('Cloud Agent timed out'));

    const res = await getProgress();
    expect(res.headers.get('content-type')).toMatch(/json/i);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(studioMocks.publishStudioMvpApp).not.toHaveBeenCalled();
    expect(body.progress.technical?.lastMessage).toMatch(/Cloud Agent timed out/i);
    expect(body.progress.milestones?.[0]?.status).toBe('error');
    expect(body.build?.lastError).toMatch(/Cloud Agent timed out/i);
  });

  it('publish failure stays JSON with technical lastMessage', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockResolvedValue(
      studioApp({ stage: 'publish', status: 'awaiting_publish' }),
    );
    studioMocks.publishStudioMvpApp.mockRejectedValue(
      new Error(
        'Studio returned HTML (502) instead of JSON — check GENTIC_STUDIO_BASE_URL and /api/mvp-apps.',
      ),
    );

    const res = await getProgress();
    expect(res.headers.get('content-type')).toMatch(/json/i);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.progress.technical?.lastMessage).toMatch(/HTML \(502\)|mvp-apps/i);
    expect(body.live).toBe(false);
  });

  it('measure rejects second lock after soft-launch baseline is locked', async () => {
    await lockHomepage();
    const started = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const startedBody = await started.json();
    const { upsertDraftArtifact } = await import('@/lib/founder-fit/artifacts/store');
    const { STAGE722_BUILD_ARTIFACT_KEY, STAGE723_PROGRESS_ARTIFACT_KEY } = await import(
      '@/lib/mvp-launch/artifacts/keys'
    );
    await upsertDraftArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp_launch',
      artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
      payload: {
        draft: {
          ...startedBody.draft,
          appUrl: 'https://example.com/dry-run/pulse',
        },
      },
    });
    await upsertDraftArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp_launch',
      artifactKey: STAGE723_PROGRESS_ARTIFACT_KEY,
      payload: {
        draft: {
          milestones: [{ milestoneId: 'live', label: 'Live', status: 'done' }],
          appUrl: 'https://example.com/dry-run/pulse',
        },
      },
    });

    const first = await postMeasure(jsonReq('http://localhost/api/mvp-launch/steps/measure', {}));
    expect(first.status).toBe(200);
    const second = await postMeasure(jsonReq('http://localhost/api/mvp-launch/steps/measure', {}));
    expect(second.status).toBe(409);
    const body = await second.json();
    expect(body.error).toMatch(/already locked|Soft-launch baseline/i);
  });

  it('force restart after live publish creates a new Studio app id', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp
      .mockResolvedValueOnce(studioApp({ id: 'studio_app_1', studioProjectId: 'studio_proj_1' }))
      .mockResolvedValueOnce(studioApp({ id: 'studio_app_2', studioProjectId: 'studio_proj_2' }));
    await lockHomepage();

    const first = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect((await first.json()).draft.mvpAppId).toBe('studio_app_1');
    const firstBrief = studioMocks.createStudioMvpApp.mock.calls[0][0] as CreateMvpAppBrief;

    const reset = await postBuild(
      jsonReq('http://localhost/api/mvp-launch/steps/build', { reset: true }),
    );
    expect(reset.status).toBe(200);

    const restarted = await postBuild(
      jsonReq('http://localhost/api/mvp-launch/steps/build', { force: true }),
    );
    expect(restarted.status).toBe(200);
    const body = await restarted.json();
    expect(body.draft.mvpAppId).toBe('studio_app_2');
    expect(studioMocks.createStudioMvpApp).toHaveBeenCalledTimes(2);
    const secondBrief = studioMocks.createStudioMvpApp.mock.calls[1][0] as CreateMvpAppBrief;
    // Force must bust briefHash or Studio returns the already-live app immediately.
    expect(secondBrief.briefHash).not.toEqual(firstBrief.briefHash);
  });

  it('LIVE flag without Studio base URL stays dry-run (actual gate)', async () => {
    const actual = await vi.importActual<typeof import('@/lib/mvp-launch/studio/mvp-app-client')>(
      '@/lib/mvp-launch/studio/mvp-app-client',
    );
    studioMocks.shouldCallLiveMvpStudio.mockImplementation(actual.shouldCallLiveMvpStudio);
    process.env.LAUNCHOS_STUDIO_MVP_LIVE = '1';
    delete process.env.GENTIC_STUDIO_BASE_URL;
    delete process.env.NEXT_PUBLIC_GENTIC_STUDIO_BASE_URL;

    await lockHomepage();
    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.dryRun).toBe(true);
    expect(body.draft.mvpAppId).toMatch(/^dry_/);
    expect(studioMocks.createStudioMvpApp).not.toHaveBeenCalled();
    delete process.env.LAUNCHOS_STUDIO_MVP_LIVE;
  });

  it('state route exposes live appUrl after Studio publish', async () => {
    studioMocks.shouldCallLiveMvpStudio.mockReturnValue(true);
    studioMocks.createStudioMvpApp.mockResolvedValue(studioApp());
    await lockHomepage();
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    studioMocks.getStudioMvpApp.mockResolvedValue(
      studioApp({
        stage: 'ready',
        status: 'ready',
        appUrl: 'https://pulse-mvp.vercel.app',
      }),
    );
    await getProgress();

    const res = await getState();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.build.draft.appUrl).toBe('https://pulse-mvp.vercel.app');
    expect(body.studioLive || body.progress?.draft?.appUrl || body.build.draft.appUrl).toBeTruthy();
  });
});

