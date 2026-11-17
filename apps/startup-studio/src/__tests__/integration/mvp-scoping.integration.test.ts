import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getBoundary, POST as postBoundary, PUT as putBoundary } from '@/app/api/mvp/steps/boundary/route';
import { GET as getCandidates, POST as postCandidates } from '@/app/api/mvp/steps/candidates/route';
import { GET as getRuthless, POST as postRuthless, PUT as putRuthless } from '@/app/api/mvp/steps/ruthless-editor/route';
import { GET as getPrd, POST as postPrd } from '@/app/api/mvp/steps/prd/route';
import { resolveAppTenantId } from '@/lib/constants';
import { lockArtifact, resetArtifactMemory } from '@/lib/founder-fit/artifacts/store';
import {
  ensureFounderStageProgress,
  resetFounderStageProgressMemory,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE6_MASTER_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import { STAGE63_COPY_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import { recomputeScopeMeter } from '@/lib/mvp/artifacts/schemas';
import { resetWorkspaceFactMemory } from '@/lib/workspace-memory/facts';

const TENANT = () => resolveAppTenantId();
const USER = 'mvp_founder_it';

vi.mock('@/lib/auth/session', () => ({
  getSessionUser: vi.fn(async () => ({
    tenantId: resolveAppTenantId(),
    userId: USER,
    email: 'mvp@test.local',
  })),
}));

vi.mock('@/lib/mvp/ingest/phase6-ingest', () => ({
  loadPhase67Ingest: vi.fn(async () => ({
    phase4Locked: true,
    phase5Locked: true,
    phase6Locked: true,
    phase7GatewayUnlocked: true,
    beachheads: [
      {
        segmentId: 'BH-1',
        name: 'Builders',
        painConfirmationPercent: 70,
        quantifiedStatusQuoLoss: '10h',
        pilotOptInCount: 2,
      },
    ],
    frictions: [
      { id: 'F1', title: 'Manual rework', detail: 'Hours lost', switchingTrigger: 'Deadline' },
    ],
    alternatives: [],
    fourForces: { push: '', pull: '', anxiety: 'Trust', habit: '' },
    guardrails: [],
    designPartnerWarmPoolSize: 2,
    founderTrack: 'bootstrapped',
    top3Rats: [
      {
        id: 'RAT-1',
        statement: 'Citations reduce anxiety',
        instrument: 'smoke_landing',
        category: 'solution',
      },
    ],
    finalIcps: [
      { icpId: 'ICP-1', segmentLabel: 'Builders', buyingCenterRole: 'EB' },
      { icpId: 'ICP-2', segmentLabel: 'Operators', buyingCenterRole: 'User' },
    ],
    landingPromiseClaims: [
      {
        id: 'landing:EXP-1:hero',
        claim: 'Stop losing time to manual rework',
        sourceExpId: 'EXP-1',
        sourceCopyField: 'hero',
      },
    ],
    funnelSummary: [
      {
        expId: 'EXP-1',
        visitors: 100,
        signupRate: 0.1,
        crHigh: 0.08,
        sampleMet: true,
        verdict: 'pass',
      },
    ],
    hasCrHighPass: true,
    founderArchetype: 'technical',
    anxieties: ['Trust'],
    xyzNarrative: '12% waitlist',
    targetIcpHint: 'Builders',
    quantifiedPainHint: '10h/week',
  })),
}));

function jsonReq(url: string, body?: unknown, method: 'POST' | 'PUT' = 'POST') {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}

describe('mvp scoping integration (S1)', () => {
  beforeEach(async () => {
    resetArtifactMemory();
    resetWorkspaceFactMemory();
    resetFounderStageProgressMemory();
    await ensureFounderStageProgress(TENANT(), USER);
    await setStageProgressStatus({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'mvp',
      status: 'active',
      currentStep: 'boundary',
      currentScreen: 'explainer',
    });
    await lockArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'pretotyping',
      artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
      payload: {
        locked: {
          status: 'COMPLETED & LOCKED',
          copyRef: 'stage_6_3_landing_copy',
          deployRef: 'stage_6_3_landing_deploy',
          funnelSummary: [],
          qualitativeFollowUps: { count: 3, minRequired: 3 },
          phase7Gateway: { status: 'UNLOCKED', nextPhase: 'mvp' },
          lockIdeTabRemainsActive: true,
          lockedAt: new Date().toISOString(),
        },
      },
    });
    await lockArtifact({
      tenantId: TENANT(),
      userId: USER,
      stageId: 'pretotyping',
      artifactKey: STAGE63_COPY_ARTIFACT_KEY,
      payload: {
        locked: {
          processStep: 'measure',
          pages: [],
          qualitativeFollowUps: [],
          sampleGateBypass: true,
        },
      },
    });
  });

  it('generates → cuts to budget → locks PRD', async () => {
    const genB = await getBoundary(
      new NextRequest('http://localhost/api/mvp/steps/boundary?pathway=S1'),
    );
    expect(genB.status).toBe(200);
    const { draft: boundaryDraft } = await genB.json();
    expect(boundaryDraft.pathwayId).toBe('S1');

    const lockB = await postBoundary(
      jsonReq('http://localhost/api/mvp/steps/boundary', { draft: boundaryDraft }),
    );
    expect(lockB.status).toBe(200);

    const genC = await getCandidates(
      new NextRequest('http://localhost/api/mvp/steps/candidates'),
    );
    expect(genC.status).toBe(200);
    const { draft: candidatesDraft } = await genC.json();
    expect(candidatesDraft.features.length).toBeGreaterThan(0);
    expect(candidatesDraft.features[0].pri).toBeTruthy();
    expect(candidatesDraft.features[0].sev).toBeTruthy();

    const candidatesReady = {
      ...candidatesDraft,
      processStep: 'shortlist_features',
      journeys: (candidatesDraft.journeys || []).map(
        (j: { approved?: boolean }) => ({ ...j, approved: true }),
      ),
    };
    const lockC = await postCandidates(
      jsonReq('http://localhost/api/mvp/steps/candidates', { draft: candidatesReady }),
    );
    expect(lockC.status).toBe(200);

    const genR = await getRuthless();
    expect(genR.status).toBe(200);
    let { draft: ruthlessDraft } = await genR.json();

    // Force within budget for lock
    ruthlessDraft = {
      ...ruthlessDraft,
      features: ruthlessDraft.features.map(
        (f: {
          moscow: string;
          effortDays: number;
          pri: string;
          deliveryMode: string;
          targetRelease: string;
        }) => {
          if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return f;
          if (f.effortDays >= 8 && f.pri !== 'P0') {
            return { ...f, deliveryMode: 'hybrid' };
          }
          return f;
        },
      ),
      crackChecks: (ruthlessDraft.crackChecks || []).map(
        (c: { severity: string; resolved: boolean }) =>
          c.severity === 'blocker' ? { ...c, resolved: true } : c,
      ),
    };
    const meter = recomputeScopeMeter(ruthlessDraft.features, {
      buildCapDays: boundaryDraft.buildCapDays,
      creditBudget: boundaryDraft.creditBudget,
    });
    ruthlessDraft = { ...ruthlessDraft, ...meter };

    const saveR = await putRuthless(
      jsonReq(
        'http://localhost/api/mvp/steps/ruthless-editor',
        {
          draft: ruthlessDraft,
          refreshCrackChecks: true,
        },
        'PUT',
      ),
    );
    expect(saveR.status).toBe(200);
    ruthlessDraft = (await saveR.json()).draft;
    ruthlessDraft = {
      ...ruthlessDraft,
      crackChecks: (ruthlessDraft.crackChecks || []).map(
        (c: { severity: string; resolved: boolean }) =>
          c.severity === 'blocker' ? { ...c, resolved: true } : c,
      ),
      ...recomputeScopeMeter(ruthlessDraft.features, {
        buildCapDays: boundaryDraft.buildCapDays,
        creditBudget: boundaryDraft.creditBudget,
      }),
    };

    const lockR = await postRuthless(
      jsonReq('http://localhost/api/mvp/steps/ruthless-editor', { draft: ruthlessDraft }),
    );
    if (lockR.status !== 200) {
      // eslint-disable-next-line no-console
      console.log(await lockR.json());
    }
    expect(lockR.status).toBe(200);

    const genP = await getPrd();
    expect(genP.status).toBe(200);
    const { draft: prdDraft } = await genP.json();
    expect(prdDraft.prdMarkdown).toBeTruthy();

    const lockP = await postPrd(
      jsonReq('http://localhost/api/mvp/steps/prd', { draft: prdDraft }),
    );
    expect(lockP.status).toBe(200);
    const locked = await lockP.json();
    expect(locked.locked.status).toBe('COMPLETED & LOCKED');
    expect(locked.locked.phase72Gateway.status).toBe('UNLOCKED');
    expect(locked.locked.prdMarkdown).toBeTruthy();

    // Over-budget lock should 400 if we reopen — already locked returns 409
    const over = await putBoundary(
      jsonReq('http://localhost/api/mvp/steps/boundary', { draft: boundaryDraft }, 'PUT'),
    );
    expect(over.status).toBe(409);
  });
});
