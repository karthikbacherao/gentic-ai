import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as postEvent, OPTIONS as optionsEvent } from '@/app/api/pretotyping/events/route';
import { resolveAppTenantId } from '@/lib/constants';
import { getEventsService, resetDatabaseServiceCache } from '@/lib/db';
import {
  listMemoryEvents,
  listMemoryWaitlist,
  resetMemoryStoresForTests,
} from '@/lib/db/memory-service';
import { upsertDraftArtifact, resetArtifactMemory } from '@/lib/founder-fit/artifacts/store';
import {
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import {
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import { aggregatePaintedDoorFunnel } from '@/lib/pretotyping/painted-door/funnel';
import {
  hashIngestToken,
  mintIngestToken,
} from '@/lib/pretotyping/painted-door/ingest-token';
import { resetWorkspaceFactMemory, upsertFact } from '@/lib/workspace-memory/facts';

const INGEST_INDEX_USER = 'ingest-index';
const FOUNDER_USER = 'founder_measure_it';
const TENANT = () => resolveAppTenantId();

const ARM = {
  expId: 'EXP-MEAS-1',
  icpId: 'ICP-MEAS-1',
  hypId: 'HYP-MEAS-1',
  path: '/e/ICP-MEAS-1',
  utmCampaign: 'exp-ICP-MEAS-1',
};

async function seedIngest(token: string, tokenHash: string) {
  await upsertFact({
    tenantId: TENANT(),
    userId: INGEST_INDEX_USER,
    factKey: `pretotyping.ingest.${tokenHash}`,
    namespace: 'pretotyping',
    value: { tenantId: TENANT(), userId: FOUNDER_USER, tokenId: 'itk_test' },
    status: 'committed',
    sourceArtifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
  });

  const copy = {
    ...emptyStage63CopyDraft(),
    processStep: 'measure' as const,
    pages: [
      {
        ...ARM,
        hero: 'Join beta',
        subhead: 'Painted door',
        proofBullets: ['Proof'],
        ctaLabel: 'Join the Beta Waitlist',
        waitlistFraming: 'Beta Waitlist / Concierge',
        surveyQuestions: ['Q1?', 'Q2?', 'Q3?'] as [string, string, string],
        faqAeo: [{ q: 'Live?', a: 'Not yet' }],
        seo: { title: 'Beta', description: 'Test' },
        approved: true,
      },
    ],
  };

  await upsertDraftArtifact({
    tenantId: TENANT(),
    userId: FOUNDER_USER,
    stageId: 'pretotyping',
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    payload: { draft: copy },
  });

  const deploy = {
    ...emptyStage63DeployDraft(),
    status: 'ready' as const,
    ingestTokenHash: tokenHash,
    appUrl: 'https://meas.example.vercel.app',
    arms: [
      {
        expId: ARM.expId,
        icpId: ARM.icpId,
        path: ARM.path,
        utmCampaign: ARM.utmCampaign,
      },
    ],
    eventIngestUrl: 'https://launchos.example.test/api/pretotyping/events',
  };

  await upsertDraftArtifact({
    tenantId: TENANT(),
    userId: FOUNDER_USER,
    stageId: 'pretotyping',
    artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    payload: { draft: deploy },
  });

  return { copy, deploy };
}

function eventRequest(token: string, body: unknown) {
  return new NextRequest('https://launchos.example.test/api/pretotyping/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Origin: 'https://meas.example.vercel.app',
    },
    body: JSON.stringify(body),
  });
}

/**
 * Integration: simulate landing form fill (page_view → cta → email → survey)
 * through the public ingest API and assert funnel measurement counts.
 */
