import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getEventsService, getWaitlistService } from '@/lib/db';
import { resolveAppTenantId } from '@/lib/constants';
import { STAGE63_DEPLOY_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage63DeployDraft,
  pretotypingEventSchema,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import {
  hashIngestToken,
  verifyIngestToken,
} from '@/lib/pretotyping/painted-door/ingest-token';
import { normalizeIngestEventBody } from '@/lib/pretotyping/painted-door/normalize-ingest-event';
import { getFact } from '@/lib/workspace-memory/facts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const INGEST_INDEX_USER = 'ingest-index';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: CORS_HEADERS });
}

/** CORS preflight for cross-origin landings on *.vercel.app */
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Public ingest for published painted-door landings.
 * Auth: Authorization: Bearer <ingestToken>
 */
export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    return json({ error: 'Missing ingest token' }, 401);
  }

  const raw = await request.json().catch(() => null);
  const parsed = pretotypingEventSchema.safeParse(normalizeIngestEventBody(raw));
  if (!parsed.success) {
    return json(
      { error: 'Invalid event', details: parsed.error.flatten() },
      400,
    );
  }

  const tokenHash = hashIngestToken(token);
  const index = await getFact(
    resolveAppTenantId(),
    INGEST_INDEX_USER,
    `pretotyping.ingest.${tokenHash}`,
  );

  let tenantId: string | null = null;
  let userId: string | null = null;
  let deploy: Stage63DeployDraft = emptyStage63DeployDraft();

  if (index?.value && typeof index.value === 'object') {
    const v = index.value as { tenantId?: string; userId?: string };
    if (v.tenantId && v.userId) {
      tenantId = v.tenantId;
      userId = v.userId;
      const art = await getLatestArtifact({
        tenantId,
        userId,
        artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
      });
      if (art) {
        const payload = art.payload as {
          draft?: Stage63DeployDraft;
          locked?: Stage63DeployDraft;
        };
        deploy = {
          ...emptyStage63DeployDraft(),
          ...(payload.locked || payload.draft || {}),
        };
      }
    }
  }

  if (!tenantId || !userId || !verifyIngestToken(token, deploy.ingestTokenHash)) {
    if (process.env.LAUNCHOS_INGEST_RELAXED === '1') {
      tenantId = resolveAppTenantId();
      userId = 'unknown';
    } else {
      return json({ error: 'Invalid ingest token' }, 401);
    }
  }

  const event = parsed.data;
  const events = getEventsService();

  if (event.event === 'email_submit' && event.email) {
    const waitlist = getWaitlistService();
    await waitlist.createOrGet({
      tenantId,
      email: event.email,
      sessionId: event.anonId,
      source: 'painted_door',
      metadata: {
        expId: event.expId,
        icpId: event.icpId,
        hypId: event.hypId,
        founderUserId: userId,
        utm: event.utm,
      },
    });
  }

  const tracked = await events.track({
    tenantId,
    sessionId: event.anonId,
    eventType: event.event,
    eventName: `pretotyping_${event.event}`,
    path: event.path,
    referrer: request.headers.get('referer'),
    userAgent: request.headers.get('user-agent'),
    properties: {
      expId: event.expId,
      icpId: event.icpId,
      hypId: event.hypId,
      founderUserId: userId,
      utm: event.utm,
      ctaLabel: event.ctaLabel,
      surveyAnswers: event.surveyAnswers,
      source: 'painted_door',
    },
  });

  if (tracked.success === false) {
    return json({ error: tracked.error }, 500);
  }

  return json({ ok: true, id: tracked.data.id }, 201);
}
