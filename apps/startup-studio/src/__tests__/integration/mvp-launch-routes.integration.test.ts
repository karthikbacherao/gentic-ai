import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getState } from '@/app/api/mvp-launch/state/route';
import { OPTIONS as optionsEvents, POST as postEvent } from '@/app/api/mvp-launch/events/route';
import {
  GET as getHomepage,
  POST as postHomepage,
  PUT as putHomepage,
} from '@/app/api/mvp-launch/steps/homepage/route';
import { POST as postBuild } from '@/app/api/mvp-launch/steps/build/route';
import { GET as getProgress } from '@/app/api/mvp-launch/steps/progress/route';
import { GET as getMeasure, POST as postMeasure } from '@/app/api/mvp-launch/steps/measure/route';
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
} from '@/lib/mvp-launch/artifacts/schemas';
import { resetWorkspaceFactMemory } from '@/lib/workspace-memory/facts';
import { resetDatabaseServiceCache } from '@/lib/db';
import { resetMemoryStoresForTests } from '@/lib/db/memory-service';
import { readJsonResponse } from '@/lib/http/read-json-response';

const TENANT = () => resolveAppTenantId();
const USER = 'mvp_launch_routes_it';

function resolveRepoRoot(): string {
  const fromCwd = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  if (fromCwd.status === 0 && fromCwd.stdout.trim()) return fromCwd.stdout.trim();
  // Test file: apps/startup-studio/src/__tests__/integration → repo root is 5 levels up.
  return path.resolve(__dirname, '../../../../../');
}

vi.mock('@/lib/auth/session', () => ({
  getSessionUser: vi.fn(async () => ({
    tenantId: resolveAppTenantId(),
    userId: USER,
    email: 'mvp-launch-routes@test.local',
  })),
}));

vi.mock('@/lib/mvp-launch/studio/mvp-app-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mvp-launch/studio/mvp-app-client')>(
    '@/lib/mvp-launch/studio/mvp-app-client',
  );
  return {
    ...actual,
    shouldCallLiveMvpStudio: vi.fn(() => false),
    createStudioMvpApp: vi.fn(),
    getStudioMvpApp: vi.fn(),
    advanceStudioMvpApp: vi.fn(),
    publishStudioMvpApp: vi.fn(),
  };
});

function jsonReq(url: string, body?: unknown, method: 'POST' | 'PUT' = 'POST') {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}

async function expectJsonResponse(res: Response) {
  const contentType = res.headers.get('content-type') || '';
  expect(contentType).toMatch(/json/i);
  const text = await res.clone().text();
  expect(text.trim().startsWith('<')).toBe(false);
  expect(() => JSON.parse(text || '{}')).not.toThrow();
  return JSON.parse(text || '{}') as Record<string, unknown>;
}

function validHomepage(releaseName = 'Pulse MVP'): HomepageCopyDraft {
  return {
    ...emptyHomepageCopyDraft(),
    processStep: 'approve',
    releaseName,
    sectionCountTarget: 6,
    sections: [
      { id: 'hs-1', kind: 'hero', headline: releaseName, body: 'Hero body', ctaLabel: 'Go' },
      { id: 'hs-2', kind: 'problem', headline: 'Problem', body: 'Pain' },
      { id: 'hs-3', kind: 'solution', headline: 'Solution', body: 'Fix' },
      { id: 'hs-4', kind: 'features', headline: 'Features', body: 'Must-haves' },
      { id: 'hs-5', kind: 'audience', headline: 'Audience', body: 'Ops' },
      {
        id: 'hs-6',
        kind: 'final_cta',
        headline: 'Ready?',
        body: 'Join',
        ctaLabel: 'Request access',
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
        prdMarkdown: '# Pulse MVP',
        executiveMemoMarkdown: 'Ship Pulse',
        phase72Gateway: { status: 'UNLOCKED', nextPhase: 'soft_launch' },
      },
    },
  });
}