describe('painted-door measurement collection (integration)', () => {
  beforeEach(() => {
    process.env.STARTUP_STUDIO_DB_MODE = 'memory';
    process.env.LAUNCHOS_DATA_ENCRYPTION = 'off';
    resetDatabaseServiceCache();
    resetMemoryStoresForTests();
    resetArtifactMemory();
    resetWorkspaceFactMemory();
  });

  it('OPTIONS returns CORS headers for cross-origin landings', async () => {
    const res = await optionsEvent();
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Headers')).toMatch(/Authorization/i);
  });

  it('collects all funnel events from a form-fill sequence and aggregates non-zero metrics', async () => {
    const { token, tokenHash } = mintIngestToken();
    expect(hashIngestToken(token)).toBe(tokenHash);
    const { copy, deploy } = await seedIngest(token, tokenHash);

    const anonId = 'anon_form_fill_1';
    const base = {
      expId: ARM.expId,
      icpId: ARM.icpId,
      hypId: ARM.hypId,
      anonId,
    };

    // 1) page_view — canonical shape
    let res = await postEvent(
      eventRequest(token, {
        ...base,
        event: 'page_view',
        path: ARM.path,
        utm: { campaign: ARM.utmCampaign },
      }),
    );
    expect(res.status).toBe(201);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');

    // 2) cta_click — armPath alias (legacy client)
    res = await postEvent(
      eventRequest(token, {
        ...base,
        event: 'cta_click',
        armPath: ARM.path,
        utmCampaign: ARM.utmCampaign,
        ctaLabel: 'Join the Beta Waitlist',
      }),
    );
    expect(res.status).toBe(201);

    // 3) email_submit with email (form fill)
    res = await postEvent(
      eventRequest(token, {
        ...base,
        event: 'email_submit',
        path: ARM.path,
        utm: { campaign: ARM.utmCampaign },
        email: 'buyer@example.com',
      }),
    );
    expect(res.status).toBe(201);

    // 4) survey_start
    res = await postEvent(
      eventRequest(token, {
        ...base,
        event: 'survey_start',
        path: ARM.path,
        utm: { campaign: ARM.utmCampaign },
      }),
    );
    expect(res.status).toBe(201);

    // 5) survey_complete with answers
    res = await postEvent(
      eventRequest(token, {
        ...base,
        event: 'survey_complete',
        path: ARM.path,
        utm: { campaign: ARM.utmCampaign },
        surveyAnswers: ['Sheets', 'This month', 'Yes'],
      }),
    );
    expect(res.status).toBe(201);

    const listed = await getEventsService().listByTenant({
      tenantId: TENANT(),
      eventTypes: [
        'page_view',
        'cta_click',
        'email_submit',
        'survey_start',
        'survey_complete',
      ],
      limit: 100,
    });
    expect(listed.success).toBe(true);
    if (!listed.success) return;

    const types = listed.data.map((e) => e.eventType).sort();
    expect(types).toEqual(
      [
        'cta_click',
        'email_submit',
        'page_view',
        'survey_complete',
        'survey_start',
      ].sort(),
    );

    for (const ev of listed.data) {
      const props = ev.properties as Record<string, unknown>;
      expect(props.expId).toBe(ARM.expId);
      expect(props.founderUserId).toBe(FOUNDER_USER);
      expect(props.source).toBe('painted_door');
      expect(ev.sessionId).toBe(anonId);
      expect(ev.path).toBe(ARM.path);
    }

    const waitlist = listMemoryWaitlist().filter((w) => w.email === 'buyer@example.com');
    expect(waitlist).toHaveLength(1);
    expect(waitlist[0].source).toBe('painted_door');

    const funnel = aggregatePaintedDoorFunnel({
      events: listed.data,
      copy,
      deploy,
      experiments: [
        {
          experimentId: ARM.expId,
          icpId: ARM.icpId,
          hypothesisId: ARM.hypId,
          minSampleN: 1,
          messagingOutline: { hook: '', proof: '', cta: '' },
          routeOrUtmPlan: ARM.path,
          instrument: 'painted_door',
          successMetric: 'CR_High',
        } as never,
      ],
    });

    expect(funnel.arms).toHaveLength(1);
    expect(funnel.arms[0].visitors).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'page_view')?.uniqueCount).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'cta_click')?.uniqueCount).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'email_submit')?.uniqueCount).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'survey_start')?.uniqueCount).toBe(1);
    expect(funnel.arms[0].stages.find((s) => s.event === 'survey_complete')?.uniqueCount).toBe(1);
    expect(funnel.arms[0].signupRate).toBe(1);
    expect(funnel.arms[0].crHigh).toBe(1);
    expect(listMemoryEvents().length).toBeGreaterThanOrEqual(5);
  });

  it('rejects events without ingest token', async () => {
    const res = await postEvent(
      new NextRequest('https://launchos.example.test/api/pretotyping/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'page_view',
          expId: 'X',
          icpId: 'Y',
          hypId: 'Z',
          anonId: 'a1',
        }),
      }),
    );
    expect(res.status).toBe(401);
  });
});