describe('mvp-launch route surface (HTML-404 guards)', () => {
  beforeEach(async () => {
    resetArtifactMemory();
    resetWorkspaceFactMemory();
    resetFounderStageProgressMemory();
    resetDatabaseServiceCache();
    resetMemoryStoresForTests();
    await seedPhase71AndUnlockLaunch();
  });

  it('does not gitignore the Start Build API route folder named build', () => {
    // Global `.gitignore` has `build` — without an explicit un-ignore, Cloud Run
    // deploys omit this route and POST /api/mvp-launch/steps/build returns HTML 404.
    const repoRoot = resolveRepoRoot();
    const routeRel = 'apps/startup-studio/src/app/api/mvp-launch/steps/build/route.ts';
    const ignored = spawnSync('git', ['check-ignore', '-q', routeRel], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    // git check-ignore: 0 = ignored, 1 = not ignored
    expect(ignored.status).toBe(1);

    const tracked = spawnSync('git', ['ls-files', '--error-unmatch', routeRel], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(tracked.status).toBe(0);
  });

  it('exports POST from the build route module (deployable handler)', async () => {
    const mod = await import('@/app/api/mvp-launch/steps/build/route');
    expect(typeof mod.POST).toBe('function');
  });

  it('GET /state returns JSON', async () => {
    const res = await getState();
    const body = await expectJsonResponse(res);
    expect(res.status).toBe(200);
    expect(body.mvpLaunch).toBeTruthy();
    expect(body.homepage).toBeTruthy();
  });

  it('GET/PUT/POST /homepage return JSON across the approve path', async () => {
    const getRes = await getHomepage();
    await expectJsonResponse(getRes);
    expect(getRes.status).toBe(200);

    const putRes = await putHomepage(
      jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft: validHomepage() }, 'PUT'),
    );
    await expectJsonResponse(putRes);
    expect(putRes.status).toBe(200);

    const postRes = await postHomepage(
      jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft: validHomepage() }),
    );
    await expectJsonResponse(postRes);
    expect(postRes.status).toBe(200);
  });

  it('POST /build returns JSON (never HTML 404) after homepage lock', async () => {
    await postHomepage(
      jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft: validHomepage() }),
    );
    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const body = await expectJsonResponse(res);
    expect(res.status).toBe(200);
    expect(body.draft).toBeTruthy();
  });

  it('POST /build without homepage lock returns JSON 403 (not HTML)', async () => {
    const res = await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const body = await expectJsonResponse(res);
    expect(res.status).toBe(403);
    expect(String(body.error || '')).toMatch(/Homepage/i);
  });

  it('GET /progress returns JSON after dry-run start', async () => {
    await postHomepage(
      jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft: validHomepage() }),
    );
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));
    const res = await getProgress();
    const body = await expectJsonResponse(res);
    expect(res.status).toBe(200);
    expect(body.build).toBeTruthy();
    expect(body.progress).toBeTruthy();
  });

  it('GET/POST /measure return JSON including pre-live 400', async () => {
    await postHomepage(
      jsonReq('http://localhost/api/mvp-launch/steps/homepage', { draft: validHomepage() }),
    );
    await postBuild(jsonReq('http://localhost/api/mvp-launch/steps/build', {}));

    const getRes = await getMeasure();
    await expectJsonResponse(getRes);
    expect(getRes.status).toBe(200);

    const postRes = await postMeasure(
      jsonReq('http://localhost/api/mvp-launch/steps/measure', {}),
    );
    const body = await expectJsonResponse(postRes);
    expect(postRes.status).toBe(400);
    expect(String(body.error || '')).toMatch(/live/i);
  });

  it('POST /events missing auth returns JSON 401 (not HTML)', async () => {
    const res = await postEvent(
      new NextRequest('http://localhost/api/mvp-launch/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'mvp_page_view' }),
      }),
    );
    const body = await expectJsonResponse(res);
    expect(res.status).toBe(401);
    expect(String(body.error || '')).toMatch(/token|auth/i);
  });

  it('OPTIONS /events returns CORS headers without HTML body', async () => {
    const res = await optionsEvents();
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const text = await res.text();
    expect(text.trim().startsWith('<')).toBe(false);
  });

  it('readJsonResponse maps HTML 404 to the exact operator-facing message', async () => {
    const res = new Response('<!DOCTYPE html><html><body>Not Found</body></html>', {
      status: 404,
      headers: { 'Content-Type': 'text/html' },
    });
    await expect(readJsonResponse(res)).rejects.toThrow(
      /API returned HTML \(404\) instead of JSON — check the route deploy, auth session, and Cloud Run timeout\/logs\./,
    );
  });
});
